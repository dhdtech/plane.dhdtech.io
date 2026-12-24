# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import logging
import re
from datetime import date, datetime

from bs4 import BeautifulSoup

# Third party imports
from celery import shared_task
from django.core.mail import EmailMultiAlternatives, get_connection
from django.template.loader import render_to_string

# Django imports
from django.utils import timezone

# Module imports
from plane.db.models import EmailNotificationLog, Issue, IssueAssignee, User
from plane.license.utils.instance_value import get_email_configuration
from plane.settings.redis import redis_instance
from plane.utils.email import generate_plain_text_from_html, get_product_url
from plane.utils.exception_logger import log_exception


GARBAGE_VALUES = {"", "None", "null", "[]", "{}"}

FIELD_LABELS = {
    "name": "Title",
    "state": "State",
    "priority": "Priority",
    "assignees": "Assignee(s)",
    "labels": "Labels",
    "target_date": "Due date",
    "start_date": "Start date",
    "link": "Link",
    "blocking": "Blocked by",
    "duplicate": "Duplicate of",
    "cycle": "Cycle",
    "module": "Module",
    "type": "Type",
    "parent": "Parent",
    "description": "Description",
    "attachment": "Attachment",
}


def _clean_values(values):
    if values is None:
        return []
    if isinstance(values, str):
        values = [values]
    cleaned = []
    for value in values:
        if value is None:
            continue
        text = str(value).strip()
        if not text or text in GARBAGE_VALUES:
            continue
        if text not in cleaned:
            cleaned.append(text)
    return cleaned


def _field_label(field):
    field = str(field or "")
    if field in FIELD_LABELS:
        return FIELD_LABELS[field]
    if field == "estimate_point" or field.startswith("estimate_"):
        return "Estimate"
    return field.replace("_", " ").title()


def _user_display_name(user):
    return f"{user.first_name or ''} {user.last_name or ''}".strip() or user.display_name or user.email


def _assignee_display_name(user):
    if user is None:
        return ""
    return user.display_name or f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email


def _actor_initials(name):
    parts = [part for part in re.split(r"\s+", (name or "").strip()) if part]
    if not parts:
        return ""
    return "".join(part[0] for part in parts[:2]).upper()


def _format_activity_time(value):
    if not value:
        return ""
    raw = str(value).rstrip("Z")
    try:
        return datetime.fromisoformat(raw).strftime("%H:%M")
    except ValueError:
        try:
            return datetime.strptime(raw, "%Y-%m-%d %H:%M:%S").strftime("%H:%M")
        except ValueError:
            return ""


def _format_due_date(value):
    if not value:
        return None
    if isinstance(value, str):
        try:
            value = date.fromisoformat(value)
        except ValueError:
            return value
    return value.strftime("%d %b %Y")


def _comment_body(values):
    return "\n".join(_clean_values(values))


def _join_names(names):
    unique = []
    for name in names:
        if name and name not in unique:
            unique.append(name)
    if not unique:
        return ""
    if len(unique) == 1:
        return unique[0]
    if len(unique) == 2:
        return f"{unique[0]} and {unique[1]}"
    return f"{', '.join(unique[:-1])} and {unique[-1]}"


def _pluralize(count, singular, plural):
    return singular if count == 1 else plural


def _build_summary(updates, comments):
    change_count = sum(len(update["changes"]) for update in updates)
    comment_count = len(comments)
    change_names = _join_names([update["actor_name"] for update in updates])
    comment_names = _join_names([comment["actor_name"] for comment in comments])
    changes_text = f"{change_count} {_pluralize(change_count, 'change', 'changes')}"
    comments_text = f"{comment_count} {_pluralize(comment_count, 'comment', 'comments')}"
    if change_count and comment_count:
        if change_names == comment_names:
            return f"{change_names} made {changes_text} and added {comments_text} on this ticket."
        return f"{change_names} made {changes_text} and {comment_names} added {comments_text} on this ticket."
    if change_count:
        return f"{change_names} made {changes_text} on this ticket."
    if comment_count:
        return f"{comment_names} added {comments_text} on this ticket."
    return "Updates were made to this ticket."


def _issue_url(issue, base_api):
    base_api = (base_api or "").rstrip("/")
    if base_api:
        return f"{base_api}/{issue.project.identifier}-{issue.sequence_id}"
    return f"{get_product_url()}/{issue.project.identifier}-{issue.sequence_id}"


