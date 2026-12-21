# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import transaction
from django.db.models.functions import Lower, Trim
from django.utils import timezone

from plane.db.models import Issue, IssueLabel, State, StateGroup

EPIC_LABEL_NAME = "epic"


def is_epic_issue(issue_id) -> bool:
    """Return True when the issue carries a live label named "epic" (trimmed, case-insensitive)."""
    return (
        IssueLabel.objects.filter(
            issue_id=issue_id,
            deleted_at__isnull=True,
            label__deleted_at__isnull=True,
        )
        .annotate(normalized_label_name=Lower(Trim("label__name")))
        .filter(normalized_label_name=EPIC_LABEL_NAME)
        .exists()
    )


def sync_epic_children_state(issue, previous_state_id, user=None) -> int:
    """Propagate a state change on an epic work item to its direct active children.

    Returns the number of child work items updated.
    """
    if issue is None or previous_state_id == issue.state_id:
        return 0
    if issue.state_id is None or not is_epic_issue(issue.id):
        return 0

    target_state = State.all_state_objects.filter(pk=issue.state_id, deleted_at__isnull=True).only("group").first()
    if target_state is None:
        return 0

    now = timezone.now()
    completed_at = now if target_state.group == StateGroup.COMPLETED.value else None
    updated_by_id = user.id if user is not None and getattr(user, "is_authenticated", False) else None

    with transaction.atomic():
        return Issue.issue_objects.filter(
            parent_id=issue.id,
            workspace_id=issue.workspace_id,
            project_id=issue.project_id,
        ).update(
            state_id=issue.state_id,
            completed_at=completed_at,
            updated_by_id=updated_by_id,
            updated_at=now,
        )
