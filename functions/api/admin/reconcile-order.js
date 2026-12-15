import { sendOrderEmail } from "../../_email.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function isAuthorized(request, env) {
  const expected = typeof env.ADMIN_TOKEN === "string" ? env.ADMIN_TOKEN : "";
  const supplied = request.headers.get("Authorization") || "";
  const prefix = "Bearer ";
  if (expected.length < 32 || !supplied.startsWith(prefix)) return false;
  const actual = supplied.slice(prefix.length);
  let difference = expected.length ^ actual.length;
  const max = Math.max(expected.length, actual.length);
  for (let i = 0; i < max; i += 1) {
    difference |= (expected.charCodeAt(i) || 0) ^ (actual.charCodeAt(i) || 0);
  }
  return difference === 0;
}

function credentialPairs(env) {
  const pairs = [];
  const liveId = typeof env.RAZORPAY_KEY_ID === "string" ? env.RAZORPAY_KEY_ID.trim() : "";
  const liveSecret = typeof env.RAZORPAY_KEY_SECRET === "string" ? env.RAZORPAY_KEY_SECRET.trim() : "";
  const testId = typeof env.RAZORPAY_TEST_KEY_ID === "string" ? env.RAZORPAY_TEST_KEY_ID.trim() : "";
  const testSecret = typeof env.RAZORPAY_TEST_KEY_SECRET === "string" ? env.RAZORPAY_TEST_KEY_SECRET.trim() : "";
  if (liveId && liveSecret) pairs.push({ id: liveId, secret: liveSecret });
  if (testId && testSecret && !(liveId === testId && liveSecret === testSecret)) pairs.push({ id: testId, secret: testSecret });
  return pairs;
}

export async function onRequestPost({ request, env }) {
  if (!isAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  const db = env.DB || env.DB_STAGING;
  if (!db) return json({ error: "Database not connected." }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const orderRef = typeof body?.orderRef === "string" ? body.orderRef.trim() : "";
  if (!orderRef) return json({ error: "orderRef is required." }, 400);

  const order = await db.prepare(
    "SELECT id, order_ref, amount_rupees, status, razorpay_order_id, razorpay_payment_id FROM orders WHERE order_ref = ?"
  ).bind(orderRef).first();
  if (!order) return json({ error: "Order not found." }, 404);
  if (order.status === "paid") {
    return json({ ok: true, alreadyPaid: true, orderRef, paymentId: order.razorpay_payment_id || null });
  }
  if (!order.razorpay_order_id) return json({ error: "Order has no Razorpay order id to reconcile against." }, 400);

  const pairs = credentialPairs(env);
  if (!pairs.length) return json({ error: "Razorpay keys are not configured." }, 503);

  let captured = null;
  const seen = [];
  for (const pair of pairs) {
    try {
      const res = await fetch(
        "https://api.razorpay.com/v1/orders/" + encodeURIComponent(order.razorpay_order_id) + "/payments",
        { headers: { Authorization: "Basic " + btoa(pair.id + ":" + pair.secret), Accept: "application/json" } }
      );
      const data = await res.json().catch(() => null);
      const payments = Array.isArray(data?.items) ? data.items : [];
      payments.forEach((p) => seen.push({ id: p.id, status: p.status, amount: p.amount }));
      const found = payments.find((p) => p?.status === "captured" && Number(p?.amount) === Number(order.amount_rupees) * 100);
      if (found) { captured = found; break; }
    } catch (_) {}
  }
  if (!captured) {
    return json({ ok: false, error: "No captured payment found for this order yet.", paymentsSeen: seen }, 402);
  }

  for (const sql of [
    "ALTER TABLE orders ADD COLUMN email_sent INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN email_sent_at TEXT",
    "ALTER TABLE orders ADD COLUMN email_body TEXT"
  ]) {
    try { await db.prepare(sql).run(); } catch (_) {}
  }

  await db.prepare(
    "UPDATE orders SET status = 'paid', payment_method = ?, razorpay_payment_id = ? WHERE order_ref = ? AND status = 'pending'"
  ).bind(captured.method || "razorpay", String(captured.id || ""), orderRef).run();

  const confirmed = await db.prepare(
    "SELECT id, order_ref, status, customer_name, customer_email, razorpay_payment_id FROM orders WHERE order_ref = ?"
  ).bind(orderRef).first();

  let emailSent = false;
  try {
    const emailResult = await sendOrderEmail(env, confirmed);
    if (emailResult?.sent) {
      emailSent = true;
      await db.prepare("UPDATE orders SET email_sent = 1, email_sent_at = ?, email_body = ? WHERE id = ?")
        .bind(emailResult.sent_at || new Date().toISOString(), emailResult.body || "", confirmed.id)
        .run();
    }
  } catch (_) {}

  return json({
    ok: confirmed?.status === "paid",
    orderRef,
    paymentId: String(captured.id || ""),
    amount: captured.amount,
    emailSent
  });
}
