# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Django imports
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.utils import timezone

# Module imports
from .base import BaseModel


class IssueStatusTransitionSource(models.TextChoices):
    CREATE = "create", "Create"
    INDIVIDUAL = "individual", "Individual"
    BULK = "bulk", "Bulk"
    MOVE = "move", "Move"


class IssueStatusTransition(BaseModel):
    workspace = models.ForeignKey(
        "db.Workspace",
        on_delete=models.CASCADE,
        related_name="workspace_issue_status_transitions",
        db_index=False,
    )
    project = models.ForeignKey(
        "db.Project",
        on_delete=models.CASCADE,
        related_name="project_issue_status_transitions",
        db_index=False,
    )
    issue = models.ForeignKey(
        "db.Issue",
        on_delete=models.CASCADE,
        related_name="status_transitions",
        db_index=False,
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="issue_status_transitions",
        db_index=False,
    )
    from_state = models.ForeignKey(
        "db.State",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="issue_status_transitions_from",
        db_index=False,
    )
    to_state = models.ForeignKey(
        "db.State",
        on_delete=models.PROTECT,
        related_name="issue_status_transitions_to",
        db_index=False,
    )
    source = models.CharField(
        max_length=20,
        choices=IssueStatusTransitionSource.choices,
        default=IssueStatusTransitionSource.INDIVIDUAL,
    )
    transitioned_at = models.DateTimeField(default=timezone.now)
    idempotency_key = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        verbose_name = "Issue Status Transition"
        verbose_name_plural = "Issue Status Transitions"
        db_table = "issue_status_transitions"
        ordering = ("transitioned_at", "id")
        constraints = [
            models.UniqueConstraint(
                fields=["idempotency_key"],
                condition=Q(idempotency_key__isnull=False),
                name="issue_status_transition_unique_idempotency_key",
            )
        ]
        indexes = [
            models.Index(
                fields=["workspace", "project", "issue", "transitioned_at", "id"],
                name="issue_stat_ws_prj_iss_ts_idx",
            )
        ]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValidationError("Issue status transitions are immutable and cannot be updated.")
        if self.project_id and not self.workspace_id:
            self.workspace_id = self.project.workspace_id
        if self.idempotency_key is not None:
            self.idempotency_key = self.idempotency_key.strip() or None
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValidationError("Issue status transitions are immutable and cannot be deleted.")

    def __str__(self):
        return f"{self.issue_id}: {self.from_state_id} -> {self.to_state_id}"
