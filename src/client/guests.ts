import type {
  MindooDBAppCallLink,
  MindooDBAppCallLinkInput,
  MindooDBAppGuestAdmitInput,
  MindooDBAppGuestsApi,
} from "../types";
import type { PortRpcClient } from "./portRpcClient";

/** `session.guests`: Haven writes knock tickets and admissions into the tenant directory. */
export class MindooDBAppGuestsApiImpl implements MindooDBAppGuestsApi {
  constructor(private readonly rpc: PortRpcClient) {}

  async createCallLink(input: MindooDBAppCallLinkInput): Promise<MindooDBAppCallLink> {
    if (!input || typeof input.databaseId !== "string" || !input.databaseId) throw new Error("createCallLink needs a databaseId.");
    if (typeof input.title !== "string" || !input.title.trim()) throw new Error("createCallLink needs a title.");
    if (typeof input.lobbyPublicKey !== "string" || !input.lobbyPublicKey.includes("PUBLIC KEY")) {
      throw new Error("createCallLink needs the lobby's public key (SPKI PEM).");
    }
    if (input.purpose === "chat" && !input.pin?.trim()) throw new Error("A chat invitation needs a PIN.");
    return await this.rpc.call<MindooDBAppCallLink>("guests.createCallLink", { ...input });
  }

  async revokeCallLink(databaseId: string, ticketId: string): Promise<void> {
    await this.rpc.call("guests.revokeCallLink", { databaseId, ticketId });
  }

  async admit(input: MindooDBAppGuestAdmitInput): Promise<{ admissionId: string; expiresAt: number }> {
    return await this.rpc.call<{ admissionId: string; expiresAt: number }>("guests.admit", { ...input });
  }

  async putOut(databaseId: string, admissionId: string): Promise<void> {
    await this.rpc.call("guests.putOut", { databaseId, admissionId });
  }

  async extend(databaseId: string, admissionId: string, expiresAt: number): Promise<{ expiresAt: number }> {
    if (!Number.isFinite(expiresAt)) throw new Error("extend needs expiresAt.");
    return await this.rpc.call<{ expiresAt: number }>("guests.extend", { databaseId, admissionId, expiresAt });
  }
}
