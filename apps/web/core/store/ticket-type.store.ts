/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { set } from "lodash-es";
import { action, makeObservable, observable, runInAction } from "mobx";
import { computedFn } from "mobx-utils";
// types
import type { TTicketType, TTicketTypePayload } from "@plane/types";
// services
import { TicketTypeService } from "@/services/ticket-type.service";
// store
import type { CoreRootStore } from "./root.store";

export interface ITicketTypeStore {
  fetchedMap: Record<string, boolean>;
  ticketTypeMap: Record<string, Record<string, TTicketType>>;
  getTicketTypes: (workspaceSlug?: string) => TTicketType[];
  getLiveTicketTypes: (workspaceSlug?: string) => TTicketType[];
  getDeletedTicketTypes: (workspaceSlug?: string) => TTicketType[];
  getTypeById: (ticketTypeId: string | null | undefined) => TTicketType | null;
  getDefaultTicketType: (workspaceSlug?: string) => TTicketType | null;
  canHaveChildren: (ticketTypeId: string | null | undefined) => boolean;
  isAllowedChildType: (parentTypeId: string | null | undefined, childTypeId: string | null | undefined) => boolean;
  getAllowedChildTypes: (parentTypeId: string | null | undefined, workspaceSlug?: string) => TTicketType[];
  fetchTicketTypes: (workspaceSlug: string, includeDeleted?: boolean) => Promise<TTicketType[]>;
  createTicketType: (workspaceSlug: string, data: TTicketTypePayload) => Promise<TTicketType>;
  updateTicketType: (
    workspaceSlug: string,
    ticketTypeId: string,
    data: Partial<TTicketTypePayload>
  ) => Promise<TTicketType>;
  deleteTicketType: (workspaceSlug: string, ticketTypeId: string) => Promise<void>;
  restoreTicketType: (workspaceSlug: string, ticketTypeId: string) => Promise<TTicketType>;
}

export class TicketTypeStore implements ITicketTypeStore {
  rootStore: CoreRootStore;
  ticketTypeMap: Record<string, Record<string, TTicketType>> = {};
  fetchedMap: Record<string, boolean> = {};
  ticketTypeService: TicketTypeService;

  constructor(_rootStore: CoreRootStore) {
    makeObservable(this, {
      ticketTypeMap: observable,
      fetchedMap: observable,
      fetchTicketTypes: action,
      createTicketType: action,
      updateTicketType: action,
      deleteTicketType: action,
      restoreTicketType: action,
    });
    this.rootStore = _rootStore;
    this.ticketTypeService = new TicketTypeService();
  }

  private getWorkspaceSlug = (workspaceSlug?: string) => workspaceSlug ?? this.rootStore.router.workspaceSlug;

  private getWorkspaceTypes = (workspaceSlug?: string): TTicketType[] => {
    const slug = this.getWorkspaceSlug(workspaceSlug);
    if (!slug) return [];
    return Object.values(this.ticketTypeMap[slug] ?? {});
  };

  getTicketTypes = computedFn((workspaceSlug?: string) => this.getWorkspaceTypes(workspaceSlug));

  getLiveTicketTypes = computedFn((workspaceSlug?: string) =>
    this.getWorkspaceTypes(workspaceSlug).filter((type) => !type.is_deleted && type.is_active !== false)
  );

  getDeletedTicketTypes = computedFn((workspaceSlug?: string) =>
    this.getWorkspaceTypes(workspaceSlug).filter((type) => type.is_deleted)
  );

  getTypeById = computedFn((ticketTypeId: string | null | undefined): TTicketType | null => {
    if (!ticketTypeId) return null;
    for (const types of Object.values(this.ticketTypeMap)) {
      if (types?.[ticketTypeId]) return types[ticketTypeId];
    }
    return null;
  });

  getDefaultTicketType = computedFn((workspaceSlug?: string): TTicketType | null => {
    const liveTypes = this.getLiveTicketTypes(workspaceSlug);
    return liveTypes.find((type) => type.is_default) ?? null;
  });

  canHaveChildren = computedFn((ticketTypeId: string | null | undefined): boolean => {
    if (!ticketTypeId) return false;
    return this.getTypeById(ticketTypeId)?.can_have_children ?? false;
  });

  isAllowedChildType = computedFn(
    (parentTypeId: string | null | undefined, childTypeId: string | null | undefined): boolean => {
      if (!parentTypeId || !childTypeId) return false;
      const parentType = this.getTypeById(parentTypeId);
      if (!parentType) return true;
      if (!parentType.can_have_children) return false;
      const allowedIds = parentType.allowed_child_type_ids?.length
        ? parentType.allowed_child_type_ids
        : (parentType.allowed_child_types ?? []).map((type) => type.id);
      return allowedIds.includes(childTypeId);
    }
  );

  getAllowedChildTypes = computedFn(
    (parentTypeId: string | null | undefined, workspaceSlug?: string): TTicketType[] => {
      if (!parentTypeId) return [];
      const parentType = this.getTypeById(parentTypeId);
      if (!parentType || !parentType.can_have_children) return [];
      const allowedIds = new Set(
        parentType.allowed_child_type_ids?.length
          ? parentType.allowed_child_type_ids
          : (parentType.allowed_child_types ?? []).map((type) => type.id)
      );
      return this.getLiveTicketTypes(workspaceSlug).filter((type) => allowedIds.has(type.id));
    }
  );

  private upsertTicketType = (workspaceSlug: string, ticketType: TTicketType) => {
    if (!ticketType?.id) return;
    set(this.ticketTypeMap, [workspaceSlug, ticketType.id], ticketType);
  };

  fetchTicketTypes = async (workspaceSlug: string, includeDeleted = true) => {
    const response = await this.ticketTypeService.list(workspaceSlug, includeDeleted);
    const types = Array.isArray(response) ? response : [];
    runInAction(() => {
      const workspaceTypes: Record<string, TTicketType> = {};
      types.forEach((type) => {
        if (type?.id) workspaceTypes[type.id] = type;
      });
      set(this.ticketTypeMap, [workspaceSlug], workspaceTypes);
      set(this.fetchedMap, [workspaceSlug], true);
    });
    return types;
  };

  private refreshAfterMutation = async (workspaceSlug: string, ticketType?: TTicketType | null) => {
    if (ticketType?.id) runInAction(() => this.upsertTicketType(workspaceSlug, ticketType));
    await this.fetchTicketTypes(workspaceSlug, true).catch(() => []);
  };

  createTicketType = async (workspaceSlug: string, data: TTicketTypePayload) => {
    const response = await this.ticketTypeService.create(workspaceSlug, data);
    await this.refreshAfterMutation(workspaceSlug, response);
    return response;
  };

  updateTicketType = async (workspaceSlug: string, ticketTypeId: string, data: Partial<TTicketTypePayload>) => {
    const response = await this.ticketTypeService.update(workspaceSlug, ticketTypeId, data);
    await this.refreshAfterMutation(workspaceSlug, response);
    return response;
  };

  deleteTicketType = async (workspaceSlug: string, ticketTypeId: string) => {
    await this.ticketTypeService.remove(workspaceSlug, ticketTypeId);
    await this.refreshAfterMutation(workspaceSlug);
  };

  restoreTicketType = async (workspaceSlug: string, ticketTypeId: string) => {
    const response = await this.ticketTypeService.restore(workspaceSlug, ticketTypeId);
    await this.refreshAfterMutation(workspaceSlug, response);
    return response;
  };
}
