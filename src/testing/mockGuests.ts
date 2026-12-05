/**
 * `session.guests` as the mocks play Haven: call links and admissions are
 * recorded, nothing reaches a server. The links point at haven-ext's `/meet`
 * with a mock fragment.
 *
 * @module mockGuests
 */
import type { MindooDBAppCallLink, MindooDBAppCallLinkInput, MindooDBAppGuestAdmitInput, MindooDBAppGuestsApi } from "../types";

export interface MockGuestsController {
  /** Call links the app created (revoked ones too). */
  links(): Array<MindooDBAppCallLink & { databaseId: string; title: string; revoked: boolean; pin?: string; purpose?: "chat" }>;
  /** Guests the app admitted (put out ones too). */
  admissions(): Array<{
    admissionId: string;
    ticketId: string;
    guestSigningKey: string;
    putOut: boolean;
    expiresAt: number;
    chat?: import("../types").MindooDBAppGuestChatAccess;
  }>;
}

export function createMockGuests(options: { requireLive: (databaseId: string) => void }) {
  let counter = 0;
  const links: ReturnType<MockGuestsController["links"]> = [];
  const admissions: ReturnType<MockGuestsController["admissions"]> = [];

  const api: MindooDBAppGuestsApi = {
    async createCallLink(input: MindooDBAppCallLinkInput) {
      options.requireLive(input.databaseId);
      counter += 1;
      const ticketId = `mockticket${String(counter).padStart(10, "0")}`;
      const chat = input.purpose === "chat";
      if (chat && !input.pin) throw Object.assign(new Error("A chat invitation needs a PIN."), { name: "invalid-params" });
      const expiresAt = input.expiresAt ?? Date.now() + (chat ? 30 : 1) * 24 * 60 * 60 * 1000;
      const link = { ticketId, url: `https://haven-ext.mindoodb.com/${chat ? "chat" : "meet"}#mock.${ticketId}`, expiresAt };
      links.push({
        ...link,
        databaseId: input.databaseId,
        title: input.title,
        revoked: false,
        ...(input.pin ? { pin: input.pin } : {}),
        ...(chat ? { purpose: "chat" as const } : {}),
      });
      return link;
    },
    async revokeCallLink(_databaseId: string, ticketId: string) {
      const link = links.find((entry) => entry.ticketId === ticketId);
      if (link) link.revoked = true;
    },
    async admit(input: MindooDBAppGuestAdmitInput) {
      if (!links.some((entry) => entry.ticketId === input.ticketId && !entry.revoked)) {
        throw Object.assign(new Error("unknown call link"), { name: "invalid-params" });
      }
      counter += 1;
      const admissionId = `mockadmission${String(counter).padStart(8, "0")}`;
      const expiresAt = input.expiresAt ?? Date.now() + 12 * 60 * 60 * 1000;
      admissions.push({
        admissionId,
        ticketId: input.ticketId,
        guestSigningKey: input.guestSigningKey,
        putOut: false,
        expiresAt,
        ...(input.chat ? { chat: { ...input.chat, ...(input.chat.writePrefix ? { writePrefix: `${input.chat.writePrefix}${admissionId}_` } : {}) } } : {}),
      });
      return { admissionId, expiresAt };
    },
    async putOut(_databaseId: string, admissionId: string) {
      const admission = admissions.find((entry) => entry.admissionId === admissionId);
      if (admission) admission.putOut = true;
    },
    async extend(_databaseId: string, admissionId: string, expiresAt: number) {
      const admission = admissions.find((entry) => entry.admissionId === admissionId && !entry.putOut);
      if (!admission) throw Object.assign(new Error("unknown admission"), { name: "invalid-params" });
      const chatInvite = links.find((entry) => entry.ticketId === admission.ticketId)?.purpose === "chat";
      admission.expiresAt = Math.min(expiresAt, Date.now() + (chatInvite ? 90 : 31) * 24 * 60 * 60 * 1000);
      return { expiresAt: admission.expiresAt };
    },
  };

  /** Level 2: the fake host's `guests.*` requests. */
  async function dispatch(method: string, params: unknown) {
    const input = (params ?? {}) as Record<string, unknown>;
    switch (method) {
      case "guests.createCallLink":
        return { result: await api.createCallLink(input as unknown as MindooDBAppCallLinkInput) };
      case "guests.revokeCallLink":
        await api.revokeCallLink(String(input.databaseId), String(input.ticketId));
        return { result: { ok: true } };
      case "guests.admit":
        return { result: await api.admit(input as unknown as MindooDBAppGuestAdmitInput) };
      case "guests.putOut":
        await api.putOut(String(input.databaseId), String(input.admissionId));
        return { result: { ok: true } };
      case "guests.extend":
        return { result: await api.extend(String(input.databaseId), String(input.admissionId), Number(input.expiresAt)) };
      default:
        return undefined;
    }
  }

  const controller: MockGuestsController = {
    links: () => links.map((entry) => ({ ...entry })),
    admissions: () => admissions.map((entry) => ({ ...entry })),
  };

  return { api, dispatch, controller };
}
