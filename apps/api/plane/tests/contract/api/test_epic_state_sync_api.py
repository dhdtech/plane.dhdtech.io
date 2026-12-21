# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from unittest.mock import MagicMock

import pytest
from rest_framework import status

import plane.api.views.issue as issue_view_module
from plane.db.models import Issue, IssueLabel, Label, Project, ProjectMember, State


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Test Project",
        identifier="TP",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


@pytest.fixture
def states(db, project):
    return {
        "backlog": State.objects.create(name="Backlog", project=project, group="backlog"),
        "started": State.objects.create(name="In Progress", project=project, group="started"),
        "done": State.objects.create(name="Done", project=project, group="completed"),
    }


@pytest.fixture
def no_bgtasks(monkeypatch):
    monkeypatch.setattr(issue_view_module, "issue_activity", MagicMock())
    monkeypatch.setattr(issue_view_module, "model_activity", MagicMock())


@pytest.fixture
def epic_label(db, project):
    return Label.objects.create(name="epic", project=project)


def _make_issue(name, project, state, parent=None):
    return Issue.objects.create(
        name=name,
        workspace=project.workspace,
        project=project,
        state=state,
        parent=parent,
    )


def _detail_url(workspace, project, issue):
    return f"/api/v1/workspaces/{workspace.slug}/projects/{project.id}/issues/{issue.id}/"


@pytest.mark.contract
class TestEpicStateSyncAPI:
    @pytest.mark.django_db
    def test_epic_state_change_cascades_to_direct_children(
        self, api_key_client, create_user, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)

        response = api_key_client.patch(
            _detail_url(workspace, project, epic),
            {"state": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK, response.data
        epic.refresh_from_db()
        child.refresh_from_db()
        assert epic.state_id == states["done"].id
        assert child.state_id == states["done"].id
        assert child.completed_at is not None
        assert child.updated_by_id == create_user.id

    @pytest.mark.django_db
    def test_non_epic_parent_state_change_does_not_touch_children(
        self, api_key_client, workspace, project, states, no_bgtasks
    ):
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["backlog"], parent=parent)

        response = api_key_client.patch(
            _detail_url(workspace, project, parent),
            {"state": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK, response.data
        child.refresh_from_db()
        assert child.state_id == states["backlog"].id
        assert child.completed_at is None

    @pytest.mark.django_db
    def test_non_state_field_update_on_epic_does_not_touch_children(
        self, api_key_client, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)

        response = api_key_client.patch(
            _detail_url(workspace, project, epic),
            {"name": "Renamed Epic"},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK, response.data
        child.refresh_from_db()
        assert child.state_id == states["backlog"].id
        assert child.completed_at is None
