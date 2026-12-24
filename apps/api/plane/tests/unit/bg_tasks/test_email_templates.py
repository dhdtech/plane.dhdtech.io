# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import csv
import io
from datetime import date
from unittest.mock import MagicMock, patch
from uuid import uuid4

import pytest
from django.utils import timezone

from plane.bgtasks import (
    analytic_plot_export,
    email_notification_task,
    project_add_user_email_task,
    project_invitation_task,
    user_email_update_task,
    webhook_task,
    workspace_invitation_task,
)
from plane.db.models import (
    Issue,
    IssueAssignee,
    ProjectMember,
    ProjectMemberInvite,
    State,
    User,
    Webhook,
    WorkspaceMemberInvite,
)
from plane.tests.factories import ProjectFactory, UserFactory, WorkspaceFactory


EMAIL_CONFIG = ("localhost", "user", "pass", "25", "0", "0", "from@example.com")


def _make_user(**kwargs):
    kwargs.setdefault("username", kwargs.get("email"))
    return UserFactory(**kwargs)


def _create_issue(**kwargs):
    issue = Issue.objects.create(**kwargs)
    Issue.objects.filter(pk=issue.pk).update(sequence_id=42)
    issue.refresh_from_db()
    return issue


def _run_mail_task(module, func, *args, **kwargs):
    with (
        patch.object(module, "render_to_string", return_value="<html>body</html>") as render_mock,
        patch.object(module, "get_email_configuration", return_value=EMAIL_CONFIG),
        patch.object(module, "get_connection", return_value=MagicMock()),
        patch.object(module, "EmailMultiAlternatives", return_value=MagicMock()) as message_class,
    ):
        func(*args, **kwargs)
    template, context = render_mock.call_args[0]
    return template, context, message_class


@pytest.mark.unit
@pytest.mark.django_db
class TestUserEmailUpdateContext:
    def test_confirmation_has_recipient_old_new_and_product_url(self, settings):
        settings.WEB_URL = "https://app.example.com/"
        settings.APP_BASE_URL = None
        template, context, message_class = _run_mail_task(
            user_email_update_task,
            user_email_update_task.send_email_update_confirmation,
            "new@example.com",
            "old@example.com",
            "new@example.com",
        )
        assert template == "emails/user/email_updated.html"
        assert context == {
            "email": "new@example.com",
            "old_email": "old@example.com",
            "new_email": "new@example.com",
            "product_url": "https://app.example.com",
        }
        assert message_class.call_args.kwargs["subject"] == "Your Plane email address was updated"

    def test_confirmation_falls_back_to_default_product_url(self, settings):
        settings.WEB_URL = None
        settings.APP_BASE_URL = None
        _, context, _ = _run_mail_task(
            user_email_update_task,
            user_email_update_task.send_email_update_confirmation,
            "old@example.com",
            "old@example.com",
            "new@example.com",
        )
        assert context["product_url"] == "https://plane.dhdtech.io"

    def test_magic_code_marks_verify_email_intent(self):
        template, context, _ = _run_mail_task(
            user_email_update_task,
            user_email_update_task.send_email_update_magic_code,
            "new@example.com",
            "123456",
        )
        assert template == "emails/auth/magic_signin.html"
        assert context == {"code": "123456", "email": "new@example.com", "intent": "verify_email"}


