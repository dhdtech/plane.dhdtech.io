# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db.models import F, Func, IntegerField, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce

from plane.db.models import IssueRelation


def _count_subquery(queryset):
    return Coalesce(
        Subquery(
            queryset.order_by().annotate(count=Func(F("id"), function="Count")).values("count"),
            output_field=IntegerField(),
        ),
        Value(0),
    )


def issue_relation_count_annotations():
    return {
        "relation_count": _count_subquery(
            IssueRelation.objects.filter(
                Q(issue_id=OuterRef("id")) | Q(related_issue_id=OuterRef("id")),
                deleted_at__isnull=True,
            )
        ),
        "blocking_count": _count_subquery(
            IssueRelation.objects.filter(
                related_issue_id=OuterRef("id"),
                relation_type="blocked_by",
                deleted_at__isnull=True,
            )
        ),
        "blocked_by_count": _count_subquery(
            IssueRelation.objects.filter(
                issue_id=OuterRef("id"),
                relation_type="blocked_by",
                deleted_at__isnull=True,
            )
        ),
    }
