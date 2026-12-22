# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import json
from unittest.mock import MagicMock

import pytest
from django.utils import timezone
from rest_framework import status

import plane.app.views.issue.base as issue_view_module
import plane.app.views.issue.sub_issue as sub_issue_view_module
from plane.db.models import Issue, IssueType, Project, ProjectMember, State, Workspace
from plane.utils.issue_types import ensure_builtin_issue_types

ISSUES_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/"
LIST_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/list/"
SUB_ISSUES_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/{issue_id}/sub-issues/"


@pytest.fixture
def types(db, workspace):
    return ensure_builtin_issue_types(IssueType, workspace.id)


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Hierarchy Project",
        identifier="HP",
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
    monkeypatch.setattr(issue_view_module, "issue_description_version_task", MagicMock())
    monkeypatch.setattr(issue_view_module, "recent_visited_task", MagicMock())
    monkeypatch.setattr(sub_issue_view_module, "issue_activity", MagicMock())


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
    return ISSUES_URL.format(slug=workspace.slug, project_id=project.id)


def _detail_url(workspace, project, issue):
    return f"{_issues_url(workspace, project)}{issue.id}/"


def _sub_issues_url(workspace, project, issue):
    return SUB_ISSUES_URL.format(slug=workspace.slug, project_id=project.id, issue_id=issue.id)


