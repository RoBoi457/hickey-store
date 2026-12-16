import { getAuthenticatedUser, sameOriginRequest } from "../_auth.js";
import { razorpayCredentialPairs, verifyQrPayment } from "../_security.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()", "X-Frame-Options": "DENY", "Strict-Transport-Security": "max-age=31536000; includeSubDomains" }
  });
}

export async function onRequestPost({ request, env }) {
  if (!sameOriginRequest(request)) return json({ cancelled: false, error: "Request origin could not be verified." }, 403);
  if (!(env.DB || env.DB_STAGING)) {
    return json({ cancelled: false, error: "Payment services are not configured." }, 503);
  }
  let user;
  try { user = await getAuthenticatedUser(request, env); }
  catch { return json({ cancelled: false, error: "Account storage is not ready. Apply migration 0004_customer_accounts.sql." }, 503); }
  if (!user) return json({ cancelled: false, error: "Sign in to cancel this payment." }, 401);
  const pairs = razorpayCredentialPairs(env);
  if (!pairs.length) {
    return json({ cancelled: false, error: "Payment services are not configured." }, 503);
  }
  let body;
  try { body = await request.json(); } catch { return json({ cancelled: false, error: "Invalid payment QR." }, 400); }
  const qrCodeId = body?.qrCodeId;
  if (typeof qrCodeId !== "string" || !/^qr_[A-Za-z0-9]+$/.test(qrCodeId)) {
    return json({ cancelled: false, error: "This payment QR is invalid." }, 400);
  }

  try {
    const found = await verifyQrPayment(env, qrCodeId);
    if (!found) return json({ cancelled: false, error: "We couldn't identify this payment QR." }, 400);
    const { qr, authorization } = found;

    const orderRef = qr.notes?.order_ref;
    if (typeof orderRef !== "string") return json({ cancelled: false, error: "We couldn't identify this payment QR." }, 400);
    const storedOrder = await (env.DB || env.DB_STAGING).prepare("SELECT order_ref, status, user_id FROM orders WHERE order_ref = ? AND payment_method = 'upi'")
      .bind(orderRef)
      .first();
    if (storedOrder && storedOrder.user_id && storedOrder.user_id !== user.id) {
      return json({ cancelled: false, error: "This order belongs to a different account." }, 403);
    }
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
