# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from rest_framework.serializers import ValidationError

from plane.db.models import Issue, IssueType


def get_default_issue_type(workspace_id):
    if not workspace_id:
        return None
    return IssueType.objects.filter(workspace_id=workspace_id, is_default=True).order_by("created_at", "id").first()


def validate_issue_type_for_workspace(issue_type, workspace_id):
    if issue_type is None:
        raise ValidationError("A valid ticket type is required")
    if not IssueType.objects.filter(pk=issue_type.pk, workspace_id=workspace_id).exists():
        raise ValidationError("Ticket type must be a live ticket type in the same workspace")


def validate_parent_child_hierarchy(parent, child_type, workspace_id):
    if parent is None:
        return
    parent_type = (
        IssueType.objects.filter(pk=parent.type_id, workspace_id=workspace_id).first() if parent.type_id else None
    )
    if parent_type is None:
        raise ValidationError("Parent work item must have a live ticket type")
    if not parent_type.can_have_children:
        raise ValidationError(f"Ticket type '{parent_type.name}' cannot have child work items")
    if child_type is None:
        raise ValidationError("Child work item must have a live ticket type")
    if not parent_type.allowed_child_types.filter(
        pk=child_type.pk, workspace_id=workspace_id, deleted_at__isnull=True
    ).exists():
        raise ValidationError(f"Ticket type '{child_type.name}' is not allowed as a child of '{parent_type.name}'")


def validate_children_hierarchy(issue, issue_type, workspace_id):
    child_type_ids = list(Issue.objects.filter(parent_id=issue.id).values_list("type_id", flat=True))
    if not child_type_ids:
        return
    if issue_type is None:
        raise ValidationError("Work item must have a live ticket type")
    if not issue_type.can_have_children:
        raise ValidationError(f"Ticket type '{issue_type.name}' cannot have child work items")
    allowed_ids = set(
        issue_type.allowed_child_types.filter(workspace_id=workspace_id, deleted_at__isnull=True).values_list(
            "id", flat=True
        )
    )
    if any(child_type_id is None or child_type_id not in allowed_ids for child_type_id in child_type_ids):
        raise ValidationError(
            f"Existing child work items have ticket types that are not allowed by '{issue_type.name}'"
        )
