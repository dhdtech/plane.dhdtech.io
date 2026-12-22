# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from datetime import date

import pytest
from django.utils import timezone

from plane.db.models import Issue, IssueType, Project, ProjectMember, State
from plane.utils.issue_state_sync import sync_children_state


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


@pytest.mark.unit
class TestIssueStateSync:
    @pytest.mark.django_db
    def test_sync_cascades_direct_active_children(self, project, states, create_user):
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["backlog"], parent=parent)
        grandchild = _make_issue("Grandchild", project, states["backlog"], parent=child)
        archived = _make_issue("Archived", project, states["backlog"], parent=parent, archived_at=date.today())
        deleted = _make_issue("Deleted", project, states["backlog"], parent=parent)
        Issue.all_objects.filter(pk=deleted.pk).update(deleted_at=timezone.now())
        previous_state_id = parent.state_id

        parent.state = states["done"]
        parent.save()
        updated = sync_children_state(parent, previous_state_id, create_user)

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
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["done"], parent=parent)
        child.refresh_from_db()
        assert child.completed_at is not None
        previous_state_id = parent.state_id

        parent.state = states["started"]
        parent.save()
        assert sync_children_state(parent, previous_state_id, create_user) == 1

        child.refresh_from_db()
        assert child.state_id == states["started"].id
        assert child.completed_at is None

    @pytest.mark.django_db
    def test_sync_is_type_agnostic(self, project, states, create_user):
        issue_type = IssueType.objects.create(
            name="Task",
            workspace=project.workspace,
            can_have_children=False,
        )
        parent = _make_issue("Parent", project, states["backlog"], type=issue_type)
        child = _make_issue("Child", project, states["backlog"], parent=parent)
        previous_state_id = parent.state_id

        parent.state = states["done"]
        parent.save()
        assert sync_children_state(parent, previous_state_id, create_user) == 1

        child.refresh_from_db()
        assert child.state_id == states["done"].id

    @pytest.mark.django_db
    def test_sync_is_noop_when_state_did_not_change(self, project, states, create_user):
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["backlog"], parent=parent)

        assert sync_children_state(parent, parent.state_id, create_user) == 0
        child.refresh_from_db()
        assert child.state_id == states["backlog"].id

    @pytest.mark.django_db
    def test_sync_is_noop_without_children(self, project, states, create_user):
        parent = _make_issue("Parent", project, states["backlog"])
        previous_state_id = parent.state_id

        parent.state = states["done"]
        parent.save()
        assert sync_children_state(parent, previous_state_id, create_user) == 0

    @pytest.mark.django_db
    def test_sync_is_noop_when_state_is_cleared(self, project, states, create_user):
        parent = _make_issue("Parent", project, states["backlog"])
        child = _make_issue("Child", project, states["backlog"], parent=parent)
        previous_state_id = parent.state_id

        parent.state = None
        parent.save()
        assert sync_children_state(parent, previous_state_id, create_user) == 0
        child.refresh_from_db()
        assert child.state_id == states["backlog"].id
