# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import migrations

from plane.utils.issue_types import backfill_all_issue_types


def backfill_issue_types(apps, schema_editor):
    Workspace = apps.get_model("db", "Workspace")
    IssueType = apps.get_model("db", "IssueType")
    Issue = apps.get_model("db", "Issue")
    Label = apps.get_model("db", "Label")
    IssueLabel = apps.get_model("db", "IssueLabel")
    backfill_all_issue_types(Workspace, IssueType, Issue, Label, IssueLabel)


class Migration(migrations.Migration):
    dependencies = [
        ("db", "0123_issuetype_allowed_child_types_and_more"),
    ]

    operations = [
        # The backfill is additive; reverse leaves the created types and assigned
        # issue types in place rather than destroying product data.
        migrations.RunPython(backfill_issue_types, migrations.RunPython.noop),
    ]
