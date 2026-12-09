import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("SITE_ORIGIN") || "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Sign in again before requesting deletion." }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return reply({ error: "Account deletion is not configured by the site owner." }, 503);

    const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data, error } = await userClient.auth.getUser(token);
    if (error || !data.user) return reply({ error: "Session expired. Sign in again." }, 401);

    const admin = createClient(url, service);
    const { data: billing, error: billingError } = await admin
      .from("bloodlog_subscriptions")
      .select("status,paystack_subscription_code")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (billingError) return reply({ error: "Could not check billing status. Contact support before retrying." }, 503);

    const blocking = ["active", "non_renewing", "past_due", "pending"];
    if (billing && blocking.includes(billing.status)) {
      return reply({
        error: "Your subscription or payment is not fully closed. Cancel recurring billing through support/Paystack first, then retry account deletion. Your account has not been deleted.",
        billingStatus: billing.status
      }, 409);
    }

    // Auth-linked rows with ON DELETE CASCADE (cloud backup, subscription and payment records)
    // are removed by the database. Confirm all user-owned tables use an appropriate FK cascade.
    const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
    if (deleteError) return reply({ error: "Account deletion failed. Contact support; your account remains active." }, 500);
    return reply({ deleted: true });
  } catch (_error) {
    return reply({ error: "Unexpected deletion error. Contact support if the problem continues." }, 500);
  }
});
