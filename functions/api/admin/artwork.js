import { getDb, isAdminAuthorized } from "../../_security.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
      "X-Frame-Options": "DENY",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains"
    }
  });
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// The admin session token lives only in the admin page. Browsers cannot send
// that Authorization header on a plain <img> or <a> navigation, so the desk
// fetches this endpoint with its existing authenticated request() helper and
// turns the response into a blob URL. This is intentionally not a raw dataURL:
// browsers frequently refuse to navigate to target=_blank data:image links,
// which made otherwise-valid uploads appear undownloadable.
export async function onRequestGet({ request, env }) {
  if (!isAdminAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  const db = getDb(env);
  if (!db) return json({ error: "Database not connected." }, 503);

  const url = new URL(request.url);
  const messageId = (url.searchParams.get("messageId") || "").trim().slice(0, 120);
  const orderRef = (url.searchParams.get("orderRef") || "").trim().slice(0, 80);
  const index = Number.parseInt(url.searchParams.get("i") || "0", 10);
  if ((!messageId && !orderRef) || !Number.isInteger(index) || index < 0 || index > 7) {
    return json({ error: "A message and artwork index are required." }, 400);
  }

  let attachmentsText = "";
  let rawName = "custom-artwork.jpg";
  try {
    if (messageId) {
      const row = await db.prepare("SELECT attachments FROM customer_messages WHERE id = ?")
        .bind(messageId).first();
      attachmentsText = row?.attachments || "";
      rawName = "custom-artwork-" + messageId.slice(-8) + ".jpg";
    } else {
      const row = await db.prepare("SELECT artwork_json FROM orders WHERE order_ref = ? AND artwork_json IS NOT NULL AND artwork_json <> ''")
        .bind(orderRef).first();
      attachmentsText = row?.artwork_json || "";
      rawName = "custom-artwork-" + orderRef + ".jpg";
    }
  } catch (_) {
    return json({ error: "Could not load artwork." }, 500);
  }

  let attachment;
  try {
    const attachments = JSON.parse(attachmentsText || "[]");
    attachment = Array.isArray(attachments) ? attachments[index] : null;
  } catch (_) {
    attachment = null;
  }
  const dataUrl = typeof attachment?.dataUrl === "string" ? attachment.dataUrl : "";
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!match) return json({ error: "Artwork not found." }, 404);

  let bytes;
  try {
    bytes = base64ToBytes(match[2].replace(/\s/g, ""));
  } catch (_) {
    return json({ error: "Artwork could not be read." }, 500);
  }

  const safeName = String(attachment?.name || rawName)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/^\.+/, "")
    .slice(0, 100) || rawName;
  const disposition = `${url.searchParams.get("download") === "1" ? "attachment" : "inline"}; filename="${safeName.replace(/"/g, "")}"`;

  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": match[1].toLowerCase(),
      "Content-Length": String(bytes.length),
      "Content-Disposition": disposition,
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
      "X-Frame-Options": "DENY",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains"
    }
  });
}