def build_issue_update_context(issue, receiver, updates, comments, base_api):
    base_api = (base_api or "").rstrip("/")
    origin = base_api or get_product_url()
    project = issue.project
    workspace = project.workspace
    state = issue.state
    assignees = [
        _assignee_display_name(issue_assignee.assignee)
        for issue_assignee in IssueAssignee.objects.filter(
            issue=issue, deleted_at__isnull=True
        ).select_related("assignee").order_by("created_at")
        if issue_assignee.assignee_id
    ]
    return {
        "workspace": workspace.name,
        "project": project.name,
        "project_identifier": project.identifier,
        "issue_url": _issue_url(issue, base_api),
        "issue": {
            "issue_identifier": f"{project.identifier}-{issue.sequence_id}",
            "name": issue.name,
            "state_name": state.name if state else "No state",
            "state_group": state.group if state else "backlog",
            "priority": issue.priority or "none",
            "assignees": assignees,
            "due_date": _format_due_date(issue.target_date),
        },
        "summary": _build_summary(updates, comments),
        "updates": updates,
        "comments": comments,
        "receiver": {"email": receiver.email},
        "user_preference": f"{origin}/{workspace.slug}/settings/account/notifications/",
    }


def remove_unwanted_characters(input_text):
    # Remove only control characters and potentially problematic characters for email subjects
    processed_text = re.sub(r"[\x00-\x1F\x7F-\x9F]", "", input_text)
    return processed_text


# acquire and delete redis lock
def acquire_lock(lock_id, expire_time=300):
    redis_client = redis_instance()
    """Attempt to acquire a lock with a specified expiration time."""
    return redis_client.set(lock_id, "true", nx=True, ex=expire_time)


def release_lock(lock_id):
    """Release a lock."""
    redis_client = redis_instance()
    redis_client.delete(lock_id)


@shared_task
def stack_email_notification():
    # get all email notifications
    email_notifications = EmailNotificationLog.objects.filter(processed_at__isnull=True).order_by("receiver").values()

    # Create the below format for each of the issues
    # {"issue_id" : { "actor_id1": [ { data }, { data } ], "actor_id2": [ { data }, { data } ] }}

    # Convert to unique receivers list
    receivers = list(set([str(notification.get("receiver_id")) for notification in email_notifications]))
    processed_notifications = []
    # Loop through all the issues to create the emails
    for receiver_id in receivers:
        # Notification triggered for the receiver
        receiver_notifications = [
            notification for notification in email_notifications if str(notification.get("receiver_id")) == receiver_id
        ]
        # create payload for all issues
        payload = {}
        email_notification_ids = []
        for receiver_notification in receiver_notifications:
            payload.setdefault(receiver_notification.get("entity_identifier"), {}).setdefault(
                str(receiver_notification.get("triggered_by_id")), []
            ).append(receiver_notification.get("data"))
            # append processed notifications
            processed_notifications.append(receiver_notification.get("id"))
            email_notification_ids.append(receiver_notification.get("id"))

        # Create emails for all the issues
        for issue_id, notification_data in payload.items():
            send_email_notification.delay(
                issue_id=issue_id,
                notification_data=notification_data,
                receiver_id=receiver_id,
                email_notification_ids=email_notification_ids,
            )

    # Update the email notification log
    EmailNotificationLog.objects.filter(pk__in=processed_notifications).update(processed_at=timezone.now())


def create_payload(notification_data):
    # return format {"actor_id":  { "key": { "old_value": [], "new_value": [] } }}
    data = {}
    for actor_id, changes in notification_data.items():
        for change in changes:
            issue_activity = change.get("issue_activity")
            if issue_activity:  # Ensure issue_activity is not None
                field = issue_activity.get("field")
                old_value = str(issue_activity.get("old_value"))
                new_value = str(issue_activity.get("new_value"))

                # Append old_value if it's not empty and not already in the list
                if old_value:
                    (
                        data.setdefault(actor_id, {})
                        .setdefault(field, {})
                        .setdefault("old_value", [])
                        .append(old_value)
                        if old_value not in data.setdefault(actor_id, {}).setdefault(field, {}).get("old_value", [])
                        else None
                    )

                # Append new_value if it's not empty and not already in the list
                if new_value:
                    (
                        data.setdefault(actor_id, {})
                        .setdefault(field, {})
                        .setdefault("new_value", [])
                        .append(new_value)
                        if new_value not in data.setdefault(actor_id, {}).setdefault(field, {}).get("new_value", [])
                        else None
                    )

                activity_time_value = issue_activity.get("activity_time")
                if activity_time_value and not data.get(actor_id, {}).get("activity_time", False):
                    try:
                        data[actor_id]["activity_time"] = str(
                            datetime.fromisoformat(str(activity_time_value).rstrip("Z")).strftime(
                                "%Y-%m-%d %H:%M:%S"
                            )
                        )
                    except (TypeError, ValueError):
                        data[actor_id]["activity_time"] = str(activity_time_value)

    return data


def process_mention(mention_component):
    soup = BeautifulSoup(mention_component, "html.parser")
    mentions = soup.find_all("mention-component")
    for mention in mentions:
        user_id = mention["entity_identifier"]
        user = User.objects.get(pk=user_id)
        user_name = user.display_name
        highlighted_name = f"@{user_name}"
        mention.replace_with(highlighted_name)
    return str(soup)


