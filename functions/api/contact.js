import { claimRateLimit, ensureAuthSchema, getAuthenticatedUser, jsonResponse, normalizeEmail, requestIp, sameOriginRequest } from "../_auth.js";

export async function onRequestPost({ request, env }) {
  if (!sameOriginRequest(request)) return jsonResponse({ error: "Request origin could not be verified." }, 403);
  if (!(env.DB || env.DB_STAGING)) return jsonResponse({ error: "Feedback storage is not connected." }, 503);

  let body;
  try {
    if (Number(request.headers.get("Content-Length") || 0) > 3200000) return jsonResponse({ error: "Request is too large." }, 413);
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Please enter your message." }, 400);
  }

  const ip = requestIp(request);
  if (ip && !(await claimRateLimit(env.DB || env.DB_STAGING, "contact:" + ip, 10, 3600))) {
    return jsonResponse({ error: "Too many messages from this network. Please try again later." }, 429);
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length < 3 || message.length > 3000) {
    return jsonResponse({ error: "Please enter a message between 3 and 3000 characters." }, 400);
  }

  const user = await getAuthenticatedUser(request, env).catch(() => null);
  const name = (typeof body?.name === "string" && body.name.trim())
    ? body.name.trim().slice(0, 100)
    : (user?.name || "");
  const email = (typeof body?.email === "string" && body.email.trim())
    ? normalizeEmail(body.email).slice(0, 254)
    : (user?.email || "");
  const type = typeof body?.type === "string" ? body.type.slice(0, 40) : "suggestion";
  const quantity = typeof body?.quantity === "string" ? body.quantity.trim().slice(0, 50) : "";
  const context = ["stickers", "keychains"].includes(body?.context) ? body.context : "";
  const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
  const attachments = (Array.isArray(body?.attachments) ? body.attachments : [])
    .slice(0, 4)
    .filter((a) => a && typeof a.dataUrl === "string" && a.dataUrl.length <= 1800000 &&
      /^data:(image\/(?:jpeg|png|webp));base64,[a-z0-9+/=\s]+$/i.test(a.dataUrl) &&
      allowedImageTypes.has(String(a.type || "").toLowerCase()))
    .map((a) => {
      const mime = a.dataUrl.slice(5, a.dataUrl.indexOf(";")).toLowerCase();
      return {
        name: typeof a.name === "string" ? a.name.slice(0, 100) : "image.jpg",
        type: mime,
        dataUrl: a.dataUrl
      };
    });
  const storedMessage = context ? `${message}\n[via ${context} custom]` : message;

  try {
    await ensureAuthSchema(env);
    try {
      await (env.DB || env.DB_STAGING).prepare("ALTER TABLE customer_messages ADD COLUMN attachments TEXT DEFAULT ''").run();
    } catch (_) {}
    const id = "msg_" + crypto.randomUUID();
    await (env.DB || env.DB_STAGING).prepare(
      "INSERT INTO customer_messages (id, user_id, name, email, type, message, quantity, attachments) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, user?.id || null, name, email, type, storedMessage, quantity, attachments.length ? JSON.stringify(attachments) : "").run();

    return jsonResponse({ ok: true, id, messageId: id, message: "Thank you! Your note has been received directly by our team." });
  } catch (err) {
    return jsonResponse({ error: "Could not save your message right now. Please try again." }, 500);
  }
}
