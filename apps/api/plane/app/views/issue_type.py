# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import transaction
from django.db.models.functions import Lower, Trim
from django.utils import timezone

from rest_framework import status
from rest_framework.response import Response

from plane.app.permissions import ROLE, WorkspaceViewerPermission, allow_permission
from plane.app.serializers import IssueTypeSerializer
from plane.app.views.base import BaseAPIView
from plane.db.models import DraftIssue, Issue, IssueType, Workspace, WorkspaceMember


class TicketTypeListCreateEndpoint(BaseAPIView):
    permission_classes = [WorkspaceViewerPermission]

    def get(self, request, slug):
        workspace = Workspace.objects.filter(slug=slug).first()
        if workspace is None:
            return Response({"error": "Workspace not found"}, status=status.HTTP_404_NOT_FOUND)
        include_deleted = str(request.GET.get("include_deleted", "false")).lower() == "true"
        manager = IssueType.all_objects if include_deleted else IssueType.objects
        ticket_types = (
            manager.filter(workspace=workspace).order_by("created_at", "id").prefetch_related("allowed_child_types")
        )
        return Response(IssueTypeSerializer(ticket_types, many=True).data, status=status.HTTP_200_OK)

    @allow_permission([ROLE.ADMIN], level="WORKSPACE")
    def post(self, request, slug):
        workspace = Workspace.objects.get(slug=slug)
        serializer = IssueTypeSerializer(data=request.data, context={"workspace": workspace})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TicketTypeDetailEndpoint(BaseAPIView):
    permission_classes = [WorkspaceViewerPermission]

    def get(self, request, slug, pk):
        workspace = Workspace.objects.filter(slug=slug).first()
        if workspace is None:
            return Response({"error": "Workspace not found"}, status=status.HTTP_404_NOT_FOUND)
        issue_type = IssueType.all_objects.filter(workspace=workspace, pk=pk).first()
        if issue_type is None:
            return Response({"error": "Ticket type not found"}, status=status.HTTP_404_NOT_FOUND)
        if (
            issue_type.deleted_at is not None
            and not WorkspaceMember.objects.filter(
                workspace=workspace,
                member=request.user,
                role=ROLE.ADMIN.value,
                is_active=True,
            ).exists()
        ):
            return Response({"error": "Ticket type not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response(IssueTypeSerializer(issue_type).data, status=status.HTTP_200_OK)

    @allow_permission([ROLE.ADMIN], level="WORKSPACE")
    def patch(self, request, slug, pk):
        workspace = Workspace.objects.get(slug=slug)
        issue_type = IssueType.objects.filter(workspace=workspace, pk=pk).first()
        if issue_type is None:
            return Response({"error": "Ticket type not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = IssueTypeSerializer(issue_type, data=request.data, partial=True, context={"workspace": workspace})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @allow_permission([ROLE.ADMIN], level="WORKSPACE")
    def delete(self, request, slug, pk):
        workspace = Workspace.objects.get(slug=slug)
        issue_type = IssueType.objects.filter(workspace=workspace, pk=pk).first()
        if issue_type is None:
            return Response({"error": "Ticket type not found"}, status=status.HTTP_404_NOT_FOUND)
        if issue_type.is_default:
            return Response(
                {"error": "The default ticket type cannot be deleted"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Issue.objects.filter(workspace=workspace, type_id=issue_type.id).exists():
            return Response(
                {"error": "Cannot delete a ticket type that is used by work items"},
                status=status.HTTP_409_CONFLICT,
            )
        if DraftIssue.objects.filter(workspace=workspace, type_id=issue_type.id).exists():
            return Response(
                {"error": "Cannot delete a ticket type that is used by draft work items"},
                status=status.HTTP_409_CONFLICT,
            )
        now = timezone.now()
        with transaction.atomic():
            issue_type.deleted_at = now
            issue_type.save(update_fields=["deleted_at", "updated_at"])
            for parent in issue_type.allowed_as_child_of.all():
                parent.allowed_child_types.remove(issue_type)
        return Response(status=status.HTTP_204_NO_CONTENT)


class TicketTypeRestoreEndpoint(BaseAPIView):
    permission_classes = [WorkspaceViewerPermission]

    @allow_permission([ROLE.ADMIN], level="WORKSPACE")
    def post(self, request, slug, pk):
        workspace = Workspace.objects.get(slug=slug)
        issue_type = IssueType.all_objects.filter(workspace=workspace, pk=pk).first()
        if issue_type is None:
            return Response({"error": "Ticket type not found"}, status=status.HTTP_404_NOT_FOUND)
        if issue_type.deleted_at is None:
            return Response({"error": "Ticket type is not deleted"}, status=status.HTTP_400_BAD_REQUEST)
        normalized_name = (issue_type.name or "").strip().lower()
        conflict = (
            IssueType.objects.filter(workspace=workspace)
            .annotate(normalized_name=Lower(Trim("name")))
            .filter(normalized_name=normalized_name)
            .exists()
        )
        if conflict:
            return Response(
                {"error": "A live ticket type with this name already exists in this workspace"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        update_fields = ["deleted_at", "updated_at"]
        if issue_type.is_default and IssueType.objects.filter(workspace=workspace, is_default=True).exists():
            issue_type.is_default = False
            update_fields.append("is_default")
        issue_type.deleted_at = None
        issue_type.save(update_fields=update_fields)
        return Response(IssueTypeSerializer(issue_type).data, status=status.HTTP_200_OK)
