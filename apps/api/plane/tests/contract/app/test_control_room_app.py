# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework import status

from plane.db.models import (
    Issue,
    IssueActivity,
    IssueAssignee,
    IssueType,
    IssueView,
    Project,
    ProjectMember,
    State,
    User,
    UserRecentVisit,
    WorkspaceMember,
)


def _make_project(workspace, name, identifier, **kwargs):
    return Project.objects.create(name=name, identifier=identifier, workspace=workspace, **kwargs)


def _make_state(project, name="Todo", group="started"):
    return State.objects.create(
        name=name,
        project=project,
        workspace=project.workspace,
        group=group,
        color="#123456",
        default=True,
    )


def _make_issue(project, state, name, **kwargs):
    return Issue.objects.create(name=name, project=project, state=state, **kwargs)


def _make_view(project, owner, name, access=1, archived=False):
    view = IssueView.objects.create(
        name=name,
        project=project,
        workspace=project.workspace,
        owned_by=owner,
        access=access,
    )
    update = {}
    if archived:
        update["archived_at"] = timezone.now()
    if update:
        IssueView.objects.filter(pk=view.pk).update(**update)
    return view


def _add_visits(workspace, project, view, users):
    for user in users:
        UserRecentVisit.objects.create(
            workspace=workspace,
            project=project,
            user=user,
            entity_name="view",
            entity_identifier=view.id,
        )


def _user(email, username):
    return User.objects.create_user(email=email, username=username)


