import { sql } from "./index";
import type { MockState } from "@/lib/data/mock-db";

let tableInitialized = false;

export async function ensureWorkspaceTable(): Promise<boolean> {
  if (!sql) return false;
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
  if (!last10) return false;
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
  if (!ready || !sql) return null;
  try {
    const rows = await sql`
      SELECT state_json FROM crm_workspaces WHERE workspace_id = ${workspaceId} LIMIT 1
    `;
    if (rows && rows.length > 0 && rows[0].state_json) {
      return rows[0].state_json as MockState;
    }
    return null;
  } catch (err) {
    console.warn("Failed to load workspace state from Neon DB:", err);
    return null;
  }
}

export async function saveWorkspaceState(workspaceId = "default", state: MockState): Promise<boolean> {
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return false;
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
    console.warn("Failed to save workspace state to Neon DB:", err);
    return false;
  }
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
  try {
    // 1. O(1) indexed lookup in whatsapp_phone_routes (supports thousands/millions of businesses)
    if (last10) {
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
    }

    // 2. Fallback scan if route wasn't indexed yet (and backfill route)
    const rows = await sql`
      SELECT workspace_id, state_json FROM crm_workspaces ORDER BY updated_at DESC LIMIT 200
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
        (st.users || []).some((u) => phoneMatches(senderPhone, u.phone)) ||
        (st.staff || []).some((s) => phoneMatches(senderPhone, s.phone));
      if (teamMatch) {
        await upsertPhoneRoute(senderPhone, wsId, "employee");
        return { workspaceId: wsId, state: st, isOwner: false };
      }
    }

    const defaultRow = rows.find((r) => r.workspace_id === "default") || rows[0];
    return {
      workspaceId: String(defaultRow.workspace_id),
      state: defaultRow.state_json as MockState,
      isOwner: false,
    };
  } catch (err) {
    console.warn("Failed to lookup workspace by phone:", err);
    return null;
  }
}

export async function findWorkspaceByEmail(
  emailOrUsername: string
): Promise<{ workspaceId: string; state: MockState } | null> {
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return null;
  const target = emailOrUsername.trim().toLowerCase();
  if (!target) return null;
  try {
    const rows = await sql`
      SELECT workspace_id, state_json FROM crm_workspaces ORDER BY updated_at DESC LIMIT 500
    `;
    if (!rows || rows.length === 0) return null;
    for (const row of rows) {
      const st = row.state_json as MockState;
      if ((st.users || []).some((u) => u.username.trim().toLowerCase() === target)) {
        return { workspaceId: String(row.workspace_id), state: st };
      }
    }
    return null;
  } catch (err) {
    console.warn("Failed to lookup workspace by email:", err);
    return null;
  }
}
