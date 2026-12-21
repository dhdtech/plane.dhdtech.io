# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from datetime import date, timedelta
from unittest.mock import MagicMock

import pytest
from django.utils import timezone
from rest_framework import status

import plane.app.views.issue.base as issue_view_module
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
    monkeypatch.setattr(issue_view_module, "issue_description_version_task", MagicMock())


@pytest.fixture
def epic_label(db, project):
    return Label.objects.create(name="epic", project=project)


def _make_issue(name, project, state, parent=None, **kwargs):
    return Issue.objects.create(
        name=name,
        workspace=project.workspace,
        project=project,
        state=state,
        parent=parent,
        **kwargs,
    )


def _detail_url(workspace, project, issue):
    return f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{issue.id}/"


@pytest.mark.contract
class TestEpicStateSyncApp:
    @pytest.mark.django_db
    def test_epic_state_change_cascades_to_direct_children(
        self, session_client, create_user, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"state_id": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        epic.refresh_from_db()
        child.refresh_from_db()
        assert epic.state_id == states["done"].id
        assert child.state_id == states["done"].id
        assert child.completed_at is not None
        assert child.updated_by_id == create_user.id

    @pytest.mark.django_db
    def test_epic_state_change_clears_completed_at_when_leaving_completed(
        self, session_client, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["done"], parent=epic)
        child.refresh_from_db()
        assert child.completed_at is not None

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"state_id": str(states["started"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        child.refresh_from_db()
        assert child.state_id == states["started"].id
        assert child.completed_at is None

    @pytest.mark.django_db
    def test_epic_label_match_is_trimmed_and_case_insensitive(
        self, session_client, workspace, project, states, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        label = Label.objects.create(name="  EpIc  ", project=project)
        IssueLabel.objects.create(issue=epic, label=label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"state_id": str(states["started"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        child.refresh_from_db()
        assert child.state_id == states["started"].id

    @pytest.mark.django_db
    def test_non_epic_parent_state_change_does_not_touch_children(
        self, session_client, workspace, project, states, no_bgtasks
    ):
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["backlog"], parent=parent)

        response = session_client.patch(
            _detail_url(workspace, project, parent),
            {"state_id": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        parent.refresh_from_db()
        child.refresh_from_db()
        assert parent.state_id == states["done"].id
        assert child.state_id == states["backlog"].id
        assert child.completed_at is None

    @pytest.mark.django_db
    def test_non_state_field_update_on_epic_does_not_touch_children(
        self, session_client, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)
        Issue.all_objects.filter(pk=child.pk).update(updated_at=timezone.now() - timedelta(days=1))
        child.refresh_from_db()
        previous_updated_at = child.updated_at

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"name": "Renamed Epic"},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        epic.refresh_from_db()
        child.refresh_from_db()
        assert epic.name == "Renamed Epic"
        assert child.state_id == states["backlog"].id
        assert child.updated_at == previous_updated_at

    @pytest.mark.django_db
    def test_epic_with_no_children_state_change_is_noop(
        self, session_client, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"state_id": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        epic.refresh_from_db()
        assert epic.state_id == states["done"].id

    @pytest.mark.django_db
    def test_archived_deleted_children_and_grandchildren_are_not_updated(
        self, session_client, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)
        grandchild = _make_issue("Grandchild", project, states["backlog"], parent=child)
        archived = _make_issue("Archived", project, states["backlog"], parent=epic, archived_at=date.today())
        deleted = _make_issue("Deleted", project, states["backlog"], parent=epic)
        Issue.all_objects.filter(pk=deleted.pk).update(deleted_at=timezone.now())

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"state_id": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        child.refresh_from_db()
        assert child.state_id == states["done"].id
        for untouched in (grandchild, archived, deleted):
            untouched.refresh_from_db()
            assert untouched.state_id == states["backlog"].id
            assert untouched.completed_at is None

    @pytest.mark.django_db
    def test_soft_deleted_epic_label_does_not_trigger_sync(
        self, session_client, workspace, project, states, epic_label, no_bgtasks
    ):
        epic = _make_issue("Epic", project, states["backlog"])
        IssueLabel.objects.create(issue=epic, label=epic_label, project=project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)
        Label.all_objects.filter(pk=epic_label.pk).update(deleted_at=timezone.now())

        response = session_client.patch(
            _detail_url(workspace, project, epic),
            {"state_id": str(states["done"].id)},
            format="json",
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        child.refresh_from_db()
        assert child.state_id == states["backlog"].id