@pytest.mark.contract
class TestControlRoomEndpoint:
    @pytest.mark.django_db
    def test_response_shape_ordering_and_limits(self, session_client, workspace, create_user, create_bot_user):
        base = timezone.now() - timedelta(days=1)
        projects = []
        for index in range(5):
            project = _make_project(workspace, f"Project {index}", f"P{index}")
            Project.objects.filter(pk=project.pk).update(updated_at=base + timedelta(hours=index))
            projects.append(project)

        newest = projects[-1]
        Project.objects.filter(pk=newest.pk).update(
            description="Newest project",
            cover_image="https://example.com/cover.png",
        )

        inactive_user = _user("inactive@example.com", "inactive")
        deleted_user = _user("deleted@example.com", "deleted")
        ProjectMember.objects.create(project=newest, member=create_user, role=20, is_active=True)
        ProjectMember.objects.create(project=newest, member=create_bot_user, role=5, is_active=True)
        ProjectMember.objects.create(project=newest, member=inactive_user, role=5, is_active=False)
        deleted_membership = ProjectMember.objects.create(project=newest, member=deleted_user, role=5, is_active=True)
        ProjectMember.objects.filter(pk=deleted_membership.pk).update(deleted_at=timezone.now())

        state = _make_state(newest)
        issues = []
        for index in range(12):
            issue = _make_issue(newest, state, f"Issue {index}")
            Issue.objects.filter(pk=issue.pk).update(updated_at=base + timedelta(minutes=index))
            issues.append(issue)

        oldest_issue = issues[0]
        latest_activity = IssueActivity.objects.create(
            project=newest, issue=oldest_issue, verb="created", workspace=workspace
        )
        older_activity = IssueActivity.objects.create(
            project=newest, issue=oldest_issue, verb="created", workspace=workspace
        )
        IssueActivity.objects.filter(pk=latest_activity.pk).update(created_at=base + timedelta(minutes=100))
        IssueActivity.objects.filter(pk=older_activity.pk).update(created_at=base + timedelta(minutes=50))

        IssueAssignee.objects.create(project=newest, issue=oldest_issue, assignee=create_user, workspace=workspace)
        removed_assignee = IssueAssignee.objects.create(
            project=newest, issue=oldest_issue, assignee=inactive_user, workspace=workspace
        )
        IssueAssignee.objects.filter(pk=removed_assignee.pk).update(deleted_at=timezone.now())

        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()

        assert set(data.keys()) == {"recent_projects", "recent_tickets"}
        assert len(data["recent_projects"]) == 3
        project_ids = [project["id"] for project in data["recent_projects"]]
        assert project_ids == [str(project.id) for project in reversed(projects[-3:])]

        project_data = data["recent_projects"][0]
        assert set(project_data.keys()) == {
            "id",
            "name",
            "identifier",
            "description",
            "logo_props",
            "cover_image_url",
            "updated_at",
            "members",
            "most_viewed_view",
        }
        assert project_data["identifier"] == "P4"
        assert project_data["description"] == "Newest project"
        assert project_data["cover_image_url"] == "https://example.com/cover.png"
        assert project_data["members"] == [str(create_user.id)]
        assert project_data["most_viewed_view"] is None

        assert len(data["recent_tickets"]) == 10
        ticket_ids = [ticket["id"] for ticket in data["recent_tickets"]]
        assert len(set(ticket_ids)) == 10
        expected_order = [oldest_issue] + list(reversed(issues[1:]))
        expected_ids = [str(issue.id) for issue in expected_order[:10]]
        assert ticket_ids == expected_ids

        ticket = data["recent_tickets"][0]
        assert set(ticket.keys()) == {
            "id",
            "sequence_id",
            "project_id",
            "project_identifier",
            "name",
            "is_epic",
            "state",
            "priority",
            "assignees",
            "updated_at",
            "last_activity_at",
        }
        assert ticket["id"] == str(oldest_issue.id)
        assert ticket["project_id"] == str(newest.id)
        assert ticket["project_identifier"] == "P4"
        assert ticket["sequence_id"] == oldest_issue.sequence_id
        assert ticket["is_epic"] is False
        assert ticket["state"] == {
            "id": str(state.id),
            "name": state.name,
            "color": state.color,
            "group": state.group,
        }
        assert ticket["assignees"] == [str(create_user.id)]
        assert ticket["last_activity_at"] is not None
        assert ticket["updated_at"] is not None

    @pytest.mark.django_db
    def test_guest_visibility(self, session_client, workspace):
        guest = _user("guest@example.com", "guest")
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5, is_active=True)

        joined = _make_project(workspace, "Joined", "JN")
        public_not_joined = _make_project(workspace, "Public", "PB", network=2)
        inactive_join = _make_project(workspace, "Inactive", "IN")
        archived_join = _make_project(workspace, "Archived", "AR", archived_at=timezone.now())

        ProjectMember.objects.create(project=joined, member=guest, role=5, is_active=True)
        ProjectMember.objects.create(project=inactive_join, member=guest, role=5, is_active=False)
        ProjectMember.objects.create(project=archived_join, member=guest, role=5, is_active=True)

        state = _make_state(joined)
        joined_issue = _make_issue(joined, state, "Joined issue")
        for project in (public_not_joined, inactive_join, archived_join):
            project_state = _make_state(project)
            _make_issue(project, project_state, f"{project.name} issue")

        session_client.force_authenticate(user=guest)
        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert [project["id"] for project in data["recent_projects"]] == [str(joined.id)]
        assert [ticket["id"] for ticket in data["recent_tickets"]] == [str(joined_issue.id)]

    @pytest.mark.django_db
    def test_member_visibility(self, session_client, workspace):
        member = _user("member@example.com", "member")
        WorkspaceMember.objects.create(workspace=workspace, member=member, role=15, is_active=True)

        joined_secret = _make_project(workspace, "Joined Secret", "JS", network=0)
        public_not_joined = _make_project(workspace, "Public", "PB", network=2)
        secret_not_joined = _make_project(workspace, "Secret", "SC", network=0)
        inactive_join = _make_project(workspace, "Inactive", "IN", network=0)
        archived_join = _make_project(workspace, "Archived", "AR", network=2, archived_at=timezone.now())
        other_member = _user("other-member@example.com", "othermember")

        ProjectMember.objects.create(project=joined_secret, member=member, role=15, is_active=True)
        ProjectMember.objects.create(project=joined_secret, member=other_member, role=15, is_active=True)
        ProjectMember.objects.create(project=public_not_joined, member=other_member, role=15, is_active=True)
        ProjectMember.objects.create(project=inactive_join, member=member, role=15, is_active=False)
        ProjectMember.objects.create(project=archived_join, member=member, role=15, is_active=True)

        visible_issues = []
        for project in (joined_secret, public_not_joined):
            state = _make_state(project)
            visible_issues.append(_make_issue(project, state, f"{project.name} issue"))
        for project in (secret_not_joined, inactive_join, archived_join):
            state = _make_state(project)
            _make_issue(project, state, f"{project.name} issue")

        session_client.force_authenticate(user=member)
        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert len(data["recent_projects"]) == 2
        assert {project["id"] for project in data["recent_projects"]} == {
            str(joined_secret.id),
            str(public_not_joined.id),
        }
        assert len(data["recent_tickets"]) == len(visible_issues)
        assert {ticket["id"] for ticket in data["recent_tickets"]} == {str(issue.id) for issue in visible_issues}

    @pytest.mark.django_db
    def test_non_member_forbidden(self, session_client, workspace):
        outsider = _user("outsider@example.com", "outsider")
        session_client.force_authenticate(user=outsider)
        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_recent_tickets_issue_objects_semantics(self, session_client, workspace, create_user):
        project = _make_project(workspace, "Issues", "ISS")
        state = _make_state(project)
        epic_type = IssueType.objects.create(workspace=workspace, name="Epic", is_epic=True)

        base = timezone.now() - timedelta(days=1)
        epic = _make_issue(project, state, "Epic issue", type=epic_type)
        draft = _make_issue(project, state, "Draft issue", is_draft=True)
        archived = _make_issue(project, state, "Archived issue", archived_at=base.date())
        triage_state = State.objects.create(
            name="Triage",
            project=project,
            workspace=workspace,
            group="triage",
            color="#000000",
        )
        triage = _make_issue(project, triage_state, "Triage issue")
        for index, issue in enumerate((epic, draft, archived, triage)):
            Issue.objects.filter(pk=issue.pk).update(updated_at=base + timedelta(hours=index))

        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert [ticket["id"] for ticket in data["recent_tickets"]] == [str(epic.id)]
        assert data["recent_tickets"][0]["is_epic"] is True

    @pytest.mark.django_db
    def test_most_viewed_view_by_visit_count_with_visibility(self, session_client, workspace, create_user):
        project = _make_project(workspace, "Views", "VW")
        other_user = _user("viewer@example.com", "viewer")
        third_user = _user("third@example.com", "third")

        low = _make_view(project, create_user, "Low", access=1)
        high = _make_view(project, create_user, "High", access=1)
        private_other = _make_view(project, other_user, "Private Other", access=0)
        archived = _make_view(project, create_user, "Archived", access=1, archived=True)

        _add_visits(workspace, project, low, [create_user])
        _add_visits(workspace, project, high, [create_user, other_user, third_user])
        _add_visits(workspace, project, private_other, [create_user, other_user, third_user] * 3)
        _add_visits(workspace, project, archived, [create_user, other_user, third_user] * 3)

        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_200_OK
        project_data = response.json()["recent_projects"][0]
        assert project_data["most_viewed_view"] == {"id": str(high.id), "name": "High"}

    @pytest.mark.django_db
    def test_most_viewed_view_fallback_and_tie_breaks(self, session_client, workspace, create_user):
        base = timezone.now() - timedelta(days=2)
        fallback_project = _make_project(workspace, "Fallback", "FB")
        tie_project = _make_project(workspace, "Tie", "TT")
        Project.objects.filter(pk=fallback_project.pk).update(updated_at=base + timedelta(hours=2))
        Project.objects.filter(pk=tie_project.pk).update(updated_at=base + timedelta(hours=1))

        fallback_views = [_make_view(fallback_project, create_user, f"F{index}") for index in range(3)]
        for view, sort_order in zip(fallback_views, (30, 10, 20)):
            IssueView.objects.filter(pk=view.pk).update(sort_order=sort_order)

        tie_views = [_make_view(tie_project, create_user, f"T{index}") for index in range(3)]
        for view, sort_order in zip(tie_views, (20, 10, 10)):
            IssueView.objects.filter(pk=view.pk).update(sort_order=sort_order)
        IssueView.objects.filter(pk=tie_views[1].pk).update(created_at=base)
        IssueView.objects.filter(pk=tie_views[2].pk).update(created_at=base + timedelta(hours=1))
        other_user = _user("tie-viewer@example.com", "tieviewer")
        _add_visits(workspace, tie_project, tie_views[0], [create_user, other_user])
        _add_visits(workspace, tie_project, tie_views[1], [create_user, other_user])
        _add_visits(workspace, tie_project, tie_views[2], [create_user, other_user])

        response = session_client.get(f"/api/workspaces/{workspace.slug}/control-room/")
        assert response.status_code == status.HTTP_200_OK
        by_id = {project["id"]: project["most_viewed_view"] for project in response.json()["recent_projects"]}
        assert by_id[str(fallback_project.id)] == {"id": str(fallback_views[1].id), "name": "F1"}
        assert by_id[str(tie_project.id)] == {"id": str(tie_views[2].id), "name": "T2"}
