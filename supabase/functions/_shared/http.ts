import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const ALLOWED_ORIGINS = new Set([
  "https://www.shopnip.co.uk",
  "https://shopnip.co.uk",
  "https://admin.shopnip.co.uk",
  "capacitor://localhost",
  "https://localhost",
  "http://localhost:5500",
]);

const PREVIEW_ORIGIN = /^https:\/\/nearbuy-git-[a-z0-9-]+-vishnuvardhans-projects-d06de89c\.vercel\.app$/i;

export function originAllowed(origin: string): boolean {
  return ALLOWED_ORIGINS.has(origin) || PREVIEW_ORIGIN.test(origin);
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (originAllowed(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

export const json = (req: Request, b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders(req), "Content-Type": "application/json" } });

export function admin(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

export async function requireUser(req: Request) {
  const user = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data } = await user.auth.getUser();
  return data?.user ?? null;
}

export async function callerIsAdmin(user: { id?: string; email?: string | null; email_confirmed_at?: string | null } | null) {
  if (!user?.email || !user.email_confirmed_at) return false;
  const db = admin();
  const { data } = await db.from("admins").select("email").ilike("email", user.email).maybeSingle();
  return !!data;
}
