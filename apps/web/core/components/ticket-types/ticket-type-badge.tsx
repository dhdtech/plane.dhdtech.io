/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import type { TTicketType } from "@plane/types";
import { cn } from "@plane/utils";
// hooks
import { useTicketType } from "@/hooks/store/use-ticket-type";
// local imports
import { TicketTypeIcon } from "./ticket-type-icon";

type Props = {
  ticketTypeId?: string | null;
  ticketType?: TTicketType | null;
  showName?: boolean;
  size?: number;
  className?: string;
  nameClassName?: string;
  placeholder?: string;
};

export const TicketTypeBadge = observer(function TicketTypeBadge(props: Props) {
  const { ticketTypeId, ticketType, showName = true, size = 14, className, nameClassName, placeholder } = props;
  const { getTypeById } = useTicketType();
  const resolvedType = ticketType ?? getTypeById(ticketTypeId);

  if (!resolvedType) {
    if (!showName) return null;
    return <span className={cn("truncate text-11 text-placeholder", className)}>{placeholder ?? ""}</span>;
  }

  return (
    <span className={cn("flex min-w-0 items-center gap-1 truncate text-secondary", className)}>
      <TicketTypeIcon ticketType={resolvedType} size={size} className="flex-shrink-0" />
      {showName && <span className={cn("truncate", nameClassName)}>{resolvedType.name}</span>}
    </span>
  );
});
