# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Python imports
import hashlib
import hmac
import re
from datetime import datetime, timezone as dt_timezone
from uuid import UUID

# Third party imports
import requests

# Django imports
from django.db import transaction

# Module imports
from plane.db.models import Issue, State, StateGroup
from plane.license.utils.encryption import decrypt_data
from plane.utils.email import get_product_url
from plane.utils.exception_logger import log_exception
from plane.utils.issue_state_sync import sync_children_state
from plane.utils.issue_status_history import record_status_transition

GITHUB_API_BASE = "https://api.github.com"
GITHUB_API_VERSION = "2022-11-28"
GITHUB_ACCEPT = "application/vnd.github+json"
GITHUB_REQUEST_TIMEOUT = 15

OWNER_NAME_RE = re.compile(r"^[A-Za-z0-9_.-]+$")
GITHUB_PR_URL_RE = re.compile(
    r"^https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)/pull/(\d+)(?:/.*)?$",
    re.IGNORECASE,
)
ISSUE_KEY_RE = re.compile(r"(?<![A-Za-z0-9_])([A-Za-z][A-Za-z0-9_]*)-(\d+)(?![A-Za-z0-9_])")
SMART_COMMAND_RE = re.compile(r"#(start|close|done|resolve)\b", re.IGNORECASE)
BRANCH_TEMPLATE_TOKEN_RE = re.compile(r"\{([^{}]*)\}")

WEBHOOK_EVENTS = [
    "push",
    "pull_request",
    "pull_request_review",
    "check_run",
    "check_suite",
    "workflow_run",
    "deployment_status",
    "deployment",
    "create",
]

ALLOWED_BRANCH_TEMPLATE_TOKENS = {"key", "slug", "title"}
FAILURE_CHECK_CONCLUSIONS = {"failure", "timed_out", "cancelled", "action_required", "startup_failure"}
SUCCESS_CHECK_CONCLUSIONS = {"success", "neutral", "skipped"}
AUTOMATION_CONFIG_KEYS = (
    "on_pr_open_state_id",
    "on_pr_merge_state_id",
    "on_pr_close_state_id",
    "smart_commands_enabled",
    "branch_template",
)


