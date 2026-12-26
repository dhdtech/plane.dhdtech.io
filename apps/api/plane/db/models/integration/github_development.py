# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import secrets

# Django imports
from django.db import models
from django.db.models import Q

# Module imports
from plane.db.models.project import ProjectBaseModel


def generate_webhook_secret():
    return secrets.token_urlsafe(32)


def get_default_automation_config():
    return {
        "on_pr_open_state_id": None,
        "on_pr_merge_state_id": None,
        "on_pr_close_state_id": None,
        "smart_commands_enabled": True,
        "branch_template": "{key}-{slug}",
    }


class GithubProjectConfig(ProjectBaseModel):
    access_token = models.TextField()
    github_login = models.CharField(max_length=255, blank=True)
    github_name = models.CharField(max_length=255, blank=True)
    github_avatar_url = models.URLField(blank=True)
    webhook_secret = models.CharField(max_length=255, default=generate_webhook_secret)
    automation_config = models.JSONField(default=get_default_automation_config)
    last_verified_at = models.DateTimeField(null=True, blank=True)
    last_error = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "GitHub Project Config"
        verbose_name_plural = "GitHub Project Configs"
        db_table = "github_project_configs"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["project"],
                condition=Q(deleted_at__isnull=True),
                name="github_project_config_unique_project_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return f"{self.github_login or 'GitHub'} <{self.project.name}>"


class GithubRepositoryLink(ProjectBaseModel):
    integration = models.ForeignKey(
        "db.GithubProjectConfig",
        on_delete=models.CASCADE,
        related_name="repositories",
    )
    repo_id = models.BigIntegerField()
    owner = models.CharField(max_length=255)
    name = models.CharField(max_length=255)
    full_name = models.CharField(max_length=500)
    html_url = models.URLField(max_length=500)
    default_branch = models.CharField(max_length=255, default="main")
    webhook_id = models.BigIntegerField(null=True, blank=True)
    webhook_active = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    last_synced_at = models.DateTimeField(null=True, blank=True)
    last_error = models.TextField(blank=True)
    metadata = models.JSONField(default=dict)

    class Meta:
        verbose_name = "GitHub Repository Link"
        verbose_name_plural = "GitHub Repository Links"
        db_table = "github_repository_links"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["project", "repo_id"],
                condition=Q(deleted_at__isnull=True),
                name="github_repository_link_unique_project_repo_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return self.full_name


class GithubPullRequest(ProjectBaseModel):
    repository = models.ForeignKey(
        "db.GithubRepositoryLink",
        on_delete=models.CASCADE,
        related_name="pull_requests",
    )
    number = models.IntegerField()
    node_id = models.CharField(max_length=255, blank=True)
    title = models.CharField(max_length=500)
    body = models.TextField(blank=True)
    state = models.CharField(max_length=20)
    is_draft = models.BooleanField(default=False)
    merged = models.BooleanField(default=False)
    html_url = models.URLField(max_length=500)
    author_login = models.CharField(max_length=255, blank=True)
    author_avatar_url = models.URLField(blank=True, max_length=500)
    head_ref = models.CharField(max_length=255, blank=True)
    base_ref = models.CharField(max_length=255, blank=True)
    commits_count = models.IntegerField(default=0)
    additions = models.IntegerField(default=0)
    deletions = models.IntegerField(default=0)
    changed_files = models.IntegerField(default=0)
    review_decision = models.CharField(max_length=30, default="pending")
    reviews = models.JSONField(default=dict)
    checks_status = models.CharField(max_length=20, default="pending")
    checks_summary = models.JSONField(default=dict)
    github_created_at = models.DateTimeField(null=True, blank=True)
    github_updated_at = models.DateTimeField(null=True, blank=True)
    merged_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    last_synced_at = models.DateTimeField(null=True, blank=True)
    issues = models.ManyToManyField(
        "db.Issue",
        related_name="github_pull_requests",
        blank=True,
    )

    class Meta:
        verbose_name = "GitHub Pull Request"
        verbose_name_plural = "GitHub Pull Requests"
        db_table = "github_pull_requests"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["repository", "number"],
                condition=Q(deleted_at__isnull=True),
                name="github_pull_request_unique_repo_number_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return f"{self.repository.full_name}#{self.number}"


