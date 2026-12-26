import { ensureAuthSchema } from "../../_auth.js";
import { isAdminAuthorized } from "../../_security.js";

const SUPPORT_EMAIL = "support.hickey@gmail.com";
const SUPPORT_CONTACTS = "Chaitanya Agarwal: +91 87073 12125 | Harjaap Singh: +91 70153 38429 | Naman Navlani: +91 87707 94490 | Prabhu Agrawal: +91 89564 42297 | Rohan Ranjit: +91 86608 50435 | support.hickey@gmail.com";
const SITE_URL = "https://www.gethickey.in/";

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

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function buildBroadcastEmail(name) {
  const displayName = name && name.trim() ? name.trim() : "there";
  const subject = "You're in a sticky situation!";
  const preview = "140+ new stickers across 8 categories, Stack & Save pricing, and custom stickers made from your own designs.";

  const text = [
    `Hey ${displayName},`,
    "",
    "Since you've already signed in to Hickey, we wanted to make sure you got this important heads-up before the best picks get wiped out:",
    "",
    "We just launched 140+ brand-new stickers across 8 categories — from campus inside jokes and brand parodies to music icons, Girlie Pop, and everything in between.",
    "",
    "Here's why you'll want to check back in right now:",
    "",
    "140+ New Designs, 8 Fresh Categories: Your laptop, water bottle, and phone case are due for an upgrade.",
    "Buy More, Save More (Stack & Save): Stickers start at ₹15, and when you stack 10 or more, the price drops to ₹10/piece — the bigger your stash, the more you save.",
    "Make It Yours (Custom Stickers): Got an inside joke, meme, or original artwork of your own? Send us your design and we'll turn it into a custom sticker made just for you.",
    "",
    `Explore the collection & grab yours before your favorites sell out: 👉 ${SITE_URL}`,
    "",
    "With love,",
    "Team Hickey",
    "gethickey.in",
    "",
    `Customer Support: ${SUPPORT_CONTACTS}`
  ].join("\n");

  const html = `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(preview)}</div>
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:580px;margin:0 auto;padding:28px 24px;color:#151d30;line-height:1.65;font-size:15px;background:#ffffff;">
  <p style="font-size:19px;font-weight:600;margin:0 0 16px;">Hey ${escapeHtml(displayName)},</p>
  <p style="margin:0 0 16px;">Since you've already signed in to Hickey, we wanted to make sure you got this important heads-up before the best picks get wiped out:</p>
  <p style="margin:0 0 20px;">We just launched <b>140+ brand-new stickers across 8 categories</b> — from campus inside jokes and brand parodies to music icons, Girlie Pop, and everything in between.</p>
  <p style="margin:0 0 12px;"><b>Here's why you'll want to check back in right now:</b></p>
  <div style="margin:0 0 22px;padding:18px 20px;background:#f4f6fa;border-radius:14px;border-left:4px solid #ef234c;">
    <p style="margin:0 0 12px;"><b>140+ New Designs, 8 Fresh Categories:</b> Your laptop, water bottle, and phone case are due for an upgrade.</p>
    <p style="margin:0 0 12px;"><b>Buy More, Save More (Stack &amp; Save):</b> Stickers start at ₹15, and when you stack 10 or more, the price drops to ₹10/piece — the bigger your stash, the more you save.</p>
    <p style="margin:0;"><b>Make It Yours (Custom Stickers):</b> Got an inside joke, meme, or original artwork of your own? Send us your design and we'll turn it into a custom sticker made just for you.</p>
  </div>
  <p style="margin:0 0 22px;">Explore the collection &amp; grab yours before your favorites sell out: 👉 <a href="${SITE_URL}" style="color:#d61f45;font-weight:700;text-decoration:none;">https://www.gethickey.in</a></p>
  <p style="margin:0 0 4px;">With love,<br><b>Team Hickey</b><br>gethickey.in</p>
  <hr style="border:none;border-top:1px solid #e8ecf2;margin:22px 0 14px;">
  <p style="font-size:12.5px;color:#767d8a;margin:0;">Customer Support: ${escapeHtml(SUPPORT_CONTACTS)}</p>
</div>`;

  return { subject, preview, text, html };
}

async function sendBroadcast(env, recipient, name, from) {
  const resendKey = typeof env.RESEND_API_KEY === "string" ? env.RESEND_API_KEY.trim() : "";
  if (!resendKey) throw new Error("RESEND_API_KEY is not configured.");
  const email = buildBroadcastEmail(name);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [recipient],
      reply_to: SUPPORT_EMAIL,
      subject: email.subject,
      text: email.text,
      html: email.html,
      headers: { "X-Entity-Ref-ID": "hickey-launch-broadcast-2026-12" }
    })
  });
  if (!response.ok) {
    throw new Error("Email provider returned HTTP " + response.status + ".");
  }
}

export async function onRequestPost({ request, env }) {
  if (!isAdminAuthorized(request, env)) return json({ error: "Admin access required." }, 401);
  if (!(env.DB || env.DB_STAGING)) return json({ error: "The account database is not connected." }, 503);

  let body = {};
  try { body = await request.json(); } catch (_) {}
  const dryRun = body?.dryRun === true;
  const limit = Math.max(1, Math.min(5000, Number(body?.limit) || 5000));
  const offset = Math.max(0, Number(body?.offset) || 0);
  const onlyEmail = typeof body?.testEmail === "string" && body.testEmail.includes("@") ? body.testEmail.trim().toLowerCase() : "";

  try {
    await ensureAuthSchema(env);
    const db = env.DB || env.DB_STAGING;
    const where = onlyEmail ? "WHERE LOWER(email) = ?" : "WHERE email LIKE '%@%'";
    const users = await db.prepare(
      "SELECT email, name FROM users " + where + " ORDER BY created_at ASC LIMIT ? OFFSET ?"
    ).bind(...(onlyEmail ? [onlyEmail] : []), limit, offset).all();

    const rows = users.results || [];
    if (dryRun) {
      return json({ ok: true, dryRun: true, eligible: rows.length, sample: rows.slice(0, 5).map((u) => u.email) });
    }

    const from = typeof env.RESEND_FROM_EMAIL === "string" && env.RESEND_FROM_EMAIL.trim()
      ? env.RESEND_FROM_EMAIL.trim()
      : "Team Hickey <support@gethickey.in>";

    let sentCount = 0;
    const errors = [];
    for (const user of rows) {
      try {
        await sendBroadcast(env, user.email, user.name || "", from);
        sentCount += 1;
      } catch (error) {
        if (errors.length < 20) errors.push(user.email + ": " + (error?.message || "Could not send email."));
      }
    }
    return json({ ok: true, eligible: rows.length, sentCount, errors });
  } catch (error) {
    return json({ error: error?.message || "Could not send broadcast." }, 500);
  }
}
