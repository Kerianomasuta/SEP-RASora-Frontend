import type {
  AppNotification,
  ChatMessage,
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
} from "../models";
import { apiRequest, hasRemoteApi } from "./apiClient";
import {
  INITIAL_CHAT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_RELEASES,
  INITIAL_REQUESTS,
} from "./mockData";

export interface CustomerWorkspaceSnapshot {
  releases: ReleasedVersion[];
  chatMessages: ChatMessage[];
  requests: ConsultationRequest[];
  orders: OrderRecord[];
  notifications: AppNotification[];
}

export const customerService = {
  async fetchWorkspace(): Promise<CustomerWorkspaceSnapshot> {
    if (hasRemoteApi()) {
      return apiRequest<CustomerWorkspaceSnapshot>("/customer/workspace");
    }

    return {
      releases: INITIAL_RELEASES,
      chatMessages: INITIAL_CHAT_MESSAGES,
      requests: INITIAL_REQUESTS,
      orders: INITIAL_ORDERS,
      notifications: INITIAL_NOTIFICATIONS,
    };
  },

  async submitReleaseFeedback(
    releaseId: string,
    category: string,
    message: string
  ): Promise<void> {
    if (hasRemoteApi()) {
      await apiRequest(`/customer/releases/${releaseId}/feedback`, {
        method: "POST",
        body: JSON.stringify({ category, message }),
      });
    }
  },

  async acceptRelease(releaseId: string): Promise<void> {
    if (hasRemoteApi()) {
      await apiRequest(`/customer/releases/${releaseId}/accept`, {
        method: "POST",
      });
    }
  },

  async createRequest(req: ConsultationRequest): Promise<ConsultationRequest> {
    if (hasRemoteApi()) {
      return apiRequest<ConsultationRequest>("/customer/requests", {
        method: "POST",
        body: JSON.stringify(req),
      });
    }
    return req;
  },

  async placeBomOrder(order: OrderRecord): Promise<OrderRecord> {
    if (hasRemoteApi()) {
      return apiRequest<OrderRecord>("/customer/orders", {
        method: "POST",
        body: JSON.stringify(order),
      });
    }
    return order;
  },
};
