/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { TLogoProps } from "./common";

export type TTicketTypeSummary = {
  id: string;
  name: string;
  logo_props: TLogoProps;
  can_have_children: boolean;
};

export type TTicketType = {
  id: string;
  name: string;
  description: string | null;
  logo_props: TLogoProps;
  can_have_children: boolean;
  allowed_child_type_ids: string[];
  allowed_child_types: TTicketTypeSummary[];
  is_default: boolean;
  is_epic: boolean;
  is_active: boolean;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TTicketTypePayload = {
  name: string;
  description?: string | null;
  logo_props?: TLogoProps;
  can_have_children?: boolean;
  allowed_child_type_ids?: string[];
  is_default?: boolean;
};
