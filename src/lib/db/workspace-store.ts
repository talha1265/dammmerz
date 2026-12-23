import fs from "fs";
import os from "os";
import path from "path";
import { sql } from "./index";
import type { MockState } from "@/lib/data/mock-db";

let tableInitialized = false;
let lastNeonFailAt = 0;
const NEON_FAIL_COOLDOWN_MS = 30_000;
const IS_DEV = process.env.NODE_ENV !== "production";
const DEV_STORE_PATH = path.join(os.tmpdir(), "dammerz-dev-workspaces.json");

function readDevWorkspaces(): Record<string, MockState> {
  if (!IS_DEV) return {};
  try {
    if (!fs.existsSync(DEV_STORE_PATH)) return {};
    return JSON.parse(fs.readFileSync(DEV_STORE_PATH, "utf8")) as Record<string, MockState>;
  } catch {
    return {};
  }
}

function writeDevWorkspace(workspaceId: string, state: MockState): boolean {
  if (!IS_DEV) return false;
  try {
    const all = readDevWorkspaces();
    all[workspaceId] = state;
    fs.writeFileSync(DEV_STORE_PATH, JSON.stringify(all), "utf8");
    return true;
  } catch {
    return false;
  }
}

function shouldSkipNeonTemporarily(): boolean {
  return IS_DEV && lastNeonFailAt > 0 && Date.now() - lastNeonFailAt < NEON_FAIL_COOLDOWN_MS;
}

