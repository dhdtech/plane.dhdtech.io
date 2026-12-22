/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import { CircleDot } from "lucide-react";
// plane imports
import { Logo } from "@plane/propel/emoji-icon-picker";
import type { TTicketType } from "@plane/types";
// helpers
import { ensureTicketTypeLogoProps } from "@/helpers/ticket-type.helper";
// hooks
import { useTicketType } from "@/hooks/store/use-ticket-type";

type Props = {
  ticketTypeId?: string | null;
  ticketType?: TTicketType | null;
  size?: number;
  className?: string;
};

export const TicketTypeIcon = observer(function TicketTypeIcon(props: Props) {
  const { ticketTypeId, ticketType, size = 14, className } = props;
  const { getTypeById } = useTicketType();
  const resolvedType = ticketType ?? getTypeById(ticketTypeId);

  if (!resolvedType?.logo_props) {
    return <CircleDot width={size} height={size} className={className} aria-hidden="true" />;
  }

  return (
    <span className={className} aria-hidden="true">
      <Logo logo={ensureTicketTypeLogoProps(resolvedType.logo_props)} size={size} type="lucide" />
    </span>
  );
});
