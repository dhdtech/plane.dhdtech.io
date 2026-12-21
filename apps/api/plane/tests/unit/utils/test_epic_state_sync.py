# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from datetime import date

import pytest
from django.utils import timezone

from plane.db.models import Issue, IssueLabel, Label, Project, ProjectMember, State
from plane.utils.epic_state_sync import is_epic_issue, sync_epic_children_state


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
def states(db, workspace, project):
    return {
        "backlog": State.objects.create(name="Backlog", project=project, group="backlog"),
        "started": State.objects.create(name="In Progress", project=project, group="started"),
        "done": State.objects.create(name="Done", project=project, group="completed"),
    }


def _make_issue(name, project, state, parent=None, **kwargs):
    return Issue.objects.create(
        name=name,
        workspace=project.workspace,
        project=project,
        state=state,
        parent=parent,
        **kwargs,
    )


def _link_epic_label(issue, project, label_name="epic"):
    label = Label.objects.create(name=label_name, project=project)
    return IssueLabel.objects.create(issue=issue, label=label, project=project)


@pytest.mark.unit
class TestEpicStateSync:
    @pytest.mark.django_db
    def test_is_epic_issue_matches_trimmed_case_insensitive_label(self, project, states, create_user):
        issue = _make_issue("Epic", project, states["backlog"])
        assert is_epic_issue(issue.id) is False
        _link_epic_label(issue, project, label_name="  EpIc  ")
        assert is_epic_issue(issue.id) is True

    @pytest.mark.django_db
    def test_is_epic_issue_ignores_soft_deleted_label(self, project, states, create_user):
        issue = _make_issue("Epic", project, states["backlog"])
        link = _link_epic_label(issue, project)
        Label.all_objects.filter(pk=link.label_id).update(deleted_at=timezone.now())
        assert is_epic_issue(issue.id) is False

    @pytest.mark.django_db
    def test_is_epic_issue_ignores_soft_deleted_issue_label(self, project, states, create_user):
        issue = _make_issue("Epic", project, states["backlog"])
        link = _link_epic_label(issue, project)
        IssueLabel.all_objects.filter(pk=link.pk).update(deleted_at=timezone.now())
        assert is_epic_issue(issue.id) is False

    @pytest.mark.django_db
    def test_sync_cascades_direct_active_children(self, project, states, create_user):
        epic = _make_issue("Epic", project, states["backlog"])
        _link_epic_label(epic, project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)
        grandchild = _make_issue("Grandchild", project, states["backlog"], parent=child)
        archived = _make_issue("Archived", project, states["backlog"], parent=epic, archived_at=date.today())
        deleted = _make_issue("Deleted", project, states["backlog"], parent=epic)
        Issue.all_objects.filter(pk=deleted.pk).update(deleted_at=timezone.now())
        previous_state_id = epic.state_id

        epic.state = states["done"]
        epic.save()
        updated = sync_epic_children_state(epic, previous_state_id, create_user)

        assert updated == 1
        child.refresh_from_db()
        assert child.state_id == states["done"].id
        assert child.completed_at is not None
        assert child.updated_by_id == create_user.id
        for untouched in (grandchild, archived, deleted):
            untouched.refresh_from_db()
            assert untouched.state_id == states["backlog"].id
            assert untouched.completed_at is None

    @pytest.mark.django_db
    def test_sync_clears_completed_at_for_non_completed_state(self, project, states, create_user):
        epic = _make_issue("Epic", project, states["backlog"])
        _link_epic_label(epic, project)
        child = _make_issue("Child", project, states["done"], parent=epic)
        child.refresh_from_db()
        assert child.completed_at is not None
        previous_state_id = epic.state_id

        epic.state = states["started"]
        epic.save()
        assert sync_epic_children_state(epic, previous_state_id, create_user) == 1

        child.refresh_from_db()
        assert child.state_id == states["started"].id
        assert child.completed_at is None

    @pytest.mark.django_db
    def test_sync_is_noop_for_non_epic_parent(self, project, states, create_user):
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["backlog"], parent=parent)
        previous_state_id = parent.state_id

        parent.state = states["done"]
        parent.save()
        assert sync_epic_children_state(parent, previous_state_id, create_user) == 0

        child.refresh_from_db()
        assert child.state_id == states["backlog"].id

    @pytest.mark.django_db
    def test_sync_is_noop_when_state_did_not_change(self, project, states, create_user):
        epic = _make_issue("Epic", project, states["backlog"])
        _link_epic_label(epic, project)
        child = _make_issue("Child", project, states["backlog"], parent=epic)

        assert sync_epic_children_state(epic, epic.state_id, create_user) == 0
        child.refresh_from_db()
        assert child.state_id == states["backlog"].id

    @pytest.mark.django_db
    def test_sync_is_noop_for_epic_without_children(self, project, states, create_user):
        epic = _make_issue("Epic", project, states["backlog"])
        _link_epic_label(epic, project)
        previous_state_id = epic.state_id

        epic.state = states["done"]
        epic.save()
        assert sync_epic_children_state(epic, previous_state_id, create_user) == 0