@pytest.mark.unit
@pytest.mark.django_db
class TestInvitationContexts:
    @pytest.mark.parametrize(
        "role,expected_label",
        [(20, "Admin"), (15, "Member"), (5, "Guest")],
    )
    def test_workspace_invitation_context(self, role, expected_label):
        inviter = _make_user(first_name="Alex", last_name="Rivera", email="alex@example.com")
        workspace = WorkspaceFactory(name="Acme", slug="acme")
        WorkspaceMemberInvite.objects.create(
            workspace=workspace, email="invitee@example.com", token="tok", role=role
        )
        template, context, _ = _run_mail_task(
            workspace_invitation_task,
            workspace_invitation_task.workspace_invitation,
            "invitee@example.com",
            str(workspace.id),
            "tok",
            "https://app.example.com",
            inviter.email,
        )
        assert template == "emails/invitations/workspace_invitation.html"
        assert context["role_label"] == expected_label
        assert context["inviter_email"] == "alex@example.com"
        assert context["first_name"] == "Alex"
        assert context["workspace_name"] == "Acme"
        assert context["email"] == "invitee@example.com"
        assert context["abs_url"].startswith("https://app.example.com/workspace-invitations/")

    def test_project_invitation_context_includes_token_and_fallback_name(self):
        inviter = _make_user(first_name="", last_name="", email="inviter@example.com")
        User.objects.filter(pk=inviter.pk).update(first_name="", last_name="", display_name="")
        inviter.refresh_from_db()
        workspace = WorkspaceFactory(name="Acme", slug="acme")
        project = ProjectFactory(name="Website", identifier="WEB", workspace=workspace)
        invite = ProjectMemberInvite.objects.create(
            project=project,
            workspace=workspace,
            email="invitee@example.com",
            token="tok+1.abc",
            role=5,
        )
        template, context, _ = _run_mail_task(
            project_invitation_task,
            project_invitation_task.project_invitation,
            "invitee@example.com",
            str(project.id),
            "tok+1.abc",
            "https://app.example.com",
            inviter.email,
        )
        assert template == "emails/invitations/project_invitation.html"
        assert context["first_name"] == "inviter@example.com"
        assert context["inviter_email"] == "inviter@example.com"
        assert context["project_identifier"] == "WEB"
        assert context["workspace_name"] == "Acme"
        assert context["role_label"] == "Guest"
        assert f"invitation_id={invite.id}" in context["invitation_url"]
        assert "project_id=" in context["invitation_url"]
        assert "token=tok%2B1.abc" in context["invitation_url"]

    def test_project_add_user_email_context(self):
        inviter = _make_user(first_name="", last_name="", email="admin@example.com")
        User.objects.filter(pk=inviter.pk).update(first_name="", last_name="", display_name="")
        member = _make_user(email="member@example.com")
        workspace = WorkspaceFactory(name="Acme", slug="acme")
        project = ProjectFactory(name="Website", identifier="WEB", workspace=workspace)
        project_member = ProjectMember.objects.create(
            project=project, workspace=workspace, member=member, role=15
        )
        template, context, _ = _run_mail_task(
            project_add_user_email_task,
            project_add_user_email_task.project_add_user_email,
            "https://app.example.com",
            str(project_member.id),
            str(inviter.id),
        )
        assert template == "emails/notifications/project_addition.html"
        assert context["project_identifier"] == "WEB"
        assert context["inviter_email"] == "admin@example.com"
        assert context["inviter_first_name"] == "admin@example.com"
        assert context["workspace_name"] == "Acme"
        assert context["project_url"] == "https://app.example.com/WEB"