def process_html_content(content):
    if content is None:
        return []
    if isinstance(content, str):
        content = [content]
    processed_content_list = []
    for html_content in content:
        processed_content = process_mention(html_content)
        processed_content_list.append(processed_content)
    return processed_content_list


@shared_task
def send_email_notification(issue_id, notification_data, receiver_id, email_notification_ids):
    # Convert UUIDs to a sorted, concatenated string
    sorted_ids = sorted(email_notification_ids)
    ids_str = "_".join(str(id) for id in sorted_ids)
    lock_id = f"send_email_notif_{issue_id}_{receiver_id}_{ids_str}"

    # acquire the lock for sending emails
    try:
        if acquire_lock(lock_id=lock_id):
            # get the redis instance
            ri = redis_instance()
            raw_base_api = ri.get(str(issue_id))
            if isinstance(raw_base_api, bytes):
                raw_base_api = raw_base_api.decode()
            base_api = (raw_base_api or "").rstrip("/")

            data = create_payload(notification_data=notification_data)

            # Get email configurations
            (
                EMAIL_HOST,
                EMAIL_HOST_USER,
                EMAIL_HOST_PASSWORD,
                EMAIL_PORT,
                EMAIL_USE_TLS,
                EMAIL_USE_SSL,
                EMAIL_FROM,
            ) = get_email_configuration()

            receiver = User.objects.get(pk=receiver_id)
            issue = Issue.objects.select_related("state", "project", "project__workspace").get(pk=issue_id)
            updates = []
            comments = []
            for actor_id, changes in data.items():
                actor = User.objects.get(pk=actor_id)
                actor_name = _user_display_name(actor)
                actor_initials = _actor_initials(actor_name)
                activity_time = _format_activity_time(changes.pop("activity_time", None))
                comment = changes.pop("comment", None)
                mention = changes.pop("mention", None)
                if comment:
                    body = _comment_body(comment.get("new_value"))
                    if body:
                        comments.append(
                            {
                                "actor_name": actor_name,
                                "actor_initials": actor_initials,
                                "activity_time": activity_time,
                                "body": body,
                            }
                        )
                if mention:
                    body = _comment_body(process_html_content(mention.get("new_value")))
                    if body:
                        comments.append(
                            {
                                "actor_name": actor_name,
                                "actor_initials": actor_initials,
                                "activity_time": activity_time,
                                "body": body,
                            }
                        )

                normalized_changes = []
                for field, values in changes.items():
                    if not isinstance(values, dict):
                        continue
                    old_value = ", ".join(_clean_values(values.get("old_value")))
                    new_value = ", ".join(_clean_values(values.get("new_value")))
                    if not old_value and not new_value:
                        continue
                    if new_value and not old_value:
                        kind = "added"
                    elif old_value and not new_value:
                        kind = "removed"
                    else:
                        kind = "change"
                    normalized_changes.append(
                        {
                            "field_label": _field_label(field),
                            "old_value": old_value,
                            "new_value": new_value,
                            "kind": kind,
                        }
                    )
                if normalized_changes:
                    updates.append(
                        {
                            "actor_name": actor_name,
                            "actor_initials": actor_initials,
                            "activity_time": activity_time,
                            "changes": normalized_changes,
                        }
                    )

            # Send the mail
            subject = f"{issue.project.identifier}-{issue.sequence_id} {remove_unwanted_characters(issue.name)}"
            context = build_issue_update_context(
                issue=issue,
                receiver=receiver,
                updates=updates,
                comments=comments,
                base_api=base_api,
            )
            html_content = render_to_string("emails/notifications/issue-updates.html", context)
            text_content = generate_plain_text_from_html(html_content)

            try:
                connection = get_connection(
                    host=EMAIL_HOST,
                    port=int(EMAIL_PORT),
                    username=EMAIL_HOST_USER,
                    password=EMAIL_HOST_PASSWORD,
                    use_tls=EMAIL_USE_TLS == "1",
                    use_ssl=EMAIL_USE_SSL == "1",
                )

                msg = EmailMultiAlternatives(
                    subject=subject,
                    body=text_content,
                    from_email=EMAIL_FROM,
                    to=[receiver.email],
                    connection=connection,
                )
                msg.attach_alternative(html_content, "text/html")
                msg.send()
                logging.getLogger("plane.worker").info("Email Sent Successfully")

                # Update the logs
                EmailNotificationLog.objects.filter(pk__in=email_notification_ids).update(sent_at=timezone.now())

                # release the lock
                release_lock(lock_id=lock_id)
                return
            except Exception as e:
                log_exception(e)
                # release the lock
                release_lock(lock_id=lock_id)
                return
        else:
            logging.getLogger("plane.worker").info("Duplicate email received skipping")
            return
    except (Issue.DoesNotExist, User.DoesNotExist):
        release_lock(lock_id=lock_id)
        return
    except Exception as e:
        log_exception(e)
        release_lock(lock_id=lock_id)
        return
