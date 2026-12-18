import { claimRateLimit, getAuthenticatedUser, requestIp, sameOriginRequest } from "../_auth.js";
import { CATALOG as catalog, FEATURED_PACK_DESIGNS, stickerUnitPrice } from "../_catalog.js";
import { computeInventory } from "../_inventory.js";

const soldOutProductIds = new Set(["kathor-clock", "cooks", "proxy-pass"]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()", "X-Frame-Options": "DENY", "Strict-Transport-Security": "max-age=31536000; includeSubDomains" }
  });
}

export async function onRequestPost({ request, env }) {
  if (!sameOriginRequest(request)) return json({ error: "Request origin could not be verified." }, 403);
  if (!(env.DB || env.DB_STAGING)) {
    return json({ error: "Order storage is not connected yet. Bind the Cloudflare D1 database before enabling checkout." }, 503);
  }
  let user;
  try { user = await getAuthenticatedUser(request, env); }
  catch { return json({ error: "Account storage is not ready. Apply migration 0004_customer_accounts.sql." }, 503); }
  if (!user) return json({ error: "Sign in before placing an order." }, 401);
  if (!(await claimRateLimit(env.DB || env.DB_STAGING, "create-order:user:" + user.id, 10, 3600))) {
    return json({ error: "Too many checkout attempts. Please try again later." }, 429);
  }
  const ip = requestIp(request);
  if (ip && !(await claimRateLimit(env.DB || env.DB_STAGING, "create-order:ip:" + ip, 20, 3600))) {
    return json({ error: "Too many checkout attempts from this network. Please try again later." }, 429);
  }

  const razorpayKeyId = (typeof env.RAZORPAY_KEY_ID === "string" && env.RAZORPAY_KEY_ID.trim()) ? env.RAZORPAY_KEY_ID.trim() : (typeof env.RAZORPAY_TEST_KEY_ID === "string" ? env.RAZORPAY_TEST_KEY_ID.trim() : "");
  const razorpayKeySecret = (typeof env.RAZORPAY_KEY_SECRET === "string" && env.RAZORPAY_KEY_SECRET.trim()) ? env.RAZORPAY_KEY_SECRET.trim() : (typeof env.RAZORPAY_TEST_KEY_SECRET === "string" ? env.RAZORPAY_TEST_KEY_SECRET.trim() : "");
  if (!razorpayKeyId || !razorpayKeySecret) {
    return json({ error: "Razorpay is not configured. Add a Key ID and encrypted Key Secret for this Cloudflare environment." }, 503);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid order details." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid order details." }, 400);
  }

  const customerName = (typeof body.customerName === "string" && body.customerName.trim()) ? body.customerName.trim() : (typeof user.name === "string" ? user.name.trim() : "");
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.replace(/[^+\d]/g, "") : "";
  if (customerName.length < 2 || customerName.length > 100 || address.length < 8 || address.length > 350 ||
      phone.replace(/\D/g, "").length < 10 || phone.length > 16) {
    return json({ error: "Please enter your name, a valid delivery address, and phone number." }, 400);
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 80) {
    return json({ error: "Your basket is empty or has too many line items." }, 400);
  }

  const { byId: stockById } = await computeInventory(env.DB || env.DB_STAGING);
  const lineItems = [];
  let singleStickerCount = 0;
  let totalRupees = 0;
  for (const item of body.items) {
    const product = catalog[item?.id];
    const quantity = Number(item?.quantity);
    if (!product || soldOutProductIds.has(item?.id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return json({ error: "One of the items in your basket is invalid." }, 400);
    }
    const stockInfo = stockById[item.id];
    if (stockInfo) {
      if (stockInfo.remaining <= 0) {
        return json({ error: "Sorry, " + product.name + " is sold out." }, 409);
      }
      if (quantity > stockInfo.remaining) {
        return json({ error: "Only " + stockInfo.remaining + " piece(s) of " + product.name + " left in stock." }, 409);
      }
    }
    if (product.category === "sticker") {
      singleStickerCount += quantity;
    } else {
      totalRupees += product.price * quantity;
    }
    lineItems.push({
      id: item.id,
      product,
      quantity,
      designs: FEATURED_PACK_DESIGNS[item.id]
    });
  }

  // Single stickers share one volume rate based on how many singles are in
  // the basket. Packs and keychains always use their own listed price and are
  // never folded into the single-sticker count.
  const singleStickerRate = stickerUnitPrice(singleStickerCount);
  const savedItems = lineItems.map(({ id, product, quantity, designs }) => {
    const isSingle = product.category === "sticker";
    const unitPrice = isSingle ? singleStickerRate : product.price;
    if (isSingle) totalRupees += unitPrice * quantity;
    const savedItem = { id, name: product.name, quantity, unitPrice };
    if (designs) savedItem.designs = designs;
    return savedItem;
  });

  const amount = totalRupees * 100;
  if (!Number.isSafeInteger(amount) || amount < 100) {
    return json({ error: "The order total must be at least ₹1.00." }, 400);
  }

  const receipt = "HK-" + crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
  const authorization = "Basic " + btoa(razorpayKeyId + ":" + razorpayKeySecret);
  let razorpayResponse;
  try {
    razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt,
        partial_payment: false,
        notes: { order_ref: receipt, customer_email: user.email }
      })
    });
  } catch {
    return json({ error: "Razorpay is temporarily unavailable. Please try again." }, 502);
  }

  const razorpayOrder = await razorpayResponse.json().catch(() => null);
  if (!razorpayResponse.ok) {
    const gatewayError = razorpayOrder?.error;
    const gatewayCode = typeof gatewayError?.code === "string" ? gatewayError.code.slice(0, 80) : "";
    const description = typeof gatewayError?.description === "string"
      ? gatewayError.description.replaceAll("\r", " ").replaceAll("\n", " ").trim().slice(0, 180)
      : "";
    if (razorpayResponse.status === 401 || razorpayResponse.status === 403) {
      return json({
        error: "Razorpay rejected the API credentials. Ensure RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_KEY_SECRET match and come from the same Razorpay account and mode.",
        gateway_status: razorpayResponse.status,
        gateway_code: gatewayCode || null
      }, 401);
    }
    return json({ error: description || "Razorpay could not create the payment order.", gateway_code: gatewayCode || null }, 500);
  }
  if (!razorpayOrder?.id || razorpayOrder.amount !== amount || razorpayOrder.currency !== "INR") {
    return json({ error: "Razorpay returned an invalid order. Please try again." }, 500);
  }

  let artworkJson = "";
  let artworkMessageId = "";
  if (lineItems.some(({ id }) => String(id).startsWith("custom-sticker-"))) {
    try {
      const db = env.DB || env.DB_STAGING;
      try { await db.prepare("ALTER TABLE orders ADD COLUMN artwork_json TEXT DEFAULT ''").run(); } catch (_) {}
      try { await db.prepare("ALTER TABLE orders ADD COLUMN artwork_message_id TEXT DEFAULT ''").run(); } catch (_) {}

      const collectFiles = (rows) => {
        const files = [];
        for (const row of rows || []) {
          try {
            const arr = JSON.parse(row.attachments || "[]");
            if (Array.isArray(arr)) for (const a of arr) {
              if (a && typeof a.dataUrl === "string" && a.dataUrl.startsWith("data:image/")) {
                files.push({ name: a.name, type: a.type, dataUrl: a.dataUrl, messageId: row.id });
              }
            }
          } catch (_) {}
        }
        return files.slice(0, 8);
      };

      const requestedId = typeof body.artworkMessageId === "string" ? body.artworkMessageId.trim().slice(0, 120) : "";
      if (requestedId) {
        // New flow: the browser supplies the exact upload id returned by /api/contact.
        // Only link it when it belongs to this signed-in customer (user or email match).
        const exact = await db.prepare(
          "SELECT id, attachments FROM customer_messages WHERE id = ? AND type = 'custom' AND attachments IS NOT NULL AND attachments <> '' " +
          "AND (user_id = ? OR (? <> '' AND LOWER(email) = LOWER(?)))"
        ).bind(requestedId, user.id, user.email || "", user.email || "").all();
        const files = collectFiles(exact.results || []);
        if (files.length) {
          artworkJson = JSON.stringify(files);
          artworkMessageId = requestedId;
        }
      }
      if (!artworkJson) {
        // Legacy orders/custom orders uploaded before this linkage existed.
        const res = await db.prepare(
          "SELECT id, attachments FROM customer_messages WHERE type = 'custom' AND attachments IS NOT NULL AND attachments <> '' " +
          "AND (user_id = ? OR (? <> '' AND LOWER(email) = LOWER(?))) " +
          "AND datetime(created_at) >= datetime('now', '-7 days') ORDER BY created_at DESC LIMIT 3"
        ).bind(user.id, user.email || "", user.email || "").all();
        const rows = res.results || [];
        const files = collectFiles(rows);
        if (files.length) {
          artworkJson = JSON.stringify(files);
          artworkMessageId = String(files[0].messageId || rows[0]?.id || "");
        }
      }
    } catch (_) {}
  }

  try {
    try { await (env.DB || env.DB_STAGING).prepare("ALTER TABLE orders ADD COLUMN artwork_message_id TEXT DEFAULT ''").run(); } catch (_) {}
    await (env.DB || env.DB_STAGING).prepare(
      "INSERT INTO orders (order_ref, items_json, amount_rupees, customer_name, customer_email, user_id, delivery_address, phone, payment_method, status, razorpay_order_id, artwork_json, artwork_message_id) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending', ?, ?, ?)"
    ).bind(
      receipt, JSON.stringify(savedItems), totalRupees, customerName, user.email, user.id,
      address, phone, razorpayOrder.id, artworkJson, artworkMessageId
    ).run();
  } catch {
    return json({ error: "The order could not be saved. Ensure migration 0004_customer_accounts.sql has been applied." }, 500);
  }

  return json({
    order_id: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    receipt,
    key_id: razorpayKeyId
  });
}
