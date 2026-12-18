import { isAdminAuthorized } from "../../_security.js";
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()", "X-Frame-Options": "DENY", "Strict-Transport-Security": "max-age=31536000; includeSubDomains"
    }
  });
}


async function ensureOrderColumns(db) {
  const alters = [
    "ALTER TABLE orders ADD COLUMN customer_email TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN email_sent INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN email_sent_at TEXT",
    "ALTER TABLE orders ADD COLUMN email_body TEXT",
    "ALTER TABLE orders ADD COLUMN pending_followup_sent INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN pending_followup_sent_at TEXT",
    "ALTER TABLE orders ADD COLUMN delivered INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE orders ADD COLUMN delivered_at TEXT",
    "ALTER TABLE orders ADD COLUMN artwork_json TEXT DEFAULT ''",
    "ALTER TABLE orders ADD COLUMN artwork_message_id TEXT DEFAULT ''"
  ];
  for (const sql of alters) {
    try { await db.prepare(sql).run(); } catch (_) {}
  }
}

function parseFilters(url) {
  const category = url.searchParams.get("category") || "";
  const status = url.searchParams.get("status") || "";
  const delivery = url.searchParams.get("delivery") || "";
  const search = (url.searchParams.get("q") || "").trim().slice(0, 100);
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const validDate = (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (status && !["pending", "paid", "cancelled", "expired"].includes(status)) {
    throw new Error("Invalid status filter.");
  }
  if (delivery && !["delivered", "undelivered"].includes(delivery)) {
    throw new Error("Invalid delivery filter.");
  }
  if (!validDate(from) || !validDate(to)) throw new Error("Dates must use YYYY-MM-DD.");
  return { status, delivery, search, from, to, category };
}

function whereClause(filters) {
  const clauses = ["datetime(created_at) >= '2026-11-11 17:30:00'"];
  const bindings = [];
  if (filters.status) { clauses.push("status = ?"); bindings.push(filters.status); }
  if (filters.delivery === "delivered") { clauses.push("status = 'paid' AND COALESCE(delivered, 0) = 1"); }
  if (filters.delivery === "undelivered") { clauses.push("status = 'paid' AND COALESCE(delivered, 0) = 0"); }
  if (filters.from) { clauses.push("date(created_at) >= date(?)"); bindings.push(filters.from); }
  if (filters.to) { clauses.push("date(created_at) <= date(?)"); bindings.push(filters.to); }
  if (filters.category === "keychains") {
    clauses.push("items_json LIKE ?"); bindings.push('%"id":"kathor-clock"%');
  } else if (filters.category === "stickers") {
    clauses.push("items_json LIKE ?"); bindings.push('%"id":"stk-%');
  } else if (filters.category === "custom") {
    clauses.push("items_json LIKE ?"); bindings.push('%"id":"custom-sticker-%');
  }
  if (filters.search) {
    const term = "%" + filters.search + "%";
    clauses.push("(order_ref LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR phone LIKE ? OR delivery_address LIKE ?)");
    bindings.push(term, term, term, term, term);
  }
  return { sql: clauses.length ? " WHERE " + clauses.join(" AND ") : "", bindings };
}

function csvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[\\s]*[=+@\\-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

const KEYCHAIN_IDS = new Set([
  "kathor-clock", "pda", "submit-mode", "clock-it", "coke-paglu", "cooks",
  "proxy-pass", "baddie", "kathor-land", "nonchalant", "two-friends",
  "campus-cat-nap", "clinger-cat-club", "same-old-day"
]);

function orderCategories(itemsJson) {
  try {
    const items = JSON.parse(itemsJson || "[]");
    if (!Array.isArray(items)) return [];
    const cats = new Set();
    for (const item of items) {
      const id = String(item?.id || "");
      if (id.startsWith("custom-sticker-")) cats.add("custom");
      else if (KEYCHAIN_IDS.has(id)) cats.add("keychains");
      else if (id.startsWith("stk-")) cats.add("stickers");
    }
    return [...cats];
  } catch {
    return [];
  }
}

function itemSummary(itemsJson) {
  try {
    const items = JSON.parse(itemsJson || "[]");
    return Array.isArray(items)
      ? items.map((item) => [item.name || item.id || "Item", "×" + (Number(item.quantity) || 1)].join(" ")).join("; ")
      : "";
  } catch (err) {
    return "";
  }
}

export async function onRequestGet({ request, env }) {
  if (!isAdminAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  if (!(env.DB || env.DB_STAGING)) return json({ error: "The orders database is not connected." }, 503);

  let filters;
  try { filters = parseFilters(new URL(request.url)); }
  catch (error) { return json({ error: error.message }, 400); }

  const url = new URL(request.url);
  const { sql: where, bindings } = whereClause(filters);
  const format = url.searchParams.get("format");
  try {
    await ensureOrderColumns((env.DB || env.DB_STAGING));
    try {
      await (env.DB || env.DB_STAGING).prepare("DELETE FROM orders WHERE datetime(created_at) < '2026-11-11 17:30:00'").run();
    } catch (_) {}
    try {
      await (env.DB || env.DB_STAGING).prepare(
        "DELETE FROM orders WHERE LOWER(customer_name) LIKE '%chaitanya%' OR LOWER(customer_email) LIKE '%chaitanya%' " +
        "OR LOWER(customer_name) LIKE '%prabhu%' OR LOWER(customer_email) LIKE '%prabhu%' " +
        "OR REPLACE(phone, ' ', '') LIKE '%8707312125%' OR REPLACE(phone, ' ', '') LIKE '%8956442297%'"
      ).run();
    } catch (_) {}
    try {
      await (env.DB || env.DB_STAGING).prepare(
        "DELETE FROM orders WHERE LOWER(customer_name) LIKE '%chaitanya%' OR LOWER(customer_email) LIKE '%chaitanya%' " +
        "OR LOWER(customer_name) LIKE '%prabhu%' OR LOWER(customer_email) LIKE '%prabhu%' " +
        "OR REPLACE(phone, ' ', '') LIKE '%8707312125%' OR REPLACE(phone, ' ', '') LIKE '%8956442297%'"
      ).run();
    } catch (_) {}

    if (format === "csv") {
      const result = await (env.DB || env.DB_STAGING).prepare(
        "SELECT order_ref, created_at, customer_name, customer_email, phone, delivery_address, items_json, amount_rupees, status, delivered, delivered_at, razorpay_payment_id, email_sent, email_sent_at, email_body, artwork_json FROM orders" +
        where + " ORDER BY created_at DESC LIMIT 5000"
      ).bind(...bindings).all();
      const headers = ["Order reference", "Created at", "Customer", "Email ID", "Email confirmation sent", "Phone", "Delivery address", "Items", "Amount INR", "Status", "Delivery status", "Razorpay payment ID"];
      const rows = (result.results || []).map((order) => [
        order.order_ref, order.created_at, order.customer_name, order.customer_email,
        order.email_sent ? "Yes (" + (order.email_sent_at || "") + ")" : "No",
        order.phone, order.delivery_address, itemSummary(order.items_json), order.amount_rupees, order.status,
        order.status === "paid" ? (order.delivered ? "Delivered" + (order.delivered_at ? " (" + order.delivered_at + ")" : "") : "Yet to deliver") : "—",
        order.razorpay_payment_id
      ]);
      const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
      return new Response("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="hickey-orders.csv"',
          "Cache-Control": "no-store, private",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }

    const page = Math.max(1, Math.min(100000, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1));
    const pageSize = 100;
    const offset = (page - 1) * pageSize;
    const [countResult, listResult, summary, daily, paidItemsResult] = await Promise.all([
      (env.DB || env.DB_STAGING).prepare("SELECT COUNT(*) AS total FROM orders" + where).bind(...bindings).first(),
      (env.DB || env.DB_STAGING).prepare(
        "SELECT order_ref, created_at, customer_name, customer_email, phone, delivery_address, items_json, amount_rupees, status, COALESCE(delivered, 0) AS delivered, delivered_at, razorpay_payment_id, email_sent, email_sent_at, email_body, artwork_json, artwork_message_id, pending_followup_sent, pending_followup_sent_at FROM orders" +
        where + " ORDER BY created_at DESC LIMIT ? OFFSET ?"
      ).bind(...bindings, pageSize, offset).all(),
      (env.DB || env.DB_STAGING).prepare(
        "SELECT COUNT(*) AS total, " +
        "SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count, " +
        "SUM(CASE WHEN status = 'paid' AND COALESCE(delivered, 0) = 1 THEN 1 ELSE 0 END) AS delivered_count, " +
        "SUM(CASE WHEN status = 'paid' AND COALESCE(delivered, 0) = 0 THEN 1 ELSE 0 END) AS undelivered_count, " +
        "SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count, " +
        "SUM(CASE WHEN status = 'paid' THEN amount_rupees ELSE 0 END) AS paid_rupees " +
        "FROM orders WHERE datetime(created_at) >= '2026-11-11 17:30:00'"
      ).first(),
      (env.DB || env.DB_STAGING).prepare(
        "SELECT date(created_at) AS day, SUM(CASE WHEN status = 'paid' THEN amount_rupees ELSE 0 END) AS revenue, " +
        "SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_orders " +
        "FROM orders WHERE datetime(created_at) >= '2026-11-11 17:30:00' GROUP BY date(created_at) ORDER BY day"
      ).all(),
      (env.DB || env.DB_STAGING).prepare(
        "SELECT order_ref, customer_name, customer_email, items_json FROM orders " +
        "WHERE status = 'paid' AND datetime(created_at) >= '2026-11-11 17:30:00' ORDER BY created_at DESC"
      ).all()
    ]);

    const catalogNames = {
      "kathor-clock": "The Rohtak Clock",
      "pda": "PDA Tree",
      "submit-mode": "Spiderman",
      "clock-it": "Clock It",
      "coke-paglu": "Diet Coke Paglu",
      "cooks": "Cooked",
      "proxy-pass": "Claudey Proxy Mat Laga",
      "baddie": "The Baddie Club",
      "kathor-land": "Kathor Land",
      "nonchalant": "Non Chalant",
      "two-friends": "Couple Design",
      "campus-cat-nap": "CAT Whore",
      "clinger-cat-club": "Gingerrrrr",
      "same-old-day": "CAT checklist"
    };
    const designMap = new Map(
      Object.entries(catalogNames).map(([id, name]) => [id, { id, name, unitsOrdered: 0, buyersMap: new Map() }])
    );
    for (const row of paidItemsResult.results || []) {
      let parsed = [];
      try { parsed = JSON.parse(row.items_json || "[]"); } catch { parsed = []; }
      if (!Array.isArray(parsed)) continue;
      const buyerName = (row.customer_name || "").trim() || (row.customer_email || "").trim() || "Customer";
      for (const item of parsed) {
        if (!item) continue;
        const id = item.id || item.name || "unknown";
        const name = catalogNames[id] || item.name || id;
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (!designMap.has(id)) {
          designMap.set(id, { id, name, unitsOrdered: 0, buyersMap: new Map() });
        }
        const entry = designMap.get(id);
        entry.unitsOrdered += qty;
        entry.buyersMap.set(buyerName, (entry.buyersMap.get(buyerName) || 0) + qty);
      }
    }
    const manuallySoldOut = new Set(["kathor-clock", "cooks", "proxy-pass"]);
    const designBreakdown = Array.from(designMap.values())
      .map((entry) => {
        const isSoldOut = manuallySoldOut.has(entry.id);
        const remaining = isSoldOut ? 0 : Math.max(0, 10 - entry.unitsOrdered);
        return {
          id: entry.id,
          name: entry.name,
          unitsOrdered: entry.unitsOrdered,
          initialStock: 10,
          remaining,
          lowStock: !isSoldOut && remaining > 0 && remaining <= 5,
          soldOut: remaining === 0,
          buyers: Array.from(entry.buyersMap.entries()).map(([name, quantity]) => ({ name, quantity }))
        };
      })
      .sort((a, b) => b.unitsOrdered - a.unitsOrdered || a.name.localeCompare(b.name));

    const orders = (listResult.results || []).map((order) => {
      let artworkFiles = [];
      try {
        const parsed = JSON.parse(order.artwork_json || "[]");
        if (Array.isArray(parsed)) {
          artworkFiles = parsed.slice(0, 8).map((att) => ({
            name: typeof att?.name === "string" ? att.name : "custom-artwork.jpg",
            type: typeof att?.type === "string" ? att.type : "image/jpeg",
            messageId: typeof att?.messageId === "string" ? att.messageId : (order.artwork_message_id || "")
          }));
        }
      } catch (_) { artworkFiles = []; }
      const { artwork_json: _hiddenArtwork, ...publicOrder } = order;
      return {
        ...publicOrder,
        items: itemSummary(order.items_json),
        categories: orderCategories(order.items_json),
        artwork_files: artworkFiles,
        artwork_count: artworkFiles.length
      };
    });
    return json({
      orders,
      page,
      pageSize,
      totalFiltered: countResult?.total || 0,
      summary: {
        total: summary?.total || 0,
        paid: summary?.paid_count || 0,
        delivered: summary?.delivered_count || 0,
        undelivered: summary?.undelivered_count || 0,
        pending: summary?.pending_count || 0,
        revenueRupees: summary?.paid_rupees || 0
      },
      daily: daily.results || [],
      designBreakdown
    });
  } catch (err) {
    return json({ error: (err && err.message) ? err.message : "Could not load orders." }, 500);
  }
}

export async function onRequestPatch({ request, env }) {
  if (!isAdminAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  if (!(env.DB || env.DB_STAGING)) return json({ error: "The orders database is not connected." }, 503);

  let body;
  try { body = await request.json(); }
  catch (_) { return json({ error: "Invalid JSON body." }, 400); }

  const orderRef = typeof body?.orderRef === "string" ? body.orderRef.trim() : "";
  if (!orderRef || typeof body?.delivered !== "boolean") {
    return json({ error: "Provide orderRef and a boolean delivered status." }, 400);
  }

  try {
    await ensureOrderColumns((env.DB || env.DB_STAGING));
    const existing = await (env.DB || env.DB_STAGING).prepare(
      "SELECT order_ref, status FROM orders WHERE order_ref = ?"
    ).bind(orderRef).first();

    if (!existing) return json({ error: "Order not found." }, 404);
    if (existing.status !== "paid") {
      return json({ error: "Only paid orders can be marked as delivered." }, 400);
    }

    const deliveredVal = body.delivered ? 1 : 0;
    const deliveredAt = body.delivered ? new Date().toISOString() : null;
    await (env.DB || env.DB_STAGING).prepare(
      "UPDATE orders SET delivered = ?, delivered_at = ? WHERE order_ref = ?"
    ).bind(deliveredVal, deliveredAt, orderRef).run();

    const summary = await (env.DB || env.DB_STAGING).prepare(
      "SELECT " +
      "SUM(CASE WHEN status = 'paid' AND COALESCE(delivered, 0) = 1 THEN 1 ELSE 0 END) AS delivered_count, " +
      "SUM(CASE WHEN status = 'paid' AND COALESCE(delivered, 0) = 0 THEN 1 ELSE 0 END) AS undelivered_count " +
      "FROM orders WHERE datetime(created_at) >= '2026-11-11 17:30:00'"
    ).first();

    return json({
      ok: true,
      orderRef,
      delivered: Boolean(deliveredVal),
      deliveredAt,
      deliveredCount: summary?.delivered_count || 0,
      undeliveredCount: summary?.undelivered_count || 0
    });
  } catch (err) {
    return json({ error: (err && err.message) ? err.message : "Could not update delivery status." }, 500);
  }
}
