export function razorpayCredentialPairs(env) {
  const pairs = [];
  const liveId = typeof env?.RAZORPAY_KEY_ID === "string" ? env.RAZORPAY_KEY_ID.trim() : "";
  const liveSecret = typeof env?.RAZORPAY_KEY_SECRET === "string" ? env.RAZORPAY_KEY_SECRET.trim() : "";
  const testId = typeof env?.RAZORPAY_TEST_KEY_ID === "string" ? env.RAZORPAY_TEST_KEY_ID.trim() : "";
  const testSecret = typeof env?.RAZORPAY_TEST_KEY_SECRET === "string" ? env.RAZORPAY_TEST_KEY_SECRET.trim() : "";
  if (liveId && liveSecret) pairs.push({ id: liveId, secret: liveSecret });
  if (testId && testSecret && !(liveId === testId && liveSecret === testSecret)) {
    pairs.push({ id: testId, secret: testSecret });
  }
  return pairs;
}

export function razorpayAuthorization(pair) {
  return "Basic " + btoa(pair.id + ":" + pair.secret);
}

export function isAdminAuthorized(request, env) {
  const expected = typeof env?.ADMIN_TOKEN === "string" ? env.ADMIN_TOKEN : "";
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

export function getDb(env) {
  return env?.DB || env?.DB_STAGING || null;
}

export async function verifyQrPayment(env, qrCodeId) {
  const pairs = razorpayCredentialPairs(env);
  for (const pair of pairs) {
    const authorization = razorpayAuthorization(pair);
    const [qrResponse, paymentsResponse] = await Promise.all([
      fetch("https://api.razorpay.com/v1/payments/qr_codes/" + encodeURIComponent(qrCodeId), { headers: { Authorization: authorization } }),
      fetch("https://api.razorpay.com/v1/payments/qr_codes/" + encodeURIComponent(qrCodeId) + "/payments?count=100", { headers: { Authorization: authorization } })
    ]);
    const [qr, paymentList] = await Promise.all([
      qrResponse.json().catch(() => null),
      paymentsResponse.json().catch(() => null)
    ]);
    if (qrResponse.ok && paymentsResponse.ok && qr?.type === "upi_qr") {
      return { qr, paymentList, authorization };
    }
  }
  return null;
}
