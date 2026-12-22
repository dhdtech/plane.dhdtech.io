/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { MouseEvent } from "react";
import { observer } from "mobx-react";
// i18n
import { useTranslation } from "@plane/i18n";
// icons
import { BlockedIcon, BlockerIcon, RelatedIcon } from "@plane/propel/icons";
import { Tooltip } from "@plane/propel/tooltip";
import type { TIssue } from "@plane/types";
import { cn } from "@plane/utils";
// hooks
import { usePlatformOS } from "@/hooks/use-platform-os";

type Props = {
  issue: Pick<TIssue, "relation_count" | "blocking_count" | "blocked_by_count">;
  className?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
};

export const RelationIndicator = observer(function RelationIndicator(props: Props) {
  const { issue, className, onClick } = props;
  const { t } = useTranslation();
  const { isMobile } = usePlatformOS();

  const relationCount = issue.relation_count ?? 0;
  const blockingCount = issue.blocking_count ?? 0;
  const blockedByCount = issue.blocked_by_count ?? 0;

  if (relationCount <= 0 && blockingCount <= 0 && blockedByCount <= 0) return null;

  const totalCount = relationCount > 0 ? relationCount : blockingCount + blockedByCount;
  const state = blockedByCount > 0 ? "blocked_by" : blockingCount > 0 ? "blocking" : "related";
  const label = t("issue.relation.indicator_tooltip", {
    total: totalCount,
    blocking: blockingCount,
    blocked_by: blockedByCount,
  });

  const icon =
    state === "blocked_by" ? (
      <BlockedIcon height="12" width="12" className="h-3 w-3 flex-shrink-0" />
    ) : state === "blocking" ? (
      <BlockerIcon height="12" width="12" className="h-3 w-3 flex-shrink-0" />
    ) : (
      <RelatedIcon height="12" width="12" className="h-3 w-3 flex-shrink-0" />
    );

  return (
    <Tooltip tooltipHeading={t("common.relations")} tooltipContent={label} isMobile={isMobile} renderByDefault={false}>
      <button
        type="button"
        aria-label={label}
        title={label}
        className={cn(
          "flex h-5 flex-shrink-0 items-center justify-center gap-1 rounded-sm border-[0.5px] border-strong px-1.5 py-1",
          {
            "text-danger-primary": state === "blocked_by",
            "text-warning-primary": state === "blocking",
            "text-accent-primary": state === "related",
          },
          className
        )}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onClick?.(event);
        }}
      >
        {icon}
        <span className="text-caption-sm-regular">{totalCount}</span>
      </button>
    </Tooltip>
  );
});
