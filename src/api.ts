// Data layer for the live site. Same action names/shapes the approved
// preview client used, backed by the Vercel serverless API in /api
// (Neon Postgres). Admin auth is an HttpOnly session cookie set by the
// server; the client never holds a token.

import type { AdminStatus, Settings, SiteData, UgcItem } from "./types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const body = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  } & Record<string, unknown>;
  if (!res.ok || body.ok === false) {
    throw new Error(body.error || "Something went wrong. Try again.");
  }
  return body as T;
}

const post = <T,>(payload: Record<string, unknown>) =>
  request<T>("/api/admin", { method: "POST", body: JSON.stringify(payload) });

export const api = {
  getSite: () => request<SiteData & { databaseConfigured: boolean }>("/api/site"),

  adminStatus: () => request<AdminStatus>("/api/admin"),

  setupPassword: (args: { password: string; setupToken: string }) =>
    post<{ ok: true }>({ action: "setup", ...args }),

  login: (args: { password: string }) => post<{ ok: true }>({ action: "login", ...args }),

  logout: () => post<{ ok: true }>({ action: "logout" }),

  changePassword: (args: { currentPassword: string; newPassword: string }) =>
    post<{ ok: true }>({ action: "changePassword", ...args }),

  getAdminData: () => request<AdminStatus & SiteData>("/api/admin"),

  saveSettings: (args: { settings: Settings }) =>
    post<{ ok: true; settings: Settings }>({ action: "saveSettings", ...args }),

  saveUgc: (args: {
    id: number | null;
    title: string;
    category: string;
    hook: string;
    videoUrl: string;
    thumbnailUrl: string;
    visible: boolean;
  }) => post<{ ok: true; item: UgcItem }>({ action: "saveUgc", item: args }),

  deleteUgc: (args: { id: number }) => post<{ ok: true }>({ action: "deleteUgc", ...args }),

  reorderUgc: (args: { ids: number[] }) =>
    post<{ ok: true }>({ action: "reorderUgc", ...args }),
};
