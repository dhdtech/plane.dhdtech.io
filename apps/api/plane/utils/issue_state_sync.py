# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import transaction
from django.utils import timezone

from plane.db.models import Issue, IssueStatusTransition, State, StateGroup


def sync_children_state(issue, previous_state_id, user=None) -> int:
    """Propagate a state change on any work item to its direct active children.

    Returns the number of child work items updated.
    """
    if issue is None or previous_state_id == issue.state_id:
        return 0
    if issue.state_id is None:
        return 0

    target_state = State.all_state_objects.filter(pk=issue.state_id, deleted_at__isnull=True).only("group").first()
    if target_state is None:
        return 0

    now = timezone.now()
    completed_at = now if target_state.group == StateGroup.COMPLETED.value else None
    updated_by_id = user.id if user is not None and getattr(user, "is_authenticated", False) else None
    children = Issue.issue_objects.filter(
        parent_id=issue.id,
        workspace_id=issue.workspace_id,
        project_id=issue.project_id,
    )
    changed_children = list(children.exclude(state_id=issue.state_id).values_list("pk", "state_id"))

    with transaction.atomic():
        updated = children.update(
            state_id=issue.state_id,
            completed_at=completed_at,
            updated_by_id=updated_by_id,
            updated_at=now,
        )
        if changed_children:
            IssueStatusTransition.objects.bulk_create(
                [
                    IssueStatusTransition(
                        workspace_id=issue.workspace_id,
                        project_id=issue.project_id,
                        issue_id=child_id,
                        actor_id=updated_by_id,
                        from_state_id=previous_child_state_id,
                        to_state_id=issue.state_id,
                        source="bulk",
                        transitioned_at=now,
                    )
                    for child_id, previous_child_state_id in changed_children
                ],
                batch_size=500,
            )
        return updated
