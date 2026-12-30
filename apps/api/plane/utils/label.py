# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import random

from django.db.models import Q

from plane.db.models import Label, Project

LABEL_COLOR_MAX_ATTEMPTS = 1000


def get_existing_label_colors(project_id, exclude_id=None):
    """Return normalized colors used by a project's labels and workspace-level labels."""
    if not project_id:
        return set()
    workspace_id = Project.objects.filter(pk=project_id).values_list("workspace_id", flat=True).first()
    colors = Label.objects.filter(Q(project_id=project_id) | Q(workspace_id=workspace_id, project__isnull=True))
    if exclude_id is not None:
        colors = colors.exclude(pk=exclude_id)
    return {color.strip().lower() for color in colors.values_list("color", flat=True) if color and color.strip()}


def generate_unique_label_color(existing_colors):
    """Return a random hex color absent from existing_colors, bounded with a fallback."""
    for _ in range(LABEL_COLOR_MAX_ATTEMPTS):
        color = f"#{random.randint(0, 0xFFFFFF):06X}"
        if color.lower() not in existing_colors:
            return color
    return f"#{random.randint(0, 0xFFFFFF):06X}"


def resolve_label_color(project_id, color=None, exclude_id=None):
    """Keep a unique explicit color, otherwise assign a unique random hex color."""
    existing_colors = get_existing_label_colors(project_id, exclude_id=exclude_id)
    if color and str(color).strip() and str(color).strip().lower() not in existing_colors:
        return color
    return generate_unique_label_color(existing_colors)