export async function ensureWorkspaceTable(): Promise<boolean> {
  if (!sql || shouldSkipNeonTemporarily()) return false;
  if (tableInitialized) return true;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS crm_workspaces (
        workspace_id TEXT PRIMARY KEY,
        state_json JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS whatsapp_phone_routes (
        phone_last10 TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'owner',
        updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
      )
    `;
    tableInitialized = true;
    return true;
  } catch (err) {
    lastNeonFailAt = Date.now();
    console.warn("Could not ensure crm_workspaces / whatsapp_phone_routes tables:", err);
    return false;
  }
}

export function normalizeLast10(phone?: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

export async function upsertPhoneRoute(
  phone: string,
  workspaceId: string,
  role: "owner" | "employee" = "owner"
): Promise<boolean> {
  const last10 = normalizeLast10(phone);
  if (!last10 || last10 === "9800000000") return false;
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return false;
  try {
    await sql`
      INSERT INTO whatsapp_phone_routes (phone_last10, workspace_id, role, updated_at)
      VALUES (${last10}, ${workspaceId}, ${role}, NOW())
      ON CONFLICT (phone_last10)
      DO UPDATE SET workspace_id = EXCLUDED.workspace_id, role = EXCLUDED.role, updated_at = NOW()
    `;
    return true;
  } catch (err) {
    console.warn("Failed to upsert whatsapp_phone_routes:", err);
    return false;
  }
}

export async function syncWorkspacePhoneRoutes(workspaceId: string, state: MockState): Promise<void> {
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return;

  // Clean up old routes belonging to this workspace so deactivated/replaced numbers stop routing
  try {
    await sql`DELETE FROM whatsapp_phone_routes WHERE workspace_id = ${workspaceId}`;
  } catch { }

  if (state.businessProfile?.phone) {
    await upsertPhoneRoute(state.businessProfile.phone, workspaceId, "owner");
  }
  for (const u of state.users || []) {
    if (u.status === "active" && u.phone) {
      await upsertPhoneRoute(u.phone, workspaceId, u.role === "owner" ? "owner" : "employee");
    }
  }
}

export async function loadWorkspaceState(workspaceId = "default"): Promise<MockState | null> {
  const ready = await ensureWorkspaceTable();
  if (ready && sql) {
    try {
      const rows = await sql`
        SELECT state_json FROM crm_workspaces WHERE workspace_id = ${workspaceId} LIMIT 1
      `;
      if (rows && rows.length > 0 && rows[0].state_json) {
        return rows[0].state_json as MockState;
      }
    } catch (err) {
      lastNeonFailAt = Date.now();
      console.warn("Failed to load workspace state from Neon DB:", err);
    }
  }
  if (IS_DEV) {
    const devAll = readDevWorkspaces();
    if (devAll[workspaceId]) return devAll[workspaceId];
  }
  return null;
}

export async function saveWorkspaceState(workspaceId = "default", state: MockState): Promise<boolean> {
  const ready = await ensureWorkspaceTable();
  if (ready && sql) {
    try {
      const jsonPayload = JSON.stringify(state);
      await sql`
        INSERT INTO crm_workspaces (workspace_id, state_json, updated_at)
        VALUES (${workspaceId}, ${jsonPayload}::jsonb, NOW())
        ON CONFLICT (workspace_id)
        DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
      `;
      await syncWorkspacePhoneRoutes(workspaceId, state);
      return true;
    } catch (err) {
      lastNeonFailAt = Date.now();
      console.warn("Failed to save workspace state to Neon DB:", err);
    }
  }
  if (IS_DEV) {
    const ok = writeDevWorkspace(workspaceId, state);
    if (ok) {
      console.warn(`[DEV FALLBACK] Saved workspace '${workspaceId}' locally while Neon DB is unreachable.`);
      return true;
    }
  }
  return false;
}

function phoneMatches(a?: string, b?: string): boolean {
  const da = normalizeLast10(a);
  const db = normalizeLast10(b);
  return Boolean(da && db && da === db);
}

export async function findWorkspaceByPhone(
  senderPhone: string
): Promise<{ workspaceId: string; state: MockState; isOwner: boolean } | null> {
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return null;
  const last10 = normalizeLast10(senderPhone);
  if (!last10 || last10 === "9800000000") return null;

  try {
    // 1. O(1) indexed lookup in whatsapp_phone_routes
    const routeRows = await sql`
      SELECT workspace_id, role FROM whatsapp_phone_routes WHERE phone_last10 = ${last10} LIMIT 1
    `;
    if (routeRows && routeRows.length > 0) {
      const wsId = String(routeRows[0].workspace_id);
      const st = await loadWorkspaceState(wsId);
      if (st) {
        return {
          workspaceId: wsId,
          state: st,
          isOwner: routeRows[0].role === "owner",
        };
      }
    }

    // 2. Fallback scan if route wasn't indexed yet (backfill route cleanly; NEVER leak into another tenant!)
    const rows = await sql`
      SELECT workspace_id, state_json FROM crm_workspaces ORDER BY updated_at DESC LIMIT 1000
    `;
    if (!rows || rows.length === 0) return null;

    for (const row of rows) {
      const wsId = String(row.workspace_id);
      const st = row.state_json as MockState;
      const ownerUsers = (st.users || []).filter((u) => u.role === "owner" && u.status === "active");
      if (
        phoneMatches(senderPhone, st.businessProfile?.phone) ||
        ownerUsers.some((u) => phoneMatches(senderPhone, u.phone))
      ) {
        await upsertPhoneRoute(senderPhone, wsId, "owner");
        return { workspaceId: wsId, state: st, isOwner: true };
      }
    }

    for (const row of rows) {
      const wsId = String(row.workspace_id);
      const st = row.state_json as MockState;
      const teamMatch =
        (st.users || []).some((u) => u.status === "active" && phoneMatches(senderPhone, u.phone)) ||
        (st.staff || []).some((s) => phoneMatches(senderPhone, s.phone));
      if (teamMatch) {
        await upsertPhoneRoute(senderPhone, wsId, "employee");
        return { workspaceId: wsId, state: st, isOwner: false };
      }
    }

    // Unrecognized number -> return null rather than falling back into an arbitrary merchant's workspace
    return null;
  } catch (err) {
    console.warn("Failed to lookup workspace by phone:", err);
    return null;
  }
}

export async function findWorkspaceByEmail(
  emailOrUsername: string
): Promise<{ workspaceId: string; state: MockState } | null> {
  const target = emailOrUsername.trim().toLowerCase();
  if (!target) return null;
  const ready = await ensureWorkspaceTable();
  if (ready && sql) {
    try {
      const rows = await sql`
        SELECT workspace_id, state_json FROM crm_workspaces
        WHERE state_json::text ILIKE ${`%${target}%`}
        ORDER BY updated_at DESC LIMIT 1000
      `;
      if (rows && rows.length > 0) {
        for (const row of rows) {
          const st = row.state_json as MockState;
          if ((st.users || []).some((u) => u.username.trim().toLowerCase() === target)) {
            return { workspaceId: String(row.workspace_id), state: st };
          }
        }
      }
    } catch (err) {
      lastNeonFailAt = Date.now();
      console.warn("Failed to lookup workspace by email:", err);
    }
  }
  if (IS_DEV) {
    const devAll = readDevWorkspaces();
    for (const [wsId, st] of Object.entries(devAll)) {
      if ((st.users || []).some((u) => u.username.trim().toLowerCase() === target)) {
        return { workspaceId: wsId, state: st };
      }
    }
  }
  return null;
}
