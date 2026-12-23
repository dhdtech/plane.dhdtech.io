# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import pytest
from django.core.exceptions import ValidationError
from django.utils import timezone

from plane.db.models import (
    Issue,
    IssueActivity,
    IssueStatusTransition,
    Project,
    ProjectMember,
    State,
)
from plane.utils.issue_status_history import record_status_transition
from plane.utils.issue_status_transition_backfill import backfill_issue_status_transitions


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Transition Project",
        identifier="TRN",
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


def _make_issue(workspace, project, state, user, **kwargs):
    issue = Issue(name="Transition issue", workspace=workspace, project=project, state=state, **kwargs)
    issue.save(created_by_id=user.id)
    return issue


@pytest.mark.unit
class TestIssueStatusTransitionModel:
    @pytest.mark.django_db
    def test_transition_is_immutable_for_update_and_delete(self, workspace, project, states, create_user):
        issue = _make_issue(workspace, project, states["backlog"], create_user)
        transition = record_status_transition(
            issue=issue,
            from_state_id=None,
            to_state_id=states["backlog"].id,
            actor=create_user,
            source="create",
        )

        transition.source = "bulk"
        with pytest.raises(ValidationError):
            transition.save()

        transition.refresh_from_db()
        assert transition.source == "create"

        with pytest.raises(ValidationError):
            transition.delete()

        assert IssueStatusTransition.objects.filter(pk=transition.pk).exists()

    @pytest.mark.django_db
    def test_backfill_creates_initial_transition_idempotently(self, workspace, project, states, create_user):
        issue = _make_issue(workspace, project, states["started"], create_user)

        backfill_issue_status_transitions(Issue, IssueActivity, State, IssueStatusTransition)
        backfill_issue_status_transitions(Issue, IssueActivity, State, IssueStatusTransition)

        transitions = list(IssueStatusTransition.objects.filter(issue=issue))
        assert len(transitions) == 1
        transition = transitions[0]
        assert transition.from_state_id is None
        assert transition.to_state_id == states["started"].id
        assert transition.source == "create"
        assert transition.actor_id == create_user.id
        assert transition.workspace_id == workspace.id
        assert transition.project_id == project.id

    @pytest.mark.django_db
    def test_backfill_uses_earliest_activity_and_reconciles_current_state(
        self, workspace, project, states, create_user
    ):
        issue = _make_issue(workspace, project, states["done"], create_user)
        Issue.all_objects.filter(pk=issue.pk).update(updated_at=timezone.now())
        IssueActivity.objects.create(
            issue=issue,
            project=project,
            workspace=workspace,
            field="state",
            verb="updated",
            old_identifier=states["backlog"].id,
            new_identifier=states["started"].id,
            actor=create_user,
        )

        backfill_issue_status_transitions(Issue, IssueActivity, State, IssueStatusTransition)
        backfill_issue_status_transitions(Issue, IssueActivity, State, IssueStatusTransition)

        transitions = list(IssueStatusTransition.objects.filter(issue=issue).order_by("transitioned_at", "id"))
        assert len(transitions) == 2
        initial = next(t for t in transitions if t.source == "create")
        assert initial.from_state_id is None
        assert initial.to_state_id == states["backlog"].id
        reconcile = next(t for t in transitions if t.source == "move")
        assert reconcile.from_state_id == states["backlog"].id
        assert reconcile.to_state_id == states["done"].id
