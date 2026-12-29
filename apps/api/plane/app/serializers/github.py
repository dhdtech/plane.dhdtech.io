# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Django imports
from django.db.models import F

# Third party imports
from rest_framework import serializers

# Module imports
from plane.app.serializers.base import BaseSerializer
from plane.db.models import (
    GithubBranch,
    GithubCommit,
    GithubDeployment,
    GithubPullRequest,
    GithubRepositoryLink,
    State,
)
from plane.utils.github import (
    aggregate_pr_checks_status,
    get_automation_config,
    get_config_token,
    get_webhook_endpoint,
    get_webhook_endpoint_for_id,
    mask_token,
)


class GithubRepositoryLiteSerializer(BaseSerializer):
    class Meta:
        model = GithubRepositoryLink
        fields = ("id", "full_name", "html_url")


class GithubRepositoryLinkSerializer(BaseSerializer):
    webhook_url = serializers.SerializerMethodField()

    class Meta:
        model = GithubRepositoryLink
        fields = (
            "id",
            "repo_id",
            "owner",
            "name",
            "full_name",
            "html_url",
            "default_branch",
            "webhook_id",
            "webhook_active",
            "webhook_url",
            "last_synced_at",
            "last_error",
            "is_active",
        )

    def get_webhook_url(self, obj):
        config = self.context.get("config")
        config_id = config.id if config is not None else obj.integration_id
        if not config_id:
            return None
        return get_webhook_endpoint_for_id(config_id)


class GithubPullRequestIssueSerializer(BaseSerializer):
    repository = GithubRepositoryLiteSerializer(read_only=True)
    checks = serializers.SerializerMethodField()
    deployments = serializers.SerializerMethodField()

    class Meta:
        model = GithubPullRequest
        fields = (
            "id",
            "number",
            "title",
            "state",
            "is_draft",
            "merged",
            "html_url",
            "author_login",
            "author_avatar_url",
            "head_ref",
            "base_ref",
            "repository",
            "commits_count",
            "additions",
            "deletions",
            "changed_files",
            "review_decision",
            "checks_status",
            "checks",
            "deployments",
            "github_created_at",
            "github_updated_at",
            "merged_at",
            "closed_at",
        )

    def get_checks(self, obj):
        runs = [
            run
            for run in obj.check_runs.all()
            if getattr(run, "deleted_at", None) is None
        ]
        runs.sort(key=lambda run: ((run.name or "").lower(), str(run.id)))
        return [
            {
                "id": str(run.id),
                "name": run.name,
                "status": run.status,
                "conclusion": run.conclusion,
                "html_url": run.html_url,
            }
            for run in runs
        ]

    def get_deployments(self, obj):
        deployments = [
            deployment
            for deployment in obj.deployments.all()
            if getattr(deployment, "deleted_at", None) is None
        ]
        return [
            {
                "id": str(deployment.id),
                "environment": deployment.environment,
                "state": deployment.state,
                "description": deployment.description,
                "html_url": deployment.html_url,
            }
            for deployment in deployments
        ]


class GithubCommitIssueSerializer(BaseSerializer):
    repository = GithubRepositoryLiteSerializer(read_only=True)
    short_sha = serializers.SerializerMethodField()

    class Meta:
        model = GithubCommit
        fields = (
            "id",
            "sha",
            "short_sha",
            "message",
            "author_name",
            "author_email",
            "author_login",
            "author_avatar_url",
            "html_url",
            "branch",
            "committed_at",
            "repository",
        )

    def get_short_sha(self, obj):
        return (obj.sha or "")[:7]


class GithubBranchIssueSerializer(BaseSerializer):
    repository = GithubRepositoryLiteSerializer(read_only=True)

    class Meta:
        model = GithubBranch
        fields = ("id", "name", "html_url", "head_sha", "is_default", "repository")


class GithubDeploymentIssueSerializer(BaseSerializer):
    repository = GithubRepositoryLiteSerializer(read_only=True)

    class Meta:
        model = GithubDeployment
        fields = (
            "id",
            "environment",
            "state",
            "description",
            "html_url",
            "sha",
            "ref",
            "repository",
        )


