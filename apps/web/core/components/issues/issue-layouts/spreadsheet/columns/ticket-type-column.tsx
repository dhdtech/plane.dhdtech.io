/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// types
import type { TIssue } from "@plane/types";
// components
import { TicketTypeSelect } from "@/components/ticket-types";
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";

type Props = {
  issue: TIssue;
  onClose: () => void;
  onChange: (issue: TIssue, data: Partial<TIssue>, updates: any) => Promise<void> | void;
  disabled: boolean;
};

export const SpreadsheetTicketTypeColumn = observer(function SpreadsheetTicketTypeColumn(props: Props) {
  const { issue, onChange, disabled } = props;
  const {
    issue: { getIssueById },
  } = useIssueDetail();
  const parentIssue = issue.parent_id ? getIssueById(issue.parent_id) : undefined;

  return (
    <div className="h-11 border-b-[0.5px] border-subtle">
      <TicketTypeSelect
        value={issue.type_id}
        parentTypeId={parentIssue?.type_id}
        hasChildren={(issue.sub_issues_count ?? 0) > 0}
        disabled={disabled}
        buttonClassName="h-11 rounded-none px-page-x text-left group-[.selected-issue-row]:bg-accent-primary/5 group-[.selected-issue-row]:hover:bg-accent-primary/10"
        onChange={(ticketTypeId) =>
          onChange(issue, { type_id: ticketTypeId }, { changed_property: "type", change_details: ticketTypeId })
        }
        hideChevron
        size={14}
      />
    </div>
  );
});
