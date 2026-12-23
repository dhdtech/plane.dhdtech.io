# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from datetime import datetime, timedelta
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

import plane.app.views.issue.base as issue_base_module
from plane.db.models import (
    Issue,
    IssueStatusTransition,
    Project,
    ProjectMember,
    State,
    User,
    WorkspaceMember,
)
from plane.utils.issue_status_history import record_status_transition

ISSUES_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/"
STATUS_HISTORY_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/{issue_id}/status-history/"
WORKSPACE_STATUS_HISTORY_URL = "/api/workspaces/{slug}/status-history/"
EXPECTED_ROW_KEYS = {
    "id",
    "issue_id",
    "project_id",
    "from_state_id",
    "to_state_id",
    "source",
    "actor_id",
    "transitioned_at",
}


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="History Project",
        identifier="HIS",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, workspace=workspace, role=20)
    return project


@pytest.fixture
def states(db, workspace, project):
    return {
        "backlog": State.objects.create(
            name="Backlog", project=project, workspace=workspace, group="backlog", default=True
        ),
        "started": State.objects.create(name="In Progress", project=project, workspace=workspace, group="started"),
        "done": State.objects.create(name="Done", project=project, workspace=workspace, group="completed"),
    }


@pytest.fixture
def no_bgtasks(monkeypatch):
    monkeypatch.setattr(issue_base_module, "issue_activity", MagicMock())
    monkeypatch.setattr(issue_base_module, "model_activity", MagicMock())
    monkeypatch.setattr(issue_base_module, "issue_description_version_task", MagicMock())


def _issues_url(workspace, project):
    return ISSUES_URL.format(slug=workspace.slug, project_id=project.id)


def _detail_url(workspace, project, issue):
    return f"{_issues_url(workspace, project)}{issue.id}/"


def _status_history_url(workspace, project, issue):
    return STATUS_HISTORY_URL.format(slug=workspace.slug, project_id=project.id, issue_id=issue.id)


def _make_issue(name, workspace, project, state, created_by=None, **kwargs):
    issue = Issue(name=name, workspace=workspace, project=project, state=state, **kwargs)
    issue.save(created_by_id=created_by.id if created_by is not None else None)
    return issue


def _make_user(workspace=None, role=5):
    unique_id = uuid4().hex[:8]
    user = User.objects.create(
        email=f"user-{unique_id}@plane.so",
        username=f"user_{unique_id}",
        first_name="Test",
        last_name="User",
    )
    user.set_password("test-password")
    user.save()
    if workspace is not None:
        WorkspaceMember.objects.create(workspace=workspace, member=user, role=role)
    return user


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _assert_chronological(rows):
    parsed = [datetime.fromisoformat(row["transitioned_at"].replace("Z", "+00:00")) for row in rows]
    assert parsed == sorted(parsed)


