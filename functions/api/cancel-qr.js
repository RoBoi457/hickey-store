function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function credentialPairs(env) {
  const pairs = [];
  const liveId = typeof env.RAZORPAY_KEY_ID === "string" ? env.RAZORPAY_KEY_ID.trim() : "";
  const liveSecret = typeof env.RAZORPAY_KEY_SECRET === "string" ? env.RAZORPAY_KEY_SECRET.trim() : "";
  const testId = typeof env.RAZORPAY_TEST_KEY_ID === "string" ? env.RAZORPAY_TEST_KEY_ID.trim() : "";
  const testSecret = typeof env.RAZORPAY_TEST_KEY_SECRET === "string" ? env.RAZORPAY_TEST_KEY_SECRET.trim() : "";
  if (liveId && liveSecret) pairs.push([liveId, liveSecret]);
  if (testId && testSecret && !(liveId === testId && liveSecret === testSecret)) pairs.push([testId, testSecret]);
  return pairs;
}

export async function onRequestPost({ request, env }) {
<<<<<<< HEAD
  const razorpayPairs = [];
  const liveId = typeof env.RAZORPAY_KEY_ID === "string" ? env.RAZORPAY_KEY_ID.trim() : "";
  const liveSecret = typeof env.RAZORPAY_KEY_SECRET === "string" ? env.RAZORPAY_KEY_SECRET.trim() : "";
  const testId = typeof env.RAZORPAY_TEST_KEY_ID === "string" ? env.RAZORPAY_TEST_KEY_ID.trim() : "";
  const testSecret = typeof env.RAZORPAY_TEST_KEY_SECRET === "string" ? env.RAZORPAY_TEST_KEY_SECRET.trim() : "";
  if (liveId && liveSecret) razorpayPairs.push([liveId, liveSecret]);
  if (testId && testSecret && !(liveId === testId && liveSecret === testSecret)) razorpayPairs.push([testId, testSecret]);
  if (!razorpayPairs.length || !(env.DB || env.DB_STAGING)) {
=======
  const pairs = credentialPairs(env);
  if (!pairs.length || !(env.DB || env.DB_STAGING)) {
>>>>>>> origin/staging
    return json({ cancelled: false, error: "Payment services are not configured." }, 503);
  }
  let body;
  try { body = await request.json(); } catch { return json({ cancelled: false, error: "Invalid payment QR." }, 400); }
  const qrCodeId = body?.qrCodeId;
  if (typeof qrCodeId !== "string" || !/^qr_[A-Za-z0-9]+$/.test(qrCodeId)) {
    return json({ cancelled: false, error: "This payment QR is invalid." }, 400);
  }

<<<<<<< HEAD
  const [razorpayKeyId, razorpayKeySecret] = razorpayPairs[0];
  const authorization = "Basic " + btoa(razorpayKeyId + ":" + razorpayKeySecret);
=======
>>>>>>> origin/staging
  try {
    let qr = null;
    let authorization = null;
    for (const [keyId, keySecret] of pairs) {
      const auth = "Basic " + btoa(keyId + ":" + keySecret);
      const qrResponse = await fetch("https://api.razorpay.com/v1/payments/qr_codes/" + encodeURIComponent(qrCodeId), { headers: { Authorization: auth } });
      const candidate = await qrResponse.json().catch(() => null);
      if (qrResponse.ok && candidate?.type === "upi_qr") { qr = candidate; authorization = auth; break; }
    }
    if (!qr || !authorization) return json({ cancelled: false, error: "We couldn't identify this payment QR." }, 400);

    const orderRef = qr.notes?.order_ref;
    if (typeof orderRef !== "string") return json({ cancelled: false, error: "We couldn't identify this payment QR." }, 400);
    const storedOrder = await (env.DB || env.DB_STAGING).prepare("SELECT order_ref, status FROM orders WHERE order_ref = ? AND payment_method = 'upi'")
      .bind(orderRef)
      .first();
    if (!storedOrder) return json({ cancelled: false, error: "This QR is not attached to a Hickey order." }, 404);
    if (storedOrder.status === "paid") return json({ cancelled: false, paid: true, orderRef });
    if (storedOrder.status !== "pending") return json({ cancelled: true });

    const paymentsResponse = await fetch("https://api.razorpay.com/v1/payments/qr_codes/" + encodeURIComponent(qrCodeId) + "/payments?count=100", { headers: { Authorization: authorization } });
    const payments = await paymentsResponse.json().catch(() => null);
    const capturedPayment = (payments?.items || []).find((payment) =>
      payment.status === "captured" && payment.captured === true && payment.method === "upi" &&
      payment.amount === qr.payment_amount && payment.amount_refunded === 0
    );
    if (capturedPayment) {
      await (env.DB || env.DB_STAGING).prepare("UPDATE orders SET status = 'paid', razorpay_payment_id = ? WHERE order_ref = ? AND status = 'pending'")
        .bind(capturedPayment.id, orderRef)
        .run();
      return json({ cancelled: false, paid: true, orderRef });
    }

    if (!paymentsResponse.ok) return json({ cancelled: false, error: "We couldn't safely close this QR. Please try again." }, 502);
    if (qr.status === "active") {
      const closeResponse = await fetch("https://api.razorpay.com/v1/payments/qr_codes/" + encodeURIComponent(qrCodeId) + "/close", {
        method: "POST",
        headers: { Authorization: authorization, "Content-Type": "application/json" }
      });
      if (!closeResponse.ok) return json({ cancelled: false, error: "Razorpay couldn't close this QR. Please try again." }, 502);
    }
    await (env.DB || env.DB_STAGING).prepare("UPDATE orders SET status = 'cancelled' WHERE order_ref = ? AND status = 'pending'")
      .bind(orderRef)
      .run();
    return json({ cancelled: true });
  } catch {
    return json({ cancelled: false, error: "Payment service is temporarily unavailable." }, 502);
  }
}
