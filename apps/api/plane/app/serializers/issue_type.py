# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import transaction
from django.db.models.functions import Lower, Trim
from rest_framework import serializers

from plane.db.models import Issue, IssueType
from .base import BaseSerializer


class IssueTypeSerializer(BaseSerializer):
    allowed_child_type_ids = serializers.PrimaryKeyRelatedField(
        source="allowed_child_types",
        many=True,
        queryset=IssueType.objects.all(),
        required=False,
    )
    allowed_child_types = serializers.SerializerMethodField()
    is_deleted = serializers.SerializerMethodField()
    description = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = IssueType
        fields = [
            "id",
            "name",
            "description",
            "logo_props",
            "can_have_children",
            "allowed_child_type_ids",
            "allowed_child_types",
            "is_default",
            "is_epic",
            "is_active",
            "is_deleted",
            "deleted_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "allowed_child_types",
            "is_epic",
            "is_active",
            "is_deleted",
            "deleted_at",
            "created_at",
            "updated_at",
        ]

    def get_is_deleted(self, obj):
        return obj.deleted_at is not None

    def _live_children(self, obj):
        children = [child for child in obj.allowed_child_types.all() if child.deleted_at is None]
        children.sort(key=lambda child: (child.created_at, str(child.id)))
        return children

    def get_allowed_child_types(self, obj):
        return [
            {
                "id": str(child.id),
                "name": child.name,
                "logo_props": child.logo_props,
                "can_have_children": child.can_have_children,
            }
            for child in self._live_children(obj)
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["id"] = str(instance.id)
        data["allowed_child_type_ids"] = [str(child.id) for child in self._live_children(instance)]
        data["is_deleted"] = instance.deleted_at is not None
        return data

    def validate_description(self, value):
        return "" if value is None else value

    def validate_name(self, value):
        trimmed = (value or "").strip()
        if not trimmed:
            raise serializers.ValidationError("Name cannot be blank")
        workspace = self.context.get("workspace")
        if workspace is not None:
            queryset = (
                IssueType.objects.filter(workspace=workspace)
                .annotate(normalized_name=Lower(Trim("name")))
                .filter(normalized_name=trimmed.lower())
            )
            if self.instance is not None:
                queryset = queryset.exclude(pk=self.instance.pk)
            if queryset.exists():
                raise serializers.ValidationError("A ticket type with this name already exists in this workspace")
        return trimmed

    def validate_logo_props(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("logo_props must be an object")
        if not value:
            return value
        in_use = value.get("in_use")
        if in_use not in ("icon", "emoji"):
            raise serializers.ValidationError("logo_props.in_use must be 'icon' or 'emoji'")
        if in_use == "icon":
            icon = value.get("icon")
            if not isinstance(icon, dict):
                raise serializers.ValidationError("logo_props.icon is required when in_use is 'icon'")
            if not isinstance(icon.get("name"), str) or not icon["name"].strip():
                raise serializers.ValidationError("logo_props.icon.name is required when in_use is 'icon'")
            if not isinstance(icon.get("color"), str) or not icon["color"].strip():
                raise serializers.ValidationError("logo_props.icon.color is required when in_use is 'icon'")
            if (
                "background_color" in icon
                and icon["background_color"] is not None
                and not isinstance(icon["background_color"], str)
            ):
                raise serializers.ValidationError("logo_props.icon.background_color must be a string")
        else:
            emoji = value.get("emoji")
            if emoji is not None and not isinstance(emoji, dict):
                raise serializers.ValidationError("logo_props.emoji must be an object")
        return value

    def _check_cycles(self, workspace, type_id, proposed_target_ids):
        types = list(IssueType.objects.filter(workspace=workspace).prefetch_related("allowed_child_types"))
        edges = {}
        for issue_type in types:
            if issue_type.pk == type_id:
                continue
            edges[issue_type.pk] = {
                child.pk for child in issue_type.allowed_child_types.all() if child.deleted_at is None
            }
        edges[type_id] = set(proposed_target_ids)
        for target_id in proposed_target_ids:
            stack = [target_id]
            seen = set()
            while stack:
                node = stack.pop()
                if node == type_id:
                    raise serializers.ValidationError("Allowed child types cannot form a cycle")
                if node in seen:
                    continue
                seen.add(node)
                stack.extend(edges.get(node, ()))

    def _validate_update_hierarchy(self, instance, attrs, can_have_children, requested_allowed, effective_allowed):
        workspace_id = instance.workspace_id
        source_allowed = requested_allowed if requested_allowed is not None else effective_allowed
        new_allowed_ids = {child.pk for child in source_allowed} if can_have_children else set()

        if instance.can_have_children and not can_have_children:
            has_children = Issue.objects.filter(
                workspace_id=workspace_id,
                type_id=instance.pk,
                parent_issue__deleted_at__isnull=True,
            ).exists()
            if has_children:
                raise serializers.ValidationError(
                    f"Cannot disable child work items for ticket type '{instance.name}' while its tickets have children"
                )

        if requested_allowed is not None or (instance.can_have_children and not can_have_children):
            old_allowed_ids = {child.pk for child in instance.allowed_child_types.all() if child.deleted_at is None}
            for removed_id in old_allowed_ids - new_allowed_ids:
                in_use = Issue.objects.filter(
                    workspace_id=workspace_id,
                    type_id=removed_id,
                    parent__type_id=instance.pk,
                    parent__deleted_at__isnull=True,
                ).exists()
                if in_use:
                    removed_type = IssueType.all_objects.filter(pk=removed_id).first()
                    removed_name = removed_type.name if removed_type else str(removed_id)
                    raise serializers.ValidationError(
                        f"Cannot remove ticket type '{removed_name}' from allowed child types while existing "
                        "child work items use it"
                    )

    def validate(self, attrs):
        attrs = super().validate(attrs)
        workspace = self.context.get("workspace")
        if workspace is None:
            return attrs
        instance = self.instance
        can_have_children = attrs.get(
            "can_have_children", instance.can_have_children if instance is not None else False
        )
        requested_allowed = attrs.get("allowed_child_types") if "allowed_child_types" in attrs else None
        if requested_allowed is not None:
            requested_allowed = list(requested_allowed)
            if not can_have_children and requested_allowed:
                raise serializers.ValidationError(
                    "allowed_child_type_ids must be empty when can_have_children is false"
                )
            seen = set()
            for target in requested_allowed:
                if target.workspace_id != workspace.id or target.deleted_at is not None:
                    raise serializers.ValidationError(
                        "Allowed child types must be live ticket types in the same workspace"
                    )
                if instance is not None and target.pk == instance.pk:
                    raise serializers.ValidationError("A ticket type cannot be its own allowed child type")
                if target.pk in seen:
                    raise serializers.ValidationError("Duplicate allowed child type ids are not permitted")
                seen.add(target.pk)
            if instance is not None:
                proposed_ids = [target.pk for target in requested_allowed] if can_have_children else []
                self._check_cycles(workspace, instance.pk, proposed_ids)

        if instance is not None:
            if "is_default" in attrs and attrs.get("is_default") is False and instance.is_default:
                raise serializers.ValidationError(
                    "Cannot unset the default ticket type; mark another type as default instead"
                )
            effective_allowed = (
                requested_allowed
                if requested_allowed is not None
                else [child for child in instance.allowed_child_types.all() if child.deleted_at is None]
            )
            if requested_allowed is not None or "can_have_children" in attrs:
                self._validate_update_hierarchy(
                    instance, attrs, can_have_children, requested_allowed, effective_allowed
                )
        return attrs

    def create(self, validated_data):
        workspace = self.context["workspace"]
        allowed = validated_data.pop("allowed_child_types", [])
        can_have_children = validated_data.pop("can_have_children", False)
        is_default = validated_data.pop("is_default", False)
        validated_data.setdefault("description", "")
        with transaction.atomic():
            if is_default:
                IssueType.objects.filter(workspace=workspace, is_default=True).update(is_default=False)
            issue_type = IssueType.objects.create(
                workspace=workspace,
                can_have_children=can_have_children,
                is_default=is_default,
                **validated_data,
            )
            issue_type.allowed_child_types.set(allowed if can_have_children else [])
        return issue_type

    def update(self, instance, validated_data):
        allowed_sent = "allowed_child_types" in validated_data
        allowed = validated_data.pop("allowed_child_types", None)
        is_default_sent = "is_default" in validated_data
        is_default = validated_data.pop("is_default", None)
        can_have_children = validated_data.get("can_have_children", instance.can_have_children)
        with transaction.atomic():
            if is_default_sent and is_default and not instance.is_default:
                IssueType.objects.filter(workspace=instance.workspace, is_default=True).exclude(pk=instance.pk).update(
                    is_default=False
                )
                instance.is_default = True
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()
            if not can_have_children:
                instance.allowed_child_types.clear()
            elif allowed_sent:
                instance.allowed_child_types.set(allowed or [])
        return instance