def serialize_management_payload(config, project):
    states = State.objects.filter(project=project).order_by("sequence")
    available_states = [
        {
            "id": str(state.id),
            "name": state.name,
            "group": state.group,
            "color": state.color,
        }
        for state in states
    ]
    token = get_config_token(config) if config is not None else ""
    connected = bool(config is not None and config.is_active and token)

    repositories_data = []
    account = None
    token_masked = None
    webhook_endpoint = None
    webhook_secret = None
    if config is not None:
        repositories = config.repositories.select_related("integration").order_by("-created_at")
        repositories_data = GithubRepositoryLinkSerializer(
            repositories, many=True, context={"config": config}
        ).data
        if config.github_login or config.github_name or config.github_avatar_url:
            account = {
                "login": config.github_login or "",
                "name": config.github_name or "",
                "avatar_url": config.github_avatar_url or "",
            }
        token_masked = mask_token(token) if token else None
        webhook_endpoint = get_webhook_endpoint(config)
        webhook_secret = config.webhook_secret

    return {
        "connected": connected,
        "account": account,
        "token_masked": token_masked,
        "repositories": repositories_data,
        "automation": get_automation_config(config),
        "available_states": available_states,
        "webhook_endpoint": webhook_endpoint,
        "webhook_secret": webhook_secret,
        "last_error": config.last_error if config is not None else "",
    }


def _empty_issue_development_payload():
    return {
        "integration_connected": False,
        "pull_requests": [],
        "commits": [],
        "branches": [],
        "deployments": [],
        "summary": {
            "pull_requests": 0,
            "open_pull_requests": 0,
            "merged_pull_requests": 0,
            "checks_status": "pending",
            "commits": 0,
            "branches": 0,
            "deployments": 0,
        },
    }


_PR_STATUS_PRECEDENCE = {"open": 0, "merged": 1, "closed": 2}


def _pull_request_status(state, merged):
    if state == "open":
        return "open"
    if merged or state == "merged":
        return "merged"
    return "closed"


def serialize_issue_pr_statuses(project, config):
    if config is None:
        return {"integration_connected": False, "issue_pr_statuses": {}}

    rows = (
        GithubPullRequest.objects.filter(
            project_id=project.id,
            workspace_id=project.workspace_id,
            deleted_at__isnull=True,
            issues__project_id=project.id,
            issues__workspace_id=project.workspace_id,
            issues__deleted_at__isnull=True,
        )
        .order_by(F("github_updated_at").desc(nulls_last=True), "-created_at")
        .values_list("issues__id", "state", "merged", "number", "html_url")
    )
    issue_pr_statuses = {}
    for issue_id, state, merged, number, html_url in rows:
        status = _pull_request_status(state, merged)
        current = issue_pr_statuses.get(str(issue_id))
        if (
            current is None
            or _PR_STATUS_PRECEDENCE[status] < _PR_STATUS_PRECEDENCE[current["status"]]
        ):
            issue_pr_statuses[str(issue_id)] = {
                "status": status,
                "number": number,
                "html_url": html_url,
            }
    return {"integration_connected": True, "issue_pr_statuses": issue_pr_statuses}


def serialize_issue_development(issue, config):
    if config is None:
        return _empty_issue_development_payload()

    pull_requests = list(
        issue.github_pull_requests.select_related("repository")
        .prefetch_related("check_runs", "deployments")
        .filter(deleted_at__isnull=True)
        .order_by(F("github_updated_at").desc(nulls_last=True), "-created_at")
    )
    commits = list(
        issue.github_commits.select_related("repository")
        .filter(deleted_at__isnull=True)
        .order_by(F("committed_at").desc(nulls_last=True), "-created_at")
    )
    branches = list(
        issue.github_branches.select_related("repository")
        .filter(deleted_at__isnull=True)
        .order_by("name")
    )
    deployments = list(
        issue.github_deployments.select_related("repository")
        .filter(deleted_at__isnull=True)
        .order_by("-created_at")
    )

    return {
        "integration_connected": True,
        "pull_requests": GithubPullRequestIssueSerializer(pull_requests, many=True).data,
        "commits": GithubCommitIssueSerializer(commits, many=True).data,
        "branches": GithubBranchIssueSerializer(branches, many=True).data,
        "deployments": GithubDeploymentIssueSerializer(deployments, many=True).data,
        "summary": {
            "pull_requests": len(pull_requests),
            "open_pull_requests": len(
                [pull_request for pull_request in pull_requests if pull_request.state == "open"]
            ),
            "merged_pull_requests": len(
                [
                    pull_request
                    for pull_request in pull_requests
                    if pull_request.merged or pull_request.state == "merged"
                ]
            ),
            "checks_status": aggregate_pr_checks_status(
                [pull_request.checks_status for pull_request in pull_requests]
            ),
            "commits": len(commits),
            "branches": len(branches),
            "deployments": len(deployments),
        },
    }
