/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
// components
import { PageHead } from "@/components/core/page-title";
import { SettingsContentWrapper } from "@/components/settings/content-wrapper";
import { WorkspaceTicketTypesSettings } from "@/components/settings/workspace/ticket-types";
// hooks
import { useWorkspace } from "@/hooks/store/use-workspace";
// local imports
import type { Route } from "./+types/page";
import { TicketTypesWorkspaceSettingsHeader } from "./header";

function TicketTypesSettingsPage({ params }: Route.ComponentProps) {
  const { workspaceSlug } = params;
  const { t } = useTranslation();
  const { currentWorkspace } = useWorkspace();
  const pageTitle = currentWorkspace?.name
    ? `${currentWorkspace.name} - ${t("workspace_settings.settings.ticket_types.title")}`
    : undefined;

  return (
    <SettingsContentWrapper header={<TicketTypesWorkspaceSettingsHeader />}>
      <PageHead title={pageTitle} />
      <WorkspaceTicketTypesSettings workspaceSlug={workspaceSlug} />
    </SettingsContentWrapper>
  );
}

export default observer(TicketTypesSettingsPage);
