/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Outlet, redirect } from "react-router";
import { AuthenticationWrapper } from "@/lib/wrappers/authentication-wrapper";
import { WorkspaceContentWrapper } from "@/components/workspace/content-wrapper";
import { AppRailVisibilityProvider } from "@/lib/app-rail";
import { GlobalModals } from "@/components/common/modal/global";
import { WorkspaceAuthWrapper } from "@/layouts/auth-layout/workspace-wrapper";
// services
import type { TResolvedUrlKey } from "@/services/resolve.service";
import { ResolveService } from "@/services/resolve.service";
import type { Route } from "./+types/layout";

const resolveService = new ResolveService();

export async function clientLoader({ params, request }: Route.ClientLoaderArgs) {
  const pathname = new URL(request.url).pathname;
  const singleSegment = pathname.replace(/^\/+|\/+$/g, "");
  if (!singleSegment || singleSegment.includes("/")) return null;

  const key = params.workspaceSlug ?? singleSegment;
  let resolved: TResolvedUrlKey;
  try {
    resolved = await resolveService.resolveKey(key);
  } catch {
    return null;
  }

  if (resolved.type === "work_item") {
    throw redirect(`/${resolved.workspace_slug}/browse/${resolved.project_identifier}-${resolved.sequence_id}/`);
  }
  if (resolved.type === "project") {
    throw redirect(
      resolved.view_id
        ? `/${resolved.workspace_slug}/projects/${resolved.project_id}/views/${resolved.view_id}/`
        : `/${resolved.workspace_slug}/projects/${resolved.project_id}/issues/`
    );
  }
  return null;
}

export default function WorkspaceLayout(props: Route.ComponentProps) {
  const { workspaceSlug } = props.params;

  return (
    <AuthenticationWrapper>
      <WorkspaceAuthWrapper>
        <AppRailVisibilityProvider>
          <WorkspaceContentWrapper>
            <GlobalModals workspaceSlug={workspaceSlug} />
            <Outlet />
          </WorkspaceContentWrapper>
        </AppRailVisibilityProvider>
      </WorkspaceAuthWrapper>
    </AuthenticationWrapper>
  );
}