class GithubCommit(ProjectBaseModel):
    repository = models.ForeignKey(
        "db.GithubRepositoryLink",
        on_delete=models.CASCADE,
        related_name="commits",
    )
    sha = models.CharField(max_length=40)
    message = models.TextField()
    author_name = models.CharField(max_length=255, blank=True)
    author_email = models.CharField(max_length=255, blank=True)
    author_login = models.CharField(max_length=255, blank=True)
    author_avatar_url = models.URLField(blank=True, max_length=500)
    html_url = models.URLField(blank=True, max_length=500)
    branch = models.CharField(max_length=255, blank=True)
    committed_at = models.DateTimeField(null=True, blank=True)
    issues = models.ManyToManyField(
        "db.Issue",
        related_name="github_commits",
        blank=True,
    )

    class Meta:
        verbose_name = "GitHub Commit"
        verbose_name_plural = "GitHub Commits"
        db_table = "github_commits"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["repository", "sha"],
                condition=Q(deleted_at__isnull=True),
                name="github_commit_unique_repo_sha_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return self.sha


class GithubBranch(ProjectBaseModel):
    repository = models.ForeignKey(
        "db.GithubRepositoryLink",
        on_delete=models.CASCADE,
        related_name="branches",
    )
    name = models.CharField(max_length=255)
    html_url = models.URLField(blank=True, max_length=500)
    head_sha = models.CharField(max_length=64, blank=True)
    is_default = models.BooleanField(default=False)
    issues = models.ManyToManyField(
        "db.Issue",
        related_name="github_branches",
        blank=True,
    )

    class Meta:
        verbose_name = "GitHub Branch"
        verbose_name_plural = "GitHub Branches"
        db_table = "github_branches"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["repository", "name"],
                condition=Q(deleted_at__isnull=True),
                name="github_branch_unique_repo_name_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return f"{self.repository.full_name}:{self.name}"


class GithubCheckRun(ProjectBaseModel):
    repository = models.ForeignKey(
        "db.GithubRepositoryLink",
        on_delete=models.CASCADE,
        related_name="check_runs",
    )
    github_id = models.BigIntegerField()
    source = models.CharField(max_length=20, default="check_run")
    name = models.CharField(max_length=255)
    status = models.CharField(max_length=30, blank=True)
    conclusion = models.CharField(max_length=30, blank=True)
    html_url = models.URLField(blank=True, max_length=500)
    head_sha = models.CharField(max_length=64, blank=True)
    pull_request = models.ForeignKey(
        "db.GithubPullRequest",
        on_delete=models.CASCADE,
        related_name="check_runs",
        null=True,
        blank=True,
    )
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict)

    class Meta:
        verbose_name = "GitHub Check Run"
        verbose_name_plural = "GitHub Check Runs"
        db_table = "github_check_runs"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["repository", "source", "github_id"],
                condition=Q(deleted_at__isnull=True),
                name="github_check_run_unique_repo_source_id_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.status})"


class GithubDeployment(ProjectBaseModel):
    repository = models.ForeignKey(
        "db.GithubRepositoryLink",
        on_delete=models.CASCADE,
        related_name="deployments",
    )
    github_id = models.BigIntegerField()
    environment = models.CharField(max_length=255, blank=True)
    state = models.CharField(max_length=30, blank=True)
    description = models.TextField(blank=True)
    html_url = models.URLField(blank=True, max_length=500)
    sha = models.CharField(max_length=64, blank=True)
    ref = models.CharField(max_length=255, blank=True)
    pull_request = models.ForeignKey(
        "db.GithubPullRequest",
        on_delete=models.CASCADE,
        related_name="deployments",
        null=True,
        blank=True,
    )
    issues = models.ManyToManyField(
        "db.Issue",
        related_name="github_deployments",
        blank=True,
    )
    metadata = models.JSONField(default=dict)

    class Meta:
        verbose_name = "GitHub Deployment"
        verbose_name_plural = "GitHub Deployments"
        db_table = "github_deployments"
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["repository", "github_id"],
                condition=Q(deleted_at__isnull=True),
                name="github_deployment_unique_repo_id_when_deleted_at_null",
            )
        ]

    def __str__(self):
        return f"{self.environment} ({self.state})"
