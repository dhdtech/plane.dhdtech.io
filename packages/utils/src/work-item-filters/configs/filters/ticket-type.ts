/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// plane imports
import type { TFilterProperty, TSupportedOperators, TTicketType } from "@plane/types";
import { COLLECTION_OPERATOR, EQUALITY_OPERATOR } from "@plane/types";
// local imports
import type { IFilterIconConfig, TCreateFilterConfig, TCreateFilterConfigParams } from "../../../rich-filters";
import { createFilterConfig, createOperatorConfigEntry, getMultiSelectConfig } from "../../../rich-filters";

export type TCreateTicketTypeFilterParams = TCreateFilterConfigParams &
  IFilterIconConfig<TTicketType> & {
    ticketTypes: TTicketType[];
  };

export const getTicketTypeMultiSelectConfig = (
  params: TCreateTicketTypeFilterParams,
  singleValueOperator: TSupportedOperators
) =>
  getMultiSelectConfig<TTicketType, string, TTicketType>(
    {
      items: params.ticketTypes,
      getId: (ticketType) => ticketType.id,
      getLabel: (ticketType) => ticketType.name,
      getValue: (ticketType) => ticketType.id,
      getIconData: (ticketType) => ticketType,
    },
    {
      singleValueOperator,
      ...params,
    },
    {
      getOptionIcon: params.getOptionIcon,
    }
  );

export const getIssueTypeFilterConfig =
  <P extends TFilterProperty>(key: P): TCreateFilterConfig<P, TCreateTicketTypeFilterParams> =>
  (params: TCreateTicketTypeFilterParams) =>
    createFilterConfig<P>({
      id: key,
      label: "Ticket type",
      ...params,
      icon: params.filterIcon,
      supportedOperatorConfigsMap: new Map([
        createOperatorConfigEntry(COLLECTION_OPERATOR.IN, params, (updatedParams) =>
          getTicketTypeMultiSelectConfig(updatedParams, EQUALITY_OPERATOR.EXACT)
        ),
      ]),
    });
