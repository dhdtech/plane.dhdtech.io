# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.urls import path

from plane.app.views import (
    TicketTypeDetailEndpoint,
    TicketTypeListCreateEndpoint,
    TicketTypeRestoreEndpoint,
)

urlpatterns = [
    path(
        "workspaces/<str:slug>/ticket-types/",
        TicketTypeListCreateEndpoint.as_view(),
        name="workspace-ticket-types",
    ),
    path(
        "workspaces/<str:slug>/ticket-types/<uuid:pk>/restore/",
        TicketTypeRestoreEndpoint.as_view(),
        name="workspace-ticket-type-restore",
    ),
    path(
        "workspaces/<str:slug>/ticket-types/<uuid:pk>/",
        TicketTypeDetailEndpoint.as_view(),
        name="workspace-ticket-type-detail",
    ),
]
