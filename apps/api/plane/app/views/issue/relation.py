# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Python imports
import json

# Django imports
from django.utils import timezone
from django.db.models import Q, OuterRef, F, Func, UUIDField, Value, Subquery
from django.core.serializers.json import DjangoJSONEncoder
from django.db.models.functions import Coalesce
from django.contrib.postgres.aggregates import ArrayAgg
from django.contrib.postgres.fields import ArrayField

# Third Party imports
from rest_framework.response import Response
from rest_framework import status

# Module imports
from .. import BaseViewSet
from plane.app.serializers import IssueRelationSerializer, RelatedIssueSerializer
from plane.app.permissions import ProjectEntityPermission
from plane.db.models import (
    Project,
    IssueRelation,
    Issue,
    FileAsset,
    IssueLink,
    CycleIssue,
    IssueAssignee,
    IssueLabel,
)
from plane.bgtasks.issue_activities_task import issue_activity
from plane.utils.issue_relation_counts import issue_relation_count_annotations
from plane.utils.issue_relation_mapper import get_actual_relation
from plane.utils.host import base_host


class IssueRelationViewSet(BaseViewSet):
    serializer_class = IssueRelationSerializer
    model = IssueRelation
    permission_classes = [ProjectEntityPermission]

    RELATION_BUCKETS = (
        "blocking",
        "blocked_by",
        "relates_to",
        "duplicate",
        "duplicated_by",
        "clone",
        "cloned_by",
        "start_after",
        "start_before",
        "finish_after",
        "finish_before",
        "implemented_by",
        "implements",
    )

    def list(self, request, slug, project_id, issue_id):
        buckets = {name: set() for name in self.RELATION_BUCKETS}
        relations = (
            IssueRelation.objects.filter(Q(issue_id=issue_id) | Q(related_issue_id=issue_id))
            .filter(workspace__slug=slug, deleted_at__isnull=True)
            .values_list("issue_id", "related_issue_id", "relation_type")
        )

        for rel_issue_id, rel_related_id, relation_type in relations:
            if relation_type == "blocked_by":
                if rel_related_id == issue_id:
                    buckets["blocking"].add(rel_issue_id)
                if rel_issue_id == issue_id:
                    buckets["blocked_by"].add(rel_related_id)
            elif relation_type == "relates_to":
                if rel_issue_id == issue_id:
                    buckets["relates_to"].add(rel_related_id)
                if rel_related_id == issue_id:
                    buckets["relates_to"].add(rel_issue_id)
            elif relation_type == "duplicate":
                if rel_issue_id == issue_id:
                    buckets["duplicate"].add(rel_related_id)
                if rel_related_id == issue_id:
                    buckets["duplicated_by"].add(rel_issue_id)
            elif relation_type == "clone":
                if rel_issue_id == issue_id:
                    buckets["clone"].add(rel_related_id)
                if rel_related_id == issue_id:
                    buckets["cloned_by"].add(rel_issue_id)
            elif relation_type == "start_before":
                if rel_related_id == issue_id:
                    buckets["start_after"].add(rel_issue_id)
                if rel_issue_id == issue_id:
                    buckets["start_before"].add(rel_related_id)
            elif relation_type == "finish_before":
                if rel_related_id == issue_id:
                    buckets["finish_after"].add(rel_issue_id)
                if rel_issue_id == issue_id:
                    buckets["finish_before"].add(rel_related_id)
            elif relation_type == "implemented_by":
                if rel_issue_id == issue_id:
                    buckets["implemented_by"].add(rel_related_id)
                if rel_related_id == issue_id:
                    buckets["implements"].add(rel_issue_id)

        # Fields
        fields = [
            "id",
            "name",
            "state_id",
            "sort_order",
            "priority",
            "sequence_id",
            "project_id",
            "type_id",
            "label_ids",
            "assignee_ids",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
            "relation_count",
            "blocking_count",
            "blocked_by_count",
        ]

        related_ids = set().union(*buckets.values())
        issue_rows = []
        if related_ids:
            queryset = (
                Issue.issue_objects.filter(workspace__slug=slug, pk__in=related_ids)
                .annotate(
                    cycle_id=Subquery(
                        CycleIssue.objects.filter(issue=OuterRef("id"), deleted_at__isnull=True).values("cycle_id")[:1]
                    )
                )
                .annotate(
                    link_count=IssueLink.objects.filter(issue=OuterRef("id"))
                    .order_by()
                    .annotate(count=Func(F("id"), function="Count"))
                    .values("count")
                )
                .annotate(
                    attachment_count=FileAsset.objects.filter(
                        issue_id=OuterRef("id"),
                        entity_type=FileAsset.EntityTypeContext.ISSUE_ATTACHMENT,
                    )
                    .order_by()
                    .annotate(count=Func(F("id"), function="Count"))
                    .values("count")
                )
                .annotate(
                    sub_issues_count=Issue.issue_objects.filter(parent=OuterRef("id"))
                    .order_by()
                    .annotate(count=Func(F("id"), function="Count"))
                    .values("count")
                )
                .annotate(**issue_relation_count_annotations())
                .annotate(
                    label_ids=Coalesce(
                        Subquery(
                            IssueLabel.objects.filter(issue_id=OuterRef("pk"), deleted_at__isnull=True)
                            .order_by()
                            .values("issue_id")
                            .annotate(arr=ArrayAgg("label_id", distinct=True))
                            .values("arr"),
                            output_field=ArrayField(UUIDField()),
                        ),
                        Value([], output_field=ArrayField(UUIDField())),
                    ),
                    assignee_ids=Coalesce(
                        Subquery(
                            IssueAssignee.objects.filter(
                                issue_id=OuterRef("pk"),
                                deleted_at__isnull=True,
                                assignee__member_project__is_active=True,
                            )
                            .order_by()
                            .values("issue_id")
                            .annotate(arr=ArrayAgg("assignee_id", distinct=True))
                            .values("arr"),
                            output_field=ArrayField(UUIDField()),
                        ),
                        Value([], output_field=ArrayField(UUIDField())),
                    ),
                )
            )
            issue_rows = list(queryset.order_by("-created_at").values(*fields))

        response_data = {
            name: [{**row, "relation_type": name} for row in issue_rows if row["id"] in ids]
            for name, ids in buckets.items()
        }

        return Response(response_data, status=status.HTTP_200_OK)

    def create(self, request, slug, project_id, issue_id):
        relation_type = request.data.get("relation_type", None)
        if relation_type is None:
            return Response(
                {"message": "Issue relation type is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        issues = request.data.get("issues", [])
        project = Project.objects.get(pk=project_id)

        # Scope to workspace to prevent cross-tenant IDOR
        # Relations can cross projects so only workspace scope is enforced
        issues = list(
            Issue.issue_objects.filter(
                workspace__slug=slug,
                pk__in=issues,
            ).values_list("id", flat=True)
        )

        swap_relation_types = [
            "blocking",
            "start_after",
            "finish_after",
            "duplicated_by",
            "cloned_by",
            "implements",
        ]

        issue_relation = IssueRelation.objects.bulk_create(
            [
                IssueRelation(
                    issue_id=(issue if relation_type in swap_relation_types else issue_id),
                    related_issue_id=(issue_id if relation_type in swap_relation_types else issue),
                    relation_type=(get_actual_relation(relation_type)),
                    project_id=project_id,
                    workspace_id=project.workspace_id,
                    created_by=request.user,
                    updated_by=request.user,
                )
                for issue in issues
            ],
            batch_size=10,
            ignore_conflicts=True,
        )

        issue_activity.delay(
            type="issue_relation.activity.created",
            requested_data=json.dumps(request.data, cls=DjangoJSONEncoder),
            actor_id=str(request.user.id),
            issue_id=str(issue_id),
            project_id=str(project_id),
            current_instance=None,
            epoch=int(timezone.now().timestamp()),
            notification=True,
            origin=base_host(request=request, is_app=True),
        )

        if relation_type in swap_relation_types:
            return Response(
                RelatedIssueSerializer(issue_relation, many=True).data,
                status=status.HTTP_201_CREATED,
            )
        else:
            return Response(
                IssueRelationSerializer(issue_relation, many=True).data,
                status=status.HTTP_201_CREATED,
            )

    def remove_relation(self, request, slug, project_id, issue_id):
        related_issue = request.data.get("related_issue", None)

        issue_relations = IssueRelation.objects.filter(
            workspace__slug=slug,
        ).filter(
            Q(issue_id=related_issue, related_issue_id=issue_id) | Q(issue_id=issue_id, related_issue_id=related_issue)
        )
        issue_relations = issue_relations.first()
        current_instance = json.dumps(IssueRelationSerializer(issue_relations).data, cls=DjangoJSONEncoder)
        issue_relations.delete()
        issue_activity.delay(
            type="issue_relation.activity.deleted",
            requested_data=json.dumps(request.data, cls=DjangoJSONEncoder),
            actor_id=str(request.user.id),
            issue_id=str(issue_id),
            project_id=str(project_id),
            current_instance=current_instance,
            epoch=int(timezone.now().timestamp()),
            notification=True,
            origin=base_host(request=request, is_app=True),
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
