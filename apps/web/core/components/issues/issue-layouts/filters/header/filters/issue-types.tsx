/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useMemo, useState } from "react";
import { sortBy } from "lodash-es";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
// components
import { TicketTypeIcon } from "@/components/ticket-types";
import { FilterHeader, FilterOption } from "@/components/issues/issue-layouts/filters";
// hooks
import { useTicketType } from "@/hooks/store/use-ticket-type";

type Props = {
  appliedFilters: string[] | null;
  handleUpdate: (val: string) => void;
  searchQuery: string;
};

export const FilterIssueTypes = observer(function FilterIssueTypes(props: Props) {
  const { appliedFilters, handleUpdate, searchQuery } = props;
  const { workspaceSlug } = useParams();
  const { getLiveTicketTypes } = useTicketType();
  const [itemsToRender, setItemsToRender] = useState(5);
  const [previewEnabled, setPreviewEnabled] = useState(true);
  const appliedFiltersCount = appliedFilters?.length ?? 0;
  const ticketTypes = getLiveTicketTypes(workspaceSlug?.toString());

  const sortedOptions = useMemo(() => {
    const filteredOptions = ticketTypes.filter((type) => type.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return sortBy(filteredOptions, [
      (type) => !(appliedFilters ?? []).includes(type.id),
      (type) => type.name.toLowerCase(),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, ticketTypes, appliedFilters]);

  const handleViewToggle = () => {
    if (!sortedOptions) return;
    if (itemsToRender === sortedOptions.length) setItemsToRender(5);
    else setItemsToRender(sortedOptions.length);
  };

  return (
    <>
      <FilterHeader
        title={`Ticket type${appliedFiltersCount > 0 ? ` (${appliedFiltersCount})` : ""}`}
        isPreviewEnabled={previewEnabled}
        handleIsPreviewEnabled={() => setPreviewEnabled(!previewEnabled)}
      />
      {previewEnabled && (
        <div>
          {sortedOptions.length > 0 ? (
            <>
              {sortedOptions.slice(0, itemsToRender).map((type) => (
                <FilterOption
                  key={type.id}
                  isChecked={!!appliedFilters?.includes(type.id)}
                  onClick={() => handleUpdate(type.id)}
                  icon={<TicketTypeIcon ticketType={type} size={14} />}
                  title={type.name}
                />
              ))}
              {sortedOptions.length > 5 && (
                <button
                  type="button"
                  className="ml-8 text-11 font-medium text-accent-primary"
                  onClick={handleViewToggle}
                >
                  {itemsToRender === sortedOptions.length ? "View less" : "View all"}
                </button>
              )}
            </>
          ) : (
            <p className="text-11 text-placeholder italic">No matches found</p>
          )}
        </div>
      )}
    </>
  );
});
