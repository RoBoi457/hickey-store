import { deleteUserByEmail } from "../../_auth.js";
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


export async function onRequestPost({ request, env }) {
  if (!isAdminAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  const db = env.DB || env.DB_STAGING;
  if (!db) return json({ error: "Database not connected." }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!email) return json({ error: "email is required." }, 400);
  try {
    const deleted = await deleteUserByEmail(db, email);
    return json({ ok: true, deleted, email });
  } catch {
    return json({ error: "Could not delete account." }, 500);
  }
}
