import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const auth = req.headers.get("Authorization") || "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Sign in required" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return reply({ error: "Your session is invalid. Sign in again." }, 401);
    const user = userData.user;
    const { plan } = await req.json();
    const envName = plan === "monthly" ? "PAYSTACK_MONTHLY_PLAN_CODE" : plan === "annual" ? "PAYSTACK_ANNUAL_PLAN_CODE" : "";
    const planCode = envName ? Deno.env.get(envName) : null;
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
    const siteUrl = Deno.env.get("SITE_URL");
    if (!planCode || !secret || !siteUrl) return reply({ error: "Billing is not fully configured by the site owner." }, 503);
    const reference = `brl-${crypto.randomUUID()}`;
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST", headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, plan: planCode, currency: "NGN", reference, callback_url: `${siteUrl.replace(/\/$/, "")}/index.html`, metadata: { user_id: user.id, plan, product: "Blood Reading Log Plus" } })
    });
    const payload = await response.json();
    if (!response.ok || !payload.status || !payload.data?.authorization_url) return reply({ error: payload.message || "Paystack could not initialize checkout." }, 502);
    const admin = createClient(url, service);
    const { error: insertError } = await admin.from("bloodlog_payment_attempts").insert({ reference, user_id: user.id, email: user.email, plan, status: "pending" });
    if (insertError) return reply({ error: "Could not save payment attempt." }, 500);
    await admin.from("bloodlog_subscriptions").upsert({ user_id: user.id, email: user.email, plan, status: "pending", updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    return reply({ authorization_url: payload.data.authorization_url, reference });
  } catch (error) { return reply({ error: error instanceof Error ? error.message : "Unexpected checkout error" }, 500); }
});
