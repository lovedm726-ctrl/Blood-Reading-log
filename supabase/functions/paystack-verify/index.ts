import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Sign in required" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!; const anon = Deno.env.get("SUPABASE_ANON_KEY")!; const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: ud, error: ue } = await userClient.auth.getUser(token);
    if (ue || !ud.user) return reply({ error: "Invalid session" }, 401);
    const { reference } = await req.json();
    if (typeof reference !== "string" || !/^brl-[a-z0-9-]{20,60}$/i.test(reference)) return reply({ error: "Invalid payment reference" }, 400);
    const admin = createClient(url, service);
    const { data: attempt, error: ae } = await admin.from("bloodlog_payment_attempts").select("user_id,email,plan,status").eq("reference", reference).maybeSingle();
    if (ae || !attempt || attempt.user_id !== ud.user.id) return reply({ error: "Payment reference not found for this account" }, 404);
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY"); if (!secret) return reply({ error: "Payment verification is not configured" }, 503);
    const verify = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret}` } });
    const result = await verify.json();
    if (!verify.ok || !result.status || result.data?.status !== "success") return reply({ active: false, status: result.data?.status || "pending", message: "Paystack has not confirmed a successful payment." }, 200);
    const meta = result.data?.metadata || {};
    if (meta.user_id !== ud.user.id || meta.plan !== attempt.plan || result.data?.customer?.email?.toLowerCase() !== attempt.email.toLowerCase()) return reply({ error: "Payment details did not match this account." }, 403);
    const { error: pe } = await admin.from("bloodlog_payment_attempts").update({ status: "success" }).eq("reference", reference);
    if (pe) return reply({ error: "Payment confirmed but account update failed. Contact support with your reference." }, 500);
    const { error: se } = await admin.from("bloodlog_subscriptions").upsert({ user_id: ud.user.id, email: attempt.email, plan: attempt.plan, status: "active", updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (se) return reply({ error: "Payment confirmed but subscription update failed. Contact support with your reference." }, 500);
    return reply({ active: true, plan: attempt.plan, reference });
  } catch (error) { return reply({ error: error instanceof Error ? error.message : "Unexpected verification error" }, 500); }
});
