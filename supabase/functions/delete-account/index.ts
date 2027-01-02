// ShopNip · delete the signed-in user's account.
// Called from Account → Delete account. verify_jwt = true.
// One-time setup: run supabase/migrations/20261228120000_delete_account.sql, then
//   supabase functions deploy delete-account
import { corsHeaders, json, admin, requireUser } from "../_shared/http.ts";

async function removeFolder(db: ReturnType<typeof admin>, bucket: string, prefix: string) {
  const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000 });
  if (error || !data?.length) return;
  const paths = data.filter((f) => f.name).map((f) => `${prefix}/${f.name}`);
  if (paths.length) await db.storage.from(bucket).remove(paths);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json(req, { error: "Please sign in" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== "DELETE") return json(req, { error: "Type DELETE to confirm" }, 400);

    const db = admin();
    const prepared = await db.rpc("prepare_account_deletion", { p_uid: user.id });
    if (prepared.error) return json(req, { error: prepared.error.message || "Could not prepare account deletion" }, 400);

    await removeFolder(db, "shop-media", user.id);
    await removeFolder(db, "support-photos", user.id);

    const deleted = await db.auth.admin.deleteUser(user.id);
    if (deleted.error) return json(req, { error: deleted.error.message || "Could not delete the account" }, 400);

    return json(req, {
      ok: true,
      wallet_balance: prepared.data?.wallet_balance ?? 0,
    });
  } catch (e) {
    return json(req, { error: e instanceof Error ? e.message : "Could not delete the account" }, 400);
  }
});