@pytest.mark.contract
class TestIssueTypeDefaultsAndHierarchy:
    @pytest.mark.django_db
    def test_create_without_type_uses_workspace_default(self, session_client, workspace, project, types, no_bgtasks):
        response = session_client.post(_issues_url(workspace, project), {"name": "Defaulted"}, format="json")
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert str(response.data["type_id"]) == str(types["task"].id)
        issue = Issue.objects.get(pk=response.data["id"])
        assert issue.type_id == types["task"].id

    @pytest.mark.django_db
    def test_create_with_explicit_type_and_cross_workspace_rejected(
        self, session_client, workspace, project, types, no_bgtasks, create_user
    ):
        explicit = session_client.post(
            _issues_url(workspace, project),
            {"name": "Spike issue", "type_id": str(types["spike"].id)},
            format="json",
        )
        assert explicit.status_code == status.HTTP_201_CREATED, explicit.data
        assert str(explicit.data["type_id"]) == str(types["spike"].id)

        other_workspace = Workspace.objects.create(name="Foreign WS", slug="foreign-ws", owner=create_user)
        foreign_type = IssueType.objects.create(name="Foreign Workspace Type", workspace=other_workspace)
        cross = session_client.post(
            _issues_url(workspace, project),
            {"name": "Cross issue", "type_id": str(foreign_type.id)},
            format="json",
        )
        assert cross.status_code == status.HTTP_400_BAD_REQUEST

        deleted_type = IssueType.objects.create(name="Deleted", workspace=workspace, deleted_at=timezone.now())
        deleted = session_client.post(
            _issues_url(workspace, project),
            {"name": "Deleted type issue", "type_id": str(deleted_type.id)},
            format="json",
        )
        assert deleted.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_create_child_validates_parent_type(self, session_client, workspace, project, state, types, no_bgtasks):
        epic_parent = _make_issue("Epic", workspace, project, state, types["epic"])
        valid = session_client.post(
            _issues_url(workspace, project),
            {"name": "Child", "parent_id": str(epic_parent.id), "type_id": str(types["task"].id)},
            format="json",
        )
        assert valid.status_code == status.HTTP_201_CREATED, valid.data
        assert str(valid.data["type_id"]) == str(types["task"].id)

        story_parent = _make_issue("Story", workspace, project, state, types["story"])
        invalid_spike = session_client.post(
            _issues_url(workspace, project),
            {"name": "Spike child", "parent_id": str(story_parent.id), "type_id": str(types["spike"].id)},
            format="json",
        )
        assert invalid_spike.status_code == status.HTTP_400_BAD_REQUEST

        task_parent = _make_issue("Task parent", workspace, project, state, types["task"])
        invalid_parent = session_client.post(
            _issues_url(workspace, project),
            {"name": "Child of task", "parent_id": str(task_parent.id), "type_id": str(types["task"].id)},
            format="json",
        )
        assert invalid_parent.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_update_type_validates_existing_children(
        self, session_client, workspace, project, state, types, no_bgtasks
    ):
        epic = _make_issue("Epic", workspace, project, state, types["epic"])
        _make_issue("Task child", workspace, project, state, types["task"], parent=epic)
        to_story = session_client.patch(
            _detail_url(workspace, project, epic), {"type_id": str(types["story"].id)}, format="json"
        )
        assert to_story.status_code == status.HTTP_204_NO_CONTENT, to_story.data

        epic_with_spike = _make_issue("Epic 2", workspace, project, state, types["epic"])
        _make_issue("Spike child", workspace, project, state, types["spike"], parent=epic_with_spike)
        blocked = session_client.patch(
            _detail_url(workspace, project, epic_with_spike),
            {"type_id": str(types["story"].id)},
            format="json",
        )
        assert blocked.status_code == status.HTTP_400_BAD_REQUEST

        no_children = _make_issue("Leaf", workspace, project, state, types["epic"])
        blocked_leaf = session_client.patch(
            _detail_url(workspace, project, no_children),
            {"type_id": str(types["task"].id)},
            format="json",
        )
        assert blocked_leaf.status_code == status.HTTP_204_NO_CONTENT

    @pytest.mark.django_db
    def test_reparent_validates_new_parent_and_existing_children(
        self, session_client, workspace, project, state, types, no_bgtasks
    ):
        story_parent = _make_issue("Story parent", workspace, project, state, types["story"])
        bug_parent = _make_issue("Bug parent", workspace, project, state, types["bug"])
        task_parent = _make_issue("Task parent", workspace, project, state, types["task"])
        task_child = _make_issue("Task child", workspace, project, state, types["task"])

        valid = session_client.patch(
            _detail_url(workspace, project, task_child), {"parent_id": str(story_parent.id)}, format="json"
        )
        assert valid.status_code == status.HTTP_204_NO_CONTENT, valid.data
        task_child.refresh_from_db()
        assert task_child.parent_id == story_parent.id

        invalid = session_client.patch(
            _detail_url(workspace, project, task_child), {"parent_id": str(bug_parent.id)}, format="json"
        )
        assert invalid.status_code == status.HTTP_400_BAD_REQUEST

        spike_child = _make_issue("Spike child", workspace, project, state, types["spike"])
        invalid_spike = session_client.patch(
            _detail_url(workspace, project, spike_child),
            {"parent_id": str(story_parent.id)},
            format="json",
        )
        assert invalid_spike.status_code == status.HTTP_400_BAD_REQUEST

        parent_with_child = _make_issue("Story with child", workspace, project, state, types["story"])
        _make_issue("Grandchild", workspace, project, state, types["task"], parent=parent_with_child)
        reparent_parent = session_client.patch(
            _detail_url(workspace, project, parent_with_child),
            {"parent_id": str(task_parent.id)},
            format="json",
        )
        assert reparent_parent.status_code == status.HTTP_400_BAD_REQUEST

        removed = session_client.patch(_detail_url(workspace, project, task_child), {"parent_id": None}, format="json")
        assert removed.status_code == status.HTTP_204_NO_CONTENT
        task_child.refresh_from_db()
        assert task_child.parent_id is None

    @pytest.mark.django_db
    def test_sub_issue_link_validates_hierarchy_and_returns_type_id(
        self, session_client, workspace, project, state, types, no_bgtasks
    ):
        story_parent = _make_issue("Story", workspace, project, state, types["story"])
        spike_issue = _make_issue("Spike", workspace, project, state, types["spike"])
        invalid = session_client.post(
            _sub_issues_url(workspace, project, story_parent),
            {"sub_issue_ids": [str(spike_issue.id)]},
            format="json",
        )
        assert invalid.status_code == status.HTTP_400_BAD_REQUEST
        spike_issue.refresh_from_db()
        assert spike_issue.parent_id is None

        epic_parent = _make_issue("Epic", workspace, project, state, types["epic"])
        task_issue = _make_issue("Task", workspace, project, state, types["task"])
        valid = session_client.post(
            _sub_issues_url(workspace, project, epic_parent),
            {"sub_issue_ids": [str(task_issue.id)]},
            format="json",
        )
        assert valid.status_code == status.HTTP_200_OK, valid.data
        task_issue.refresh_from_db()
        assert task_issue.parent_id == epic_parent.id

        untyped_issue = _make_issue("Untyped", workspace, project, state, None)
        untyped = session_client.post(
            _sub_issues_url(workspace, project, epic_parent),
            {"sub_issue_ids": [str(untyped_issue.id)]},
            format="json",
        )
        assert untyped.status_code == status.HTTP_400_BAD_REQUEST

        listing = session_client.get(_sub_issues_url(workspace, project, epic_parent))
        assert listing.status_code == status.HTTP_200_OK
        assert listing.data["sub_issues"][0]["id"] == task_issue.id
        assert str(listing.data["sub_issues"][0]["type_id"]) == str(types["task"].id)


