# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.urls import path

from plane.app.views import (
    GithubIntegrationEndpoint,
    GithubIntegrationConnectEndpoint,
    GithubRepositoriesEndpoint,
    GithubRepositoryDetailEndpoint,
    GithubIntegrationSyncEndpoint,
    IssueGithubDevelopmentEndpoint,
    IssueGithubLinksEndpoint,
    ProjectIssuePrStatusEndpoint,
    IssueGithubBranchesEndpoint,
    GithubWebhookEndpoint,
)

urlpatterns = [
    path(
        "integrations/github/webhook/<uuid:config_id>/",
        GithubWebhookEndpoint.as_view(),
        name="github-webhook",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github/",
        GithubIntegrationEndpoint.as_view(),
        name="github-integration",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github/connect/",
        GithubIntegrationConnectEndpoint.as_view(),
        name="github-integration-connect",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github/repositories/",
        GithubRepositoriesEndpoint.as_view(),
        name="github-repositories",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github/repositories/<uuid:link_id>/",
        GithubRepositoryDetailEndpoint.as_view(),
        name="github-repository-detail",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github/sync/",
        GithubIntegrationSyncEndpoint.as_view(),
        name="github-sync",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github/issue-pr-status/",
        ProjectIssuePrStatusEndpoint.as_view(),
        name="github-issue-pr-status",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/github/",
        IssueGithubDevelopmentEndpoint.as_view(),
        name="issue-github-development",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/github/links/",
        IssueGithubLinksEndpoint.as_view(),
        name="issue-github-links",
    ),
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/github/branches/",
        IssueGithubBranchesEndpoint.as_view(),
        name="issue-github-branches",
    ),
]