@pytest.mark.contract
class TestIssueStatusHistoryApp:
    @pytest.mark.django_db
    def test_create_records_initial_status_transition(self, session_client, no_bgtasks, workspace, project, states):
        response = session_client.post(
            _issues_url(workspace, project),
            {"name": "Created issue", "state_id": str(states["started"].id)},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        issue = Issue.objects.get(pk=response.data["id"])

        transition = IssueStatusTransition.objects.get(issue=issue)
        assert transition.from_state_id is None
        assert transition.to_state_id == states["started"].id
        assert transition.source == "create"
        assert transition.actor_id is not None

        history_response = session_client.get(_status_history_url(workspace, project, issue))
        assert history_response.status_code == status.HTTP_200_OK
        payload = history_response.json()
        assert list(payload.keys()) == ["results"]
        assert len(payload["results"]) == 1
        row = payload["results"][0]
        assert set(row.keys()) == EXPECTED_ROW_KEYS
        assert row["id"] == str(transition.id)
        assert row["issue_id"] == str(issue.id)
        assert row["project_id"] == str(project.id)
        assert row["from_state_id"] is None
        assert row["to_state_id"] == str(states["started"].id)
        assert row["source"] == "create"
        assert row["actor_id"] == str(transition.actor_id)
        datetime.fromisoformat(row["transitioned_at"].replace("Z", "+00:00"))

    @pytest.mark.django_db
    def test_partial_update_records_state_transition_and_retry_is_idempotent(
        self, session_client, no_bgtasks, workspace, project, states, create_user
    ):
        issue = _make_issue("Existing issue", workspace, project, states["backlog"], created_by=create_user)
        assert IssueStatusTransition.objects.filter(issue=issue).count() == 0

        response = session_client.patch(
            _detail_url(workspace, project, issue),
            {"state_id": str(states["done"].id)},
            format="json",
            HTTP_IDEMPOTENCY_KEY="retry-state-change-1",
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data

        retry_response = session_client.patch(
            _detail_url(workspace, project, issue),
            {"state_id": str(states["done"].id)},
            format="json",
            HTTP_IDEMPOTENCY_KEY="retry-state-change-1",
        )
        assert retry_response.status_code == status.HTTP_204_NO_CONTENT, retry_response.data

        transitions = IssueStatusTransition.objects.filter(issue=issue)
        assert transitions.count() == 1
        transition = transitions.get()
        assert transition.from_state_id == states["backlog"].id
        assert transition.to_state_id == states["done"].id
        assert transition.source == "individual"
        assert transition.actor_id == create_user.id

    @pytest.mark.django_db
    def test_record_status_transition_is_idempotent_by_key(self, workspace, project, states, create_user):
        issue = _make_issue("Idempotent issue", workspace, project, states["backlog"], created_by=create_user)

        first = record_status_transition(
            issue=issue,
            from_state_id=states["backlog"].id,
            to_state_id=states["started"].id,
            actor=create_user,
            source="individual",
            idempotency_key="same-request-key",
        )
        second = record_status_transition(
            issue=issue,
            from_state_id=states["backlog"].id,
            to_state_id=states["started"].id,
            actor=create_user,
            source="individual",
            idempotency_key="same-request-key",
        )

        assert first.id == second.id
        assert IssueStatusTransition.objects.filter(issue=issue).count() == 1

    @pytest.mark.django_db
    def test_issue_history_requires_project_access(self, workspace, project, states, create_user):
        issue = _make_issue("Secret issue", workspace, project, states["backlog"], created_by=create_user)
        record_status_transition(
            issue=issue,
            from_state_id=None,
            to_state_id=states["backlog"].id,
            actor=create_user,
            source="create",
        )

        outsider = _make_user(workspace=workspace, role=5)
        denied = _client_for(outsider).get(_status_history_url(workspace, project, issue))
        assert denied.status_code == status.HTTP_403_FORBIDDEN

        non_member = _make_user(workspace=None)
        denied_non_member = _client_for(non_member).get(_status_history_url(workspace, project, issue))
        assert denied_non_member.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_issue_history_returns_404_for_issue_outside_project(
        self, session_client, workspace, project, states, create_user
    ):
        other_project = Project.objects.create(
            name="Other Project",
            identifier="OTH",
            workspace=workspace,
            created_by=create_user,
        )
        ProjectMember.objects.create(project=other_project, member=create_user, workspace=workspace, role=20)
        other_state = State.objects.create(
            name="Other Backlog", project=other_project, workspace=workspace, group="backlog"
        )
        other_issue = _make_issue("Other issue", workspace, other_project, other_state, created_by=create_user)

        response = session_client.get(_status_history_url(workspace, project, other_issue))
        assert response.status_code == status.HTTP_404_NOT_FOUND

    @pytest.mark.django_db
    def test_workspace_history_filters_inaccessible_projects_and_orders(
        self, session_client, workspace, project, states, create_user
    ):
        issue_a = _make_issue("Issue A", workspace, project, states["started"], created_by=create_user)
        issue_b = _make_issue("Issue B", workspace, project, states["started"], created_by=create_user)

        earlier = timezone.now() - timedelta(hours=2)
        later = timezone.now() - timedelta(hours=1)
        record_status_transition(
            issue=issue_a,
            from_state_id=None,
            to_state_id=states["backlog"].id,
            actor=create_user,
            source="create",
            transitioned_at=earlier,
        )
        record_status_transition(
            issue=issue_a,
            from_state_id=states["backlog"].id,
            to_state_id=states["started"].id,
            actor=create_user,
            source="individual",
            transitioned_at=later,
        )
        record_status_transition(
            issue=issue_b,
            from_state_id=None,
            to_state_id=states["started"].id,
            actor=create_user,
            source="create",
            transitioned_at=earlier,
        )

        other_user = _make_user(workspace=workspace, role=20)
        private_project = Project.objects.create(
            name="Private Project",
            identifier="PRV",
            workspace=workspace,
            created_by=other_user,
        )
        ProjectMember.objects.create(project=private_project, member=other_user, workspace=workspace, role=20)
        private_state = State.objects.create(
            name="Private Backlog", project=private_project, workspace=workspace, group="backlog"
        )
        private_issue = _make_issue(
            "Private issue", workspace, private_project, private_state, created_by=other_user
        )
        record_status_transition(
            issue=private_issue,
            from_state_id=None,
            to_state_id=private_state.id,
            actor=other_user,
            source="create",
        )

        both = f"{project.id},{private_project.id}"
        response = session_client.get(WORKSPACE_STATUS_HISTORY_URL.format(slug=workspace.slug), {"project_ids": both})
        assert response.status_code == status.HTTP_200_OK
        rows = response.json()["results"]
        assert len(rows) == 3
        assert {row["project_id"] for row in rows} == {str(project.id)}
        assert str(private_project.id) not in {row["project_id"] for row in rows}
        assert all(set(row.keys()) == EXPECTED_ROW_KEYS for row in rows)
        issue_ids = [row["issue_id"] for row in rows]
        assert issue_ids == sorted(issue_ids)
        for issue in (issue_a, issue_b):
            _assert_chronological([row for row in rows if row["issue_id"] == str(issue.id)])

        omitted = session_client.get(WORKSPACE_STATUS_HISTORY_URL.format(slug=workspace.slug))
        assert omitted.status_code == status.HTTP_200_OK
        assert len(omitted.json()["results"]) == 3

        archived_project = Project.objects.create(
            name="Archived Project",
            identifier="ARC",
            workspace=workspace,
            created_by=create_user,
            archived_at=timezone.now(),
        )
        ProjectMember.objects.create(project=archived_project, member=create_user, workspace=workspace, role=20)
        archived_state = State.objects.create(
            name="Archived Backlog", project=archived_project, workspace=workspace, group="backlog"
        )
        archived_issue = _make_issue(
            "Archived issue", workspace, archived_project, archived_state, created_by=create_user
        )
        record_status_transition(
            issue=archived_issue,
            from_state_id=None,
            to_state_id=archived_state.id,
            actor=create_user,
            source="create",
        )
        default_response = session_client.get(WORKSPACE_STATUS_HISTORY_URL.format(slug=workspace.slug))
        assert default_response.status_code == status.HTTP_200_OK
        assert {row["project_id"] for row in default_response.json()["results"]} == {str(project.id)}

        explicit_archived = session_client.get(
            WORKSPACE_STATUS_HISTORY_URL.format(slug=workspace.slug),
            {"project_ids": str(archived_project.id)},
        )
        assert explicit_archived.status_code == status.HTTP_200_OK
        assert len(explicit_archived.json()["results"]) == 1

    @pytest.mark.django_db
    def test_workspace_history_requires_workspace_membership(self, workspace, project, states, create_user):
        issue = _make_issue("Workspace issue", workspace, project, states["backlog"], created_by=create_user)
        record_status_transition(
            issue=issue,
            from_state_id=None,
            to_state_id=states["backlog"].id,
            actor=create_user,
            source="create",
        )

        non_member = _make_user(workspace=None)
        response = _client_for(non_member).get(WORKSPACE_STATUS_HISTORY_URL.format(slug=workspace.slug))
        assert response.status_code == status.HTTP_403_FORBIDDEN

        workspace_member_only = _make_user(workspace=workspace, role=5)
        empty_response = _client_for(workspace_member_only).get(
            WORKSPACE_STATUS_HISTORY_URL.format(slug=workspace.slug)
        )
        assert empty_response.status_code == status.HTTP_200_OK
        assert empty_response.json()["results"] == []