@pytest.mark.contract
class TestIssueTypeProjectionsFiltersAndGrouping:
    @pytest.mark.django_db
    def test_type_id_in_detail_and_list_endpoints(self, session_client, workspace, project, state, types, no_bgtasks):
        issue = _make_issue("Typed", workspace, project, state, types["bug"])

        detail = session_client.get(_detail_url(workspace, project, issue))
        assert detail.status_code == status.HTTP_200_OK
        assert detail.data["type_id"] == str(types["bug"].id)

        list_response = session_client.get(
            LIST_URL.format(slug=workspace.slug, project_id=project.id),
            {"issues": str(issue.id)},
        )
        assert list_response.status_code == status.HTTP_200_OK
        row = next(item for item in list_response.data if item["id"] == issue.id)
        assert str(row["type_id"]) == str(types["bug"].id)

        paginated = session_client.get(_issues_url(workspace, project))
        assert paginated.status_code == status.HTTP_200_OK
        paginated_row = next(item for item in paginated.data["results"] if item["id"] == issue.id)
        assert str(paginated_row["type_id"]) == str(types["bug"].id)

    @pytest.mark.django_db
    def test_issue_type_filter_and_grouping(self, session_client, workspace, project, state, types, no_bgtasks):
        task_issue = _make_issue("Task issue", workspace, project, state, types["task"])
        bug_issue = _make_issue("Bug issue", workspace, project, state, types["bug"])

        filtered = session_client.get(
            LIST_URL.format(slug=workspace.slug, project_id=project.id),
            {"issues": f"{task_issue.id},{bug_issue.id}", "issue_type": str(types["task"].id)},
        )
        assert filtered.status_code == status.HTTP_200_OK
        assert [row["id"] for row in filtered.data] == [task_issue.id]

        paginated_filtered = session_client.get(_issues_url(workspace, project), {"issue_type": str(types["bug"].id)})
        assert paginated_filtered.status_code == status.HTTP_200_OK
        assert [row["id"] for row in paginated_filtered.data["results"]] == [bug_issue.id]

        rich_filtered = session_client.get(
            _issues_url(workspace, project),
            {"filters": json.dumps({"issue_type__in": str(types["task"].id)})},
        )
        assert rich_filtered.status_code == status.HTTP_200_OK, rich_filtered.data
        assert [row["id"] for row in rich_filtered.data["results"]] == [task_issue.id]

        grouped = session_client.get(_issues_url(workspace, project), {"group_by": "issue_type"})
        assert grouped.status_code == status.HTTP_200_OK, grouped.data
        assert grouped.data["grouped_by"] == "type_id"
        assert [row["id"] for row in grouped.data["results"][str(types["task"].id)]["results"]] == [task_issue.id]
        assert [row["id"] for row in grouped.data["results"][str(types["bug"].id)]["results"]] == [bug_issue.id]

        grouped_state = session_client.get(_issues_url(workspace, project), {"group_by": "state"})
        assert grouped_state.status_code == status.HTTP_200_OK, grouped_state.data
        assert grouped_state.data["grouped_by"] == "state_id"
        assert len(grouped_state.data["results"][str(state.id)]["results"]) == 2

        ordered = session_client.get(_issues_url(workspace, project), {"order_by": "type__name"})
        assert ordered.status_code == status.HTTP_200_OK, ordered.data
