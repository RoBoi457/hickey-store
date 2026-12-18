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


export async function onRequestGet({ request, env }) {
  if (!isAdminAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  if (!(env.DB || env.DB_STAGING)) return json({ error: "Database not connected." }, 503);

  try {
    await (env.DB || env.DB_STAGING).prepare(
      "CREATE TABLE IF NOT EXISTS customer_messages (" +
      "id TEXT PRIMARY KEY, " +
      "user_id TEXT, " +
      "name TEXT NOT NULL DEFAULT '', " +
      "email TEXT NOT NULL DEFAULT '', " +
      "type TEXT NOT NULL DEFAULT 'suggestion', " +
      "message TEXT NOT NULL, " +
      "quantity TEXT DEFAULT '', " +
      "attachments TEXT DEFAULT '', " +
      "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
    ).run();

    try {
      await (env.DB || env.DB_STAGING).prepare("ALTER TABLE customer_messages ADD COLUMN attachments TEXT DEFAULT ''").run();
    } catch (_) {}
    try {
      await (env.DB || env.DB_STAGING).prepare("DELETE FROM customer_messages WHERE datetime(created_at) < '2026-11-11 17:30:00'").run();
    } catch (_) {}

    const result = await (env.DB || env.DB_STAGING).prepare(
      "SELECT id, user_id, name, email, type, message, quantity, attachments, created_at FROM customer_messages " +
      "WHERE datetime(created_at) >= '2026-11-11 17:30:00' " +
      "ORDER BY created_at DESC LIMIT 200"
    ).all();

    const messages = (result.results || []).map((msg) => {
      let attachments = [];
      try {
        const parsed = JSON.parse(msg.attachments || "[]");
        if (Array.isArray(parsed)) {
          attachments = parsed.slice(0, 4).map((att) => ({
            name: typeof att?.name === "string" ? att.name : "image.jpg",
            type: typeof att?.type === "string" ? att.type : "image/jpeg",
            messageId: msg.id
          }));
        }
      } catch (_) { attachments = []; }
      const { attachments: _hiddenAttachments, ...publicMsg } = msg;
      return { ...publicMsg, attachment_files: attachments, attachment_count: attachments.length };
    });
    return json({ messages });
  } catch (err) {
    return json({ error: "Could not load messages." }, 500);
  }
}
