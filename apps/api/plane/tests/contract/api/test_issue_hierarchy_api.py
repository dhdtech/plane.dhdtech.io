# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from unittest.mock import MagicMock

import pytest
from django.utils import timezone
from rest_framework import status

import plane.api.views.issue as issue_view_module
from plane.db.models import Issue, IssueType, Project, ProjectMember, State, Workspace
from plane.utils.issue_types import ensure_builtin_issue_types


@pytest.fixture
def types(db, workspace):
    return ensure_builtin_issue_types(IssueType, workspace.id)


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="V1 Hierarchy Project",
        identifier="VH",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


@pytest.fixture
def state(db, workspace, project):
    return State.objects.create(
        name="Backlog",
        project=project,
        workspace=workspace,
        group="backlog",
        default=True,
    )


@pytest.fixture
def no_bgtasks(monkeypatch):
    monkeypatch.setattr(issue_view_module, "issue_activity", MagicMock())
    monkeypatch.setattr(issue_view_module, "model_activity", MagicMock())


def _make_issue(name, workspace, project, state, issue_type=None, parent=None):
    return Issue.objects.create(
        name=name,
        workspace=workspace,
        project=project,
        state=state,
        type=issue_type,
        parent=parent,
    )


def _issues_url(workspace, project):
    return f"/api/v1/workspaces/{workspace.slug}/projects/{project.id}/issues/"


def _detail_url(workspace, project, issue):
    return f"{_issues_url(workspace, project)}{issue.id}/"


@pytest.mark.contract
class TestIssueTypeHierarchyAPI:
    @pytest.mark.django_db
    def test_v1_create_uses_default_type_and_returns_type_id(
        self, api_key_client, workspace, project, types, no_bgtasks
    ):
        response = api_key_client.post(_issues_url(workspace, project), {"name": "Default"}, format="json")
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert str(response.data["type_id"]) == str(types["task"].id)
        issue = Issue.objects.get(pk=response.data["id"])
        assert issue.type_id == types["task"].id

        explicit = api_key_client.post(
            _issues_url(workspace, project),
            {"name": "Explicit", "type_id": str(types["spike"].id)},
            format="json",
        )
        assert explicit.status_code == status.HTTP_201_CREATED, explicit.data
        assert str(explicit.data["type_id"]) == str(types["spike"].id)

    @pytest.mark.django_db
    def test_v1_create_rejects_cross_workspace_and_deleted_types(
        self, api_key_client, workspace, project, types, no_bgtasks, create_user
    ):
        other_workspace = Workspace.objects.create(name="Other V1", slug="other-v1", owner=create_user)
        foreign_type = IssueType.objects.create(name="Foreign", workspace=other_workspace)
        cross = api_key_client.post(
            _issues_url(workspace, project),
            {"name": "Cross", "type_id": str(foreign_type.id)},
            format="json",
        )
        assert cross.status_code == status.HTTP_400_BAD_REQUEST

        deleted_type = IssueType.objects.create(name="Deleted", workspace=workspace, deleted_at=timezone.now())
        deleted = api_key_client.post(
            _issues_url(workspace, project),
            {"name": "Deleted", "type_id": str(deleted_type.id)},
            format="json",
        )
        assert deleted.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_v1_create_child_validates_parent_hierarchy(
        self, api_key_client, workspace, project, state, types, no_bgtasks
    ):
        epic = _make_issue("Epic", workspace, project, state, types["epic"])
        valid = api_key_client.post(
            _issues_url(workspace, project),
            {"name": "Child", "parent": str(epic.id), "type_id": str(types["task"].id)},
            format="json",
        )
        assert valid.status_code == status.HTTP_201_CREATED, valid.data

        story = _make_issue("Story", workspace, project, state, types["story"])
        invalid = api_key_client.post(
            _issues_url(workspace, project),
            {"name": "Spike child", "parent": str(story.id), "type_id": str(types["spike"].id)},
            format="json",
        )
        assert invalid.status_code == status.HTTP_400_BAD_REQUEST

        task_parent = _make_issue("Task parent", workspace, project, state, types["task"])
        invalid_parent = api_key_client.post(
            _issues_url(workspace, project),
            {"name": "Child of task", "parent": str(task_parent.id), "type_id": str(types["task"].id)},
            format="json",
        )
        assert invalid_parent.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_v1_patch_type_and_reparent_validation(self, api_key_client, workspace, project, state, types, no_bgtasks):
        epic = _make_issue("Epic", workspace, project, state, types["epic"])
        _make_issue("Task child", workspace, project, state, types["task"], parent=epic)

        blocked_type = api_key_client.patch(
            _detail_url(workspace, project, epic),
            {"type_id": str(types["task"].id)},
            format="json",
        )
        assert blocked_type.status_code == status.HTTP_400_BAD_REQUEST

        allowed_type = api_key_client.patch(
            _detail_url(workspace, project, epic),
            {"type_id": str(types["story"].id)},
            format="json",
        )
        assert allowed_type.status_code == status.HTTP_200_OK, allowed_type.data

        story = _make_issue("Story parent", workspace, project, state, types["story"])
        bug = _make_issue("Bug parent", workspace, project, state, types["bug"])
        task = _make_issue("Loose task", workspace, project, state, types["task"])

        valid_reparent = api_key_client.patch(
            _detail_url(workspace, project, task),
            {"parent": str(story.id)},
            format="json",
        )
        assert valid_reparent.status_code == status.HTTP_200_OK, valid_reparent.data
        task.refresh_from_db()
        assert task.parent_id == story.id

        invalid_reparent = api_key_client.patch(
            _detail_url(workspace, project, task),
            {"parent": str(bug.id)},
            format="json",
        )
        assert invalid_reparent.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_v1_list_and_detail_include_type_id(self, api_key_client, workspace, project, state, types, no_bgtasks):
        issue = _make_issue("Typed", workspace, project, state, types["bug"])
        detail = api_key_client.get(_detail_url(workspace, project, issue))
        assert detail.status_code == status.HTTP_200_OK
        assert str(detail.data["type_id"]) == str(types["bug"].id)

        listing = api_key_client.get(_issues_url(workspace, project))
        assert listing.status_code == status.HTTP_200_OK
        rows = listing.data["results"]
        row = next(item for item in rows if str(item["id"]) == str(issue.id))
        assert str(row["type_id"]) == str(types["bug"].id)
