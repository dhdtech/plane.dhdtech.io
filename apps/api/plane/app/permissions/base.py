# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from plane.db.models import WorkspaceMember, ProjectMember
from functools import wraps
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Exists

from enum import Enum


class ROLE(Enum):
    ADMIN = 20
    MEMBER = 15
    GUEST = 5


def allow_permission(allowed_roles, level="PROJECT", creator=False, model=None):
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(instance, request, *args, **kwargs):
            allowed_role_values = [role.value if isinstance(role, ROLE) else role for role in allowed_roles]
            slug = kwargs["slug"]
            workspace_member = WorkspaceMember.objects.filter(
                member=request.user,
                workspace__slug=slug,
                is_active=True,
            )
            creator_check = bool(creator and model)

            # Check role permissions
            if level == "WORKSPACE":
                if creator_check:
                    row = (
                        workspace_member.annotate(
                            is_creator=Exists(
                                model.objects.filter(id=kwargs["pk"], created_by=request.user)
                            )
                        )
                        .values_list("role", "is_creator")
                        .first()
                    )
                    if row is None:
                        return Response(
                            {"error": "You don't have the required permissions."},
                            status=status.HTTP_403_FORBIDDEN,
                        )
                    role, is_creator = row
                    if is_creator or role in allowed_role_values:
                        return view_func(instance, request, *args, **kwargs)
                else:
                    role = workspace_member.values_list("role", flat=True).first()
                    if role in allowed_role_values:
                        return view_func(instance, request, *args, **kwargs)
            else:
                annotations = {
                    "is_workspace_member": Exists(workspace_member),
                    "is_workspace_admin": Exists(
                        workspace_member.filter(role=ROLE.ADMIN.value)
                    ),
                }
                if creator_check:
                    annotations["is_creator"] = Exists(
                        model.objects.filter(id=kwargs["pk"], created_by=request.user)
                    )
                project_member = (
                    ProjectMember.objects.filter(
                        member=request.user,
                        workspace__slug=slug,
                        project_id=kwargs["project_id"],
                        is_active=True,
                    )
                    .annotate(**annotations)
                    .values(
                        "role",
                        "is_workspace_member",
                        "is_workspace_admin",
                        *(["is_creator"] if creator_check else []),
                    )
                    .first()
                )
                if project_member is not None:
                    role = project_member["role"]
                    request.project_member_role = role
                    # The original creator branch requires active workspace
                    # membership before anything else; preserve that gate.
                    if creator_check and not project_member["is_workspace_member"]:
                        return Response(
                            {"error": "You don't have the required permissions."},
                            status=status.HTTP_403_FORBIDDEN,
                        )
                    if creator_check and project_member["is_creator"]:
                        return view_func(instance, request, *args, **kwargs)
                    if role in allowed_role_values or project_member["is_workspace_admin"]:
                        return view_func(instance, request, *args, **kwargs)
                elif creator_check:
                    # Without a project membership only the creator branch can
                    # grant access, and it still requires workspace membership.
                    is_creator = (
                        workspace_member.annotate(
                            is_creator=Exists(
                                model.objects.filter(id=kwargs["pk"], created_by=request.user)
                            )
                        )
                        .filter(is_creator=True)
                        .exists()
                    )
                    if is_creator:
                        return view_func(instance, request, *args, **kwargs)

            # Return permission denied if no conditions are met
            return Response(
                {"error": "You don't have the required permissions."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return _wrapped_view

    return decorator
