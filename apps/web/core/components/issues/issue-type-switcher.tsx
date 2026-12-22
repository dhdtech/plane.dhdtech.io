/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import { useParams } from "next/navigation";
// store hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
// components
import { IssueIdentifier } from "@/components/issues/issue-detail/issue-identifier";
import { TicketTypeSelect } from "@/components/ticket-types";

export type TIssueTypeSwitcherProps = {
  issueId: string;
  disabled: boolean;
  onChange?: (ticketTypeId: string) => Promise<void> | void;
};

export const IssueTypeSwitcher = observer(function IssueTypeSwitcher(props: TIssueTypeSwitcherProps) {
  const { issueId, disabled, onChange } = props;
  const { workspaceSlug } = useParams();
  // store hooks
  const {
    issue: { getIssueById },
    updateIssue,
  } = useIssueDetail();
  // derived values
  const issue = getIssueById(issueId);
  const parentIssue = issue?.parent_id ? getIssueById(issue.parent_id) : undefined;

  if (!issue || !issue.project_id) return <></>;

  const handleChange =
    onChange ??
    ((ticketTypeId: string) =>
      updateIssue(workspaceSlug?.toString() ?? "", issue.project_id ?? "", issueId, {
        type_id: ticketTypeId,
      }));

  return (
    <div className="flex items-center gap-2">
      <TicketTypeSelect
        value={issue.type_id}
        parentTypeId={parentIssue?.type_id}
        hasChildren={(issue.sub_issues_count ?? 0) > 0}
        disabled={disabled}
        onChange={handleChange}
        size={14}
        buttonClassName="h-6 border border-strong px-2"
      />
      <IssueIdentifier
        issueId={issueId}
        projectId={issue.project_id}
        size="md"
        displayProperties={{ key: true, issue_type: false }}
        enableClickToCopyIdentifier
      />
    </div>
  );
});
