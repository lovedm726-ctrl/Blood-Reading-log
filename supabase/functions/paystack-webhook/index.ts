import { createClient } from "npm:@supabase/supabase-js@2";
const hex = (bytes: Uint8Array) => Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmac(secret: string, message: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, message)));
}
function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let out = 0; for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i); return out === 0; }
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("PAYSTACK_WEBHOOK_SECRET"); if (!secret) return new Response("Webhook not configured", { status: 500 });
  const raw = new Uint8Array(await req.arrayBuffer()); const header = req.headers.get("paystack-signature") || "";
  let timestamp = ""; const signatures: string[] = [];
  for (const part of header.split(",")) { const i = part.indexOf("="); if (i < 0) continue; const key = part.slice(0, i).trim(); const value = part.slice(i + 1).trim(); if (key === "t") timestamp = value; if (key === "v1") { const j = value.indexOf(":"); if (j > 0) signatures.push(value.slice(j + 1)); } }
  const t = Number(timestamp); if (!Number.isFinite(t) || Math.abs(Math.floor(Date.now()/1000) - t) > 300 || !signatures.length) return new Response("Invalid signature", { status: 401 });
  const prefix = new TextEncoder().encode(timestamp + "."); const signed = new Uint8Array(prefix.length + raw.length); signed.set(prefix); signed.set(raw, prefix.length);
  const expected = await hmac(secret, signed); if (!signatures.some((s) => /^[0-9a-f]{128}$/.test(s) && safeEqual(s, expected))) return new Response("Invalid signature", { status: 401 });
  let event: any; try { event = JSON.parse(new TextDecoder().decode(raw)); } catch { return new Response("Invalid JSON", { status: 400 }); }
  // Acknowledge promptly; update only after verifying the signed raw payload.
  const url = Deno.env.get("SUPABASE_URL")!; const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; const admin = createClient(url, service);
  const email = event?.data?.customer?.email?.toLowerCase();
  if (email) {
    let status: string | null = null;
    if (event.event === "subscription.create" || event.event === "invoice.update" || event.event === "charge.success") status = "active";
    if (event.event === "invoice.payment_failed") status = "past_due";
    if (event.event === "subscription.disable") status = "cancelled";
    if (event.event === "subscription.not_renew") status = "non_renewing";
    if (status) {
      const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
      if (event.data?.customer?.customer_code) patch.paystack_customer_code = event.data.customer.customer_code;
      if (event.data?.subscription_code) patch.paystack_subscription_code = event.data.subscription_code;
      await admin.from("bloodlog_subscriptions").update(patch).eq("email", email);
    }
  }
  return new Response("ok", { status: 200 });
});