@pytest.mark.unit
@pytest.mark.django_db
class TestIssueUpdateContext:
    def test_normalizes_changes_summary_and_assignees(self):
        actor_id = str(uuid4())
        # create the actor user first so create_payload's actor id matches a real user
        actor = _make_user(first_name="Alex", last_name="Rivera", email="alex@example.com")
        actor.display_name = "Alex Rivera"
        actor.save()
        actor_id = str(actor.id)
        commenter = _make_user(first_name="Morgan", last_name="Lee", email="morgan@example.com")
        commenter.display_name = "Morgan Lee"
        commenter.save()
        receiver = _make_user(email="receiver@example.com")
        workspace = WorkspaceFactory(name="Acme Workspace", slug="acme")
        project = ProjectFactory(name="Website", identifier="WEB", workspace=workspace)
        state = State.objects.create(
            name="In Progress", project=project, workspace=workspace, group="started"
        )
        assignee = _make_user(first_name="Sam", last_name="Lee", email="sam@example.com")
        assignee.display_name = "Sam Lee"
        assignee.save()
        issue = _create_issue(
            name="Fix login",
            project=project,
            workspace=workspace,
            state=state,
            priority="high",
            target_date=date(2026, 12, 29),
            created_by=actor,
        )
        IssueAssignee.objects.create(issue=issue, assignee=assignee, project=project, workspace=workspace)
        deleted_user = _make_user(email="deleted@example.com")
        IssueAssignee.objects.create(
            issue=issue,
            assignee=deleted_user,
            project=project,
            workspace=workspace,
            deleted_at=timezone.now(),
        )

        notification_data = {
            actor_id: [
                {
                    "issue_activity": {
                        "field": "name",
                        "old_value": "Old title",
                        "new_value": "New title",
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
                {
                    "issue_activity": {
                        "field": "priority",
                        "old_value": None,
                        "new_value": "urgent",
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
                {
                    "issue_activity": {
                        "field": "state",
                        "old_value": "Todo",
                        "new_value": "In Progress",
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
                {
                    "issue_activity": {
                        "field": "labels",
                        "old_value": None,
                        "new_value": "Bug",
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
                {
                    "issue_activity": {
                        "field": "labels",
                        "old_value": None,
                        "new_value": "Urgent",
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
                {
                    "issue_activity": {
                        "field": "estimate_points",
                        "old_value": "None",
                        "new_value": "5",
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
                {
                    "issue_activity": {
                        "field": "attachment",
                        "old_value": None,
                        "new_value": None,
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                },
            ],
            str(commenter.id): [
                {
                    "issue_activity": {
                        "field": "comment",
                        "old_value": None,
                        "new_value": "<p>Looks good</p>",
                        "activity_time": "2026-12-24T14:06:00Z",
                    }
                }
            ],
        }

        redis_client = MagicMock()
        redis_client.get.return_value = b"https://app.example.com/"
        with (
            patch.object(email_notification_task, "redis_instance", return_value=redis_client),
            patch.object(email_notification_task, "acquire_lock", return_value=True),
            patch.object(email_notification_task, "release_lock"),
            patch.object(
                email_notification_task, "render_to_string", return_value="<html>body</html>"
            ) as render_mock,
            patch.object(email_notification_task, "get_email_configuration", return_value=EMAIL_CONFIG),
            patch.object(email_notification_task, "get_connection", return_value=MagicMock()),
            patch.object(email_notification_task, "EmailMultiAlternatives", return_value=MagicMock()),
        ):
            email_notification_task.send_email_notification(
                str(issue.id), notification_data, str(receiver.id), [str(uuid4())]
            )
        _, context = render_mock.call_args[0]

        assert context["workspace"] == "Acme Workspace"
        assert context["project"] == "Website"
        assert context["project_identifier"] == "WEB"
        assert context["issue_url"] == "https://app.example.com/WEB-42"
        assert context["user_preference"] == "https://app.example.com/acme/settings/account/notifications/"
        issue_context = context["issue"]
        assert issue_context == {
            "issue_identifier": "WEB-42",
            "name": "Fix login",
            "state_name": "In Progress",
            "state_group": "started",
            "priority": "high",
            "assignees": ["Sam Lee"],
            "due_date": "29 Dec 2026",
        }
        assert context["summary"] == (
            "Alex Rivera made 5 changes and Morgan Lee added 1 comment on this ticket."
        )
        assert len(context["updates"]) == 1
        update = context["updates"][0]
        assert update["actor_name"] == "Alex Rivera"
        assert update["actor_initials"] == "AR"
        assert update["activity_time"] == "14:05"
        changes = {change["field_label"]: change for change in update["changes"]}
        assert changes["Title"] == {
            "field_label": "Title",
            "old_value": "Old title",
            "new_value": "New title",
            "kind": "change",
        }
        assert changes["Priority"] == {
            "field_label": "Priority",
            "old_value": "",
            "new_value": "urgent",
            "kind": "added",
        }
        assert changes["Labels"]["new_value"] == "Bug, Urgent"
        assert changes["Labels"]["old_value"] == ""
        assert changes["Labels"]["kind"] == "added"
        assert changes["Estimate"]["new_value"] == "5"
        assert "Attachment" not in changes

        assert len(context["comments"]) == 1
        comment = context["comments"][0]
        assert comment == {
            "actor_name": "Morgan Lee",
            "actor_initials": "ML",
            "activity_time": "14:06",
            "body": "<p>Looks good</p>",
        }

    def test_short_url_fallback_and_removed_change_kind(self, settings):
        settings.WEB_URL = "https://fallback.example.com"
        settings.APP_BASE_URL = None
        actor = _make_user(first_name="Alex", last_name="Rivera", email="alex@example.com")
        receiver = _make_user(email="receiver@example.com")
        workspace = WorkspaceFactory(name="Acme Workspace", slug="acme")
        project = ProjectFactory(name="Website", identifier="WEB", workspace=workspace)
        issue = _create_issue(
            name="Fix login",
            project=project,
            workspace=workspace,
            created_by=actor,
        )
        notification_data = {
            str(actor.id): [
                {
                    "issue_activity": {
                        "field": "assignees",
                        "old_value": "Alex Rivera",
                        "new_value": None,
                        "activity_time": "2026-12-24T14:05:00Z",
                    }
                }
            ]
        }
        redis_client = MagicMock()
        redis_client.get.return_value = None
        with (
            patch.object(email_notification_task, "redis_instance", return_value=redis_client),
            patch.object(email_notification_task, "acquire_lock", return_value=True),
            patch.object(email_notification_task, "release_lock"),
            patch.object(
                email_notification_task, "render_to_string", return_value="<html>body</html>"
            ) as render_mock,
            patch.object(email_notification_task, "get_email_configuration", return_value=EMAIL_CONFIG),
            patch.object(email_notification_task, "get_connection", return_value=MagicMock()),
            patch.object(email_notification_task, "EmailMultiAlternatives", return_value=MagicMock()),
        ):
            email_notification_task.send_email_notification(
                str(issue.id), notification_data, str(receiver.id), [str(uuid4())]
            )
        _, context = render_mock.call_args[0]
        assert context["issue_url"] == "https://fallback.example.com/WEB-42"
        assert context["issue"]["state_name"] == "No state"
        assert context["issue"]["state_group"] == "backlog"
        assert context["issue"]["priority"] == "none"
        assert context["issue"]["due_date"] is None
        assert context["updates"][0]["changes"] == [
            {
                "field_label": "Assignee(s)",
                "old_value": "Alex Rivera",
                "new_value": "",
                "kind": "removed",
            }
        ]
        assert context["summary"] == "Alex Rivera made 1 change on this ticket."

    def test_comment_without_activity_time_has_empty_time_and_mention_processed(self):
        actor = _make_user(first_name="Morgan", last_name="Lee", email="morgan@example.com")
        mentioned = _make_user(first_name="Alex", last_name="Rivera", email="alex@example.com")
        mentioned.display_name = "Alex Rivera"
        mentioned.save()
        receiver = _make_user(email="receiver@example.com")
        workspace = WorkspaceFactory(name="Acme Workspace", slug="acme")
        project = ProjectFactory(name="Website", identifier="WEB", workspace=workspace)
        issue = _create_issue(
            name="Fix login", project=project, workspace=workspace, created_by=actor
        )
        notification_data = {
            str(actor.id): [
                {
                    "issue_activity": {
                        "field": "mention",
                        "old_value": None,
                        "new_value": (
                            f'<p><mention-component entity_identifier="{mentioned.id}" '
                            'entity_name="user_mention"></mention-component></p>'
                        ),
                    }
                }
            ]
        }
        redis_client = MagicMock()
        redis_client.get.return_value = b"https://app.example.com"
        with (
            patch.object(email_notification_task, "redis_instance", return_value=redis_client),
            patch.object(email_notification_task, "acquire_lock", return_value=True),
            patch.object(email_notification_task, "release_lock"),
            patch.object(
                email_notification_task, "render_to_string", return_value="<html>body</html>"
            ) as render_mock,
            patch.object(email_notification_task, "get_email_configuration", return_value=EMAIL_CONFIG),
            patch.object(email_notification_task, "get_connection", return_value=MagicMock()),
            patch.object(email_notification_task, "EmailMultiAlternatives", return_value=MagicMock()),
        ):
            email_notification_task.send_email_notification(
                str(issue.id), notification_data, str(receiver.id), [str(uuid4())]
            )
        _, context = render_mock.call_args[0]
        assert len(context["comments"]) == 1
        comment = context["comments"][0]
        assert comment["activity_time"] == ""
        assert comment["actor_name"] == "Morgan Lee"
        assert comment["actor_initials"] == "ML"
        assert "@Alex Rivera" in comment["body"]
        assert context["summary"] == "Morgan Lee added 1 comment on this ticket."

    def test_summary_grammar_same_actor(self):
        updates = [
            {
                "actor_name": "Alex Rivera",
                "actor_initials": "AR",
                "activity_time": "14:05",
                "changes": [{"field_label": "State", "old_value": "Todo", "new_value": "Done", "kind": "change"}],
            }
        ]
        comments = [
            {"actor_name": "Alex Rivera", "actor_initials": "AR", "activity_time": "14:05", "body": "<p>Hi</p>"}
        ]
        assert email_notification_task._build_summary(updates, comments) == (
            "Alex Rivera made 1 change and added 1 comment on this ticket."
        )
        assert email_notification_task._build_summary([], comments) == (
            "Alex Rivera added 1 comment on this ticket."
        )


@pytest.mark.unit
@pytest.mark.django_db
class TestWebhookAndAnalyticsContexts:
    def test_webhook_deactivation_context(self):
        workspace = WorkspaceFactory(name="Ops", slug="ops")
        receiver = _make_user(email="ops@example.com")
        webhook = Webhook.objects.create(workspace=workspace, url="https://hooks.example.com/abc")
        template, context, _ = _run_mail_task(
            webhook_task,
            webhook_task.send_webhook_deactivation_email,
            str(webhook.id),
            str(receiver.id),
            "https://app.example.com",
            "Timeout",
        )
        assert template == "emails/notifications/webhook-deactivate.html"
        assert context["workspace_name"] == "Ops"
        assert context["webhook_endpoint"] == "https://hooks.example.com/abc"
        assert context["reason"] == "Timeout"
        assert context["email"] == "ops@example.com"
        assert context["webhook_url"] == f"https://app.example.com/ops/settings/webhooks/{webhook.id}"

    def test_webhook_deactivation_reason_fallback(self):
        workspace = WorkspaceFactory(name="Ops", slug="ops")
        receiver = _make_user(email="ops@example.com")
        webhook = Webhook.objects.create(workspace=workspace, url="https://hooks.example.com/abc")
        _, context, _ = _run_mail_task(
            webhook_task,
            webhook_task.send_webhook_deactivation_email,
            str(webhook.id),
            str(receiver.id),
            "https://app.example.com",
            "",
        )
        assert context["reason"] == "Repeated delivery failures."

    def test_analytics_export_context_and_row_count(self, settings):
        settings.WEB_URL = "https://app.example.com/"
        settings.APP_BASE_URL = None
        workspace = WorkspaceFactory(name="Analytics WS", slug="analytics-ws")
        csv_buffer = io.StringIO()
        writer = csv.writer(csv_buffer)
        writer.writerow(["State", "Count"])
        writer.writerow(["Todo", "2"])
        writer.writerow(["Done", "5"])
        template, context, message_class = _run_mail_task(
            analytic_plot_export,
            analytic_plot_export.send_export_email,
            "user@example.com",
            workspace.slug,
            csv_buffer,
            [("State", "Count"), ("Todo", "2"), ("Done", "5")],
        )
        assert template == "emails/exports/analytics.html"
        assert context == {
            "workspace_name": "Analytics WS",
            "filename": "analytics-ws-analytics.csv",
            "row_count": 2,
            "product_url": "https://app.example.com",
            "email": "user@example.com",
        }
        assert message_class.return_value.attach.call_args[0][0] == "analytics-ws-analytics.csv"

    def test_analytics_export_workspace_name_falls_back_to_slug(self, settings):
        settings.WEB_URL = None
        settings.APP_BASE_URL = None
        csv_buffer = io.StringIO()
        csv.writer(csv_buffer).writerow(["State", "Count"])
        _, context, _ = _run_mail_task(
            analytic_plot_export,
            analytic_plot_export.send_export_email,
            "user@example.com",
            "missing-ws",
            csv_buffer,
            [("State", "Count")],
        )
        assert context["workspace_name"] == "missing-ws"
        assert context["row_count"] == 0
