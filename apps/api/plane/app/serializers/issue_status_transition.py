# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from rest_framework import serializers

from plane.db.models import IssueStatusTransition

from .base import BaseSerializer


class IssueStatusTransitionSerializer(BaseSerializer):
    issue_id = serializers.UUIDField(read_only=True)
    project_id = serializers.UUIDField(read_only=True)
    from_state_id = serializers.UUIDField(read_only=True, allow_null=True)
    to_state_id = serializers.UUIDField(read_only=True)
    actor_id = serializers.UUIDField(read_only=True, allow_null=True)

    class Meta:
        model = IssueStatusTransition
        fields = [
            "id",
            "issue_id",
            "project_id",
            "from_state_id",
            "to_state_id",
            "source",
            "actor_id",
            "transitioned_at",
        ]
        read_only_fields = fields