class GithubAPIError(Exception):
    """Raised for GitHub API and network failures. Never carries the token."""

    def __init__(self, message, status_code=None, rate_limited=False, payload=None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.rate_limited = rate_limited
        self.payload = payload


def _format_github_validation_errors(payload):
    if not isinstance(payload, dict):
        return ""
    parts = []
    if payload.get("message"):
        parts.append(str(payload["message"]))
    for error in payload.get("errors") or []:
        if isinstance(error, dict):
            message = error.get("message") or error.get("code") or error.get("field")
            if message:
                parts.append(str(message))
        elif isinstance(error, str):
            parts.append(error)
    return ": ".join(dict.fromkeys(parts))[:500]


def github_request(method, path, token=None, json=None, params=None, timeout=GITHUB_REQUEST_TIMEOUT):
    if not path.startswith("/"):
        path = f"/{path}"
    url = f"{GITHUB_API_BASE}{path}"
    headers = {
        "Accept": GITHUB_ACCEPT,
        "X-GitHub-Api-Version": GITHUB_API_VERSION,
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        response = requests.request(
            method.upper(),
            url,
            headers=headers,
            json=json,
            params=params,
            timeout=timeout,
        )
    except requests.RequestException as exc:
        raise GithubAPIError("Unable to reach GitHub. Please try again later.", status_code=None) from exc

    if response.status_code == 204:
        return {}

    try:
        payload = response.json()
    except ValueError:
        payload = None

    if response.status_code >= 400:
        message = payload.get("message") if isinstance(payload, dict) else None
        headers_obj = getattr(response, "headers", None) or {}
        remaining = headers_obj.get("X-RateLimit-Remaining") if hasattr(headers_obj, "get") else None
        rate_limited = response.status_code == 403 and (
            remaining == "0" or (isinstance(message, str) and "rate limit" in message.lower())
        )
        if response.status_code == 401:
            raise GithubAPIError("GitHub token is invalid or expired.", status_code=401, payload=payload)
        if rate_limited:
            raise GithubAPIError(
                "GitHub API rate limit exceeded. Please try again later.",
                status_code=403,
                rate_limited=True,
                payload=payload,
            )
        if response.status_code == 403:
            raise GithubAPIError(
                "GitHub denied access. Check that the token has the required permissions.",
                status_code=403,
                payload=payload,
            )
        if response.status_code == 404:
            raise GithubAPIError(message or "GitHub resource not found.", status_code=404, payload=payload)
        if response.status_code == 422:
            detail = _format_github_validation_errors(payload) or "GitHub rejected the request."
            raise GithubAPIError(detail, status_code=422, payload=payload)
        if response.status_code == 409:
            raise GithubAPIError(message or "GitHub reported a conflict.", status_code=409, payload=payload)
        if response.status_code >= 500:
            raise GithubAPIError(
                "GitHub is currently unavailable. Please try again later.",
                status_code=response.status_code,
                payload=payload,
            )
        raise GithubAPIError(
            message or f"GitHub request failed with status {response.status_code}.",
            status_code=response.status_code,
            payload=payload,
        )
    return payload if payload is not None else {}


def github_api_error_status(exc):
    if not isinstance(exc, GithubAPIError):
        return 502
    if exc.status_code == 401:
        return 400
    if exc.status_code == 403 and not exc.rate_limited:
        return 400
    if exc.status_code in (400, 409, 422):
        return 400
    if exc.status_code == 404:
        return 404
    return 502


def validate_owner_name(owner, name):
    if (
        not isinstance(owner, str)
        or not isinstance(name, str)
        or not owner
        or not name
        or owner in (".", "..")
        or name in (".", "..")
        or not OWNER_NAME_RE.match(owner)
        or not OWNER_NAME_RE.match(name)
    ):
        raise ValueError("Invalid GitHub repository owner or name.")


def get_config_token(config):
    if config is None or not config.access_token:
        return ""
    return decrypt_data(config.access_token) or ""


def mask_token(token):
    if not token:
        return None
    if len(token) <= 8:
        return "••••"
    return f"{token[:4]}••••{token[-4:]}"


def get_automation_config(config):
    automation = config.automation_config if config is not None and isinstance(config.automation_config, dict) else {}
    merged = {
        "on_pr_open_state_id": None,
        "on_pr_merge_state_id": None,
        "on_pr_close_state_id": None,
        "smart_commands_enabled": True,
        "branch_template": "{key}-{slug}",
    }
    for key in AUTOMATION_CONFIG_KEYS:
        if key in automation:
            merged[key] = automation[key]
    return merged


def get_webhook_endpoint_for_id(config_id):
    return f"{get_product_url()}/api/integrations/github/webhook/{config_id}/"


def get_webhook_endpoint(config):
    return get_webhook_endpoint_for_id(config.id)


def verify_webhook_signature(secret, body, signature):
    if not secret or not signature or body is None:
        return False
    expected = "sha256=" + hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def validate_branch_template(template):
    if not isinstance(template, str) or not template.strip():
        return "branch_template is required."
    if len(template) > 100:
        return "branch_template must be at most 100 characters."
    tokens = BRANCH_TEMPLATE_TOKEN_RE.findall(template)
    if "key" not in tokens:
        return "branch_template must include {key}."
    if any(token not in ALLOWED_BRANCH_TEMPLATE_TOKENS for token in tokens):
        return "branch_template contains an unsupported token."
    remainder = BRANCH_TEMPLATE_TOKEN_RE.sub("", template)
    if "{" in remainder or "}" in remainder:
        return "branch_template contains an invalid token."
    return None


def slugify_branch_part(value, max_length=48):
    slug = re.sub(r"[^a-z0-9]+", "-", (value or "").lower()).strip("-")
    slug = re.sub(r"-+", "-", slug)
    slug = slug[:max_length].strip("-")
    return slug or "issue"


def get_issue_identifier(issue):
    identifier = (issue.project.identifier or "").strip().upper()
    return f"{identifier}-{issue.sequence_id}"


def build_branch_name(template, issue):
    key = get_issue_identifier(issue)
    slug = slugify_branch_part(issue.name)
    return (
        (template or "{key}-{slug}")
        .replace("{key}", key)
        .replace("{slug}", slug)
        .replace("{title}", slug)
    )


def is_valid_branch_name(name):
    if not isinstance(name, str) or not name or len(name) > 255:
        return False
    if name.startswith(("/", "refs/")) or name.endswith(("/", ".", ".lock")):
        return False
    if " " in name or "\t" in name or "\n" in name or "\r" in name:
        return False
    if any(char in name for char in "~^:?*[\\"):
        return False
    if ".." in name or "//" in name or "@{" in name:
        return False
    if any(ord(char) < 32 or ord(char) == 127 for char in name):
        return False
    for part in name.split("/"):
        if not part or part == "." or part == ".." or part.startswith(".") or part.endswith(".lock"):
            return False
    return True


def parse_github_datetime(value):
    if not value:
        return None
    if isinstance(value, datetime):
        parsed = value
    else:
        try:
            parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except (ValueError, TypeError):
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=dt_timezone.utc)
    return parsed


def extract_issue_keys(text):
    if not text or not isinstance(text, str):
        return []
    keys = []
    seen = set()
    for match in ISSUE_KEY_RE.finditer(text):
        key = f"{match.group(1).upper()}-{match.group(2)}"
        if key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def link_text_to_issues(project, text):
    if project is None or not text or not isinstance(text, str):
        return []
    identifier = (project.identifier or "").strip().lower()
    if not identifier:
        return []
    sequence_ids = []
    for match in ISSUE_KEY_RE.finditer(text):
        if match.group(1).lower() != identifier:
            continue
        try:
            sequence_ids.append(int(match.group(2)))
        except (ValueError, TypeError):
            continue
    if not sequence_ids:
        return []
    sequence_ids = list(dict.fromkeys(sequence_ids))
    issues_by_sequence = {
        issue.sequence_id: issue
        for issue in Issue.objects.filter(project=project, sequence_id__in=sequence_ids)
    }
    return [issues_by_sequence[sequence_id] for sequence_id in sequence_ids if sequence_id in issues_by_sequence]


def parse_smart_commands(text, project):
    """Return ordered (sequence_id, command) pairs; command is 'start' or 'close'."""
    if not text or not isinstance(text, str) or project is None:
        return []
    identifier = (project.identifier or "").strip().lower()
    if not identifier:
        return []
    commands = []
    seen = set()
    for line in text.splitlines() or [text]:
        matches = list(ISSUE_KEY_RE.finditer(line))
        for index, match in enumerate(matches):
            if match.group(1).lower() != identifier:
                continue
            segment_end = matches[index + 1].start() if index + 1 < len(matches) else len(line)
            segment = line[match.end() : segment_end]
            for command_match in SMART_COMMAND_RE.finditer(segment):
                raw_command = command_match.group(1).lower()
                command = "start" if raw_command == "start" else "close"
                try:
                    sequence_id = int(match.group(2))
                except (ValueError, TypeError):
                    continue
                key = (sequence_id, command)
                if key in seen:
                    continue
                seen.add(key)
                commands.append((sequence_id, command))
    return commands


def get_state_by_id(project, state_id):
    if not state_id:
        return None
    try:
        UUID(str(state_id))
    except (ValueError, TypeError, AttributeError):
        return None
    return State.objects.filter(id=state_id, project=project).first()


def get_first_state_for_group(project, group):
    return State.objects.filter(project=project, group=group).order_by("sequence").first()


def resolve_configured_state(config, project, config_key, fallback_group=None):
    automation = get_automation_config(config)
    state = get_state_by_id(project, automation.get(config_key))
    if state is not None:
        return state
    if fallback_group:
        return get_first_state_for_group(project, fallback_group)
    return None


def resolve_smart_command_state(config, project, command):
    if command == "start":
        return resolve_configured_state(
            config, project, "on_pr_open_state_id", fallback_group=StateGroup.STARTED.value
        )
    if command == "close":
        return resolve_configured_state(
            config, project, "on_pr_merge_state_id", fallback_group=StateGroup.COMPLETED.value
        )
    return None


def transition_issue_state(issue, target_state, actor=None, source="individual"):
    if issue is None or target_state is None:
        return False
    if str(issue.state_id) == str(target_state.id):
        return False
    previous_state_id = issue.state_id
    issue.state = target_state
    try:
        with transaction.atomic():
            issue.save(update_fields=["state", "updated_at"])
            record_status_transition(
                issue=issue,
                from_state_id=previous_state_id,
                to_state_id=target_state.id,
                actor=actor,
                source=source,
            )
            sync_children_state(issue, previous_state_id, user=actor)
    except Exception as exc:
        log_exception(exc)
        return False
    return True


def apply_smart_commands(project, config, text):
    if project is None or config is None:
        return 0
    automation = get_automation_config(config)
    if not automation.get("smart_commands_enabled", True):
        return 0
    commands = parse_smart_commands(text, project)
    if not commands:
        return 0
    sequence_ids = list({sequence_id for sequence_id, _ in commands})
    issues_by_sequence = {
        issue.sequence_id: issue
        for issue in Issue.objects.filter(project=project, sequence_id__in=sequence_ids)
    }
    applied = 0
    for sequence_id, command in commands:
        issue = issues_by_sequence.get(sequence_id)
        if issue is None:
            continue
        state = resolve_smart_command_state(config, project, command)
        if state is not None and transition_issue_state(issue, state):
            applied += 1
    return applied


def _check_attr(run, attr):
    if isinstance(run, dict):
        return run.get(attr)
    return getattr(run, attr, None)


def aggregate_check_runs(check_runs):
    runs = list(check_runs or [])
    summary = {
        "total": len(runs),
        "success": 0,
        "failure": 0,
        "pending": 0,
        "neutral": 0,
        "error": 0,
    }
    if not runs:
        return "pending", summary
    any_pending = False
    for run in runs:
        status = str(_check_attr(run, "status") or "").strip().lower()
        conclusion = str(_check_attr(run, "conclusion") or "").strip().lower()
        if conclusion in FAILURE_CHECK_CONCLUSIONS:
            summary["failure"] += 1
        elif status == "error" or conclusion == "error":
            summary["error"] += 1
        elif status != "completed":
            summary["pending"] += 1
            any_pending = True
        elif conclusion in SUCCESS_CHECK_CONCLUSIONS:
            summary["success"] += 1
        else:
            summary["neutral"] += 1
    if summary["failure"] > 0:
        return "failure", summary
    if summary["error"] > 0:
        return "error", summary
    if any_pending or summary["pending"] > 0:
        return "pending", summary
    if summary["neutral"] > 0:
        return "neutral", summary
    return "success", summary


def aggregate_pr_checks_status(statuses):
    values = [str(value).strip().lower() for value in statuses if value]
    if not values:
        return "pending"
    if "failure" in values:
        return "failure"
    if "error" in values:
        return "error"
    if "pending" in values:
        return "pending"
    if "neutral" in values:
        return "neutral"
    return "success"


def normalize_review_state(value):
    if isinstance(value, dict):
        value = value.get("state")
    return str(value or "").strip().lower()


def compute_review_decision(reviews, requested_reviewers=None):
    states = []
    if isinstance(reviews, dict):
        states = [normalize_review_state(value) for value in reviews.values()]
    elif isinstance(reviews, (list, tuple)):
        states = [normalize_review_state(value) for value in reviews]
    if any(state == "changes_requested" for state in states):
        return "changes_requested"
    if any(state == "approved" for state in states):
        return "approved"
    if requested_reviewers:
        return "review_required"
    if any(state == "review_required" for state in states):
        return "review_required"
    return "pending"


def build_reviews_map(reviews):
    result = {}
    ordered = sorted(
        [review for review in (reviews or []) if isinstance(review, dict)],
        key=lambda review: review.get("submitted_at") or "",
    )
    for review in ordered:
        user = review.get("user") or {}
        login = user.get("login") or review.get("login") or ""
        if not login:
            continue
        state = str(review.get("state") or "").strip().lower()
        if state == "dismissed":
            result.pop(login, None)
            continue
        result[login] = {
            "state": state,
            "submitted_at": review.get("submitted_at"),
            "html_url": review.get("html_url") or "",
            "body": (review.get("body") or "")[:500],
        }
    return result


def merge_review_into_map(reviews, review):
    result = dict(reviews or {})
    if not isinstance(review, dict):
        return result
    user = review.get("user") or {}
    login = user.get("login") or review.get("login") or ""
    if not login:
        return result
    state = str(review.get("state") or "").strip().lower()
    if state == "dismissed":
        result.pop(login, None)
        return result
    result[login] = {
        "state": state,
        "submitted_at": review.get("submitted_at"),
        "html_url": review.get("html_url") or "",
        "body": (review.get("body") or "")[:500],
    }
    return result
