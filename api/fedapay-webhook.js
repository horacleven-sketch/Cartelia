/* ============================================================
   Cartelia — Webhook FedaPay (preuve de paiement serveur)

   Vérifie la signature X-FEDAPAY-SIGNATURE puis enregistre
   les transactions approuvées dans Supabase.
   ============================================================ */

const crypto = require("crypto");

const SECRET_KEY = process.env.FEDAPAY_SECRET_KEY || "";
const WEBHOOK_SECRET = process.env.FEDAPAY_WEBHOOK_SECRET || "";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

function readRawBody(req) {
  if (req.body && Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (req.body && typeof req.body === "string") return Promise.resolve(Buffer.from(req.body));
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}

function verifySignature(raw, header, secret) {
  if (!header || !secret) return false;
  // FedaPay: X-FEDAPAY-SIGNATURE can be "t=timestamp,s=signature" or just a signature.
  const parts = String(header).split(",").map(s => s.trim());
  let ts = "";
  let sig = String(header).trim();
  for (const p of parts) {
    if (p.startsWith("t=")) ts = p.slice(2);
    if (p.startsWith("s=")) sig = p.slice(2);
    if (p.startsWith("v1=")) sig = p.slice(3);
  }
  const payload = ts ? `${ts}.${raw.toString("utf8")}` : raw.toString("utf8");
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  if (safeEqual(sig, expected)) return true;
  // Fallback: try raw body without timestamp prefix.
  const expectedRaw = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  return safeEqual(sig, expectedRaw);
}

async function sbFetch(path, options) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status} : ${text.slice(0, 250)}`);
  return text ? JSON.parse(text) : null;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Méthode non autorisée." });
  }

  if (!SECRET_KEY || !WEBHOOK_SECRET || !SUPABASE_URL || !SERVICE_KEY) {
    return res.status(503).json({ error: "Webhook FedaPay non configuré côté serveur." });
  }

  const header = req.headers["x-fedapay-signature"];
  if (!header) return res.status(400).json({ error: "Signature manquante." });

  let raw;
  let event;
  try {
    raw = await readRawBody(req);
    if (!verifySignature(raw, header, WEBHOOK_SECRET)) {
      return res.status(400).json({ error: "Signature invalide." });
    }
    event = JSON.parse(raw.toString("utf8"));
  } catch (err) {
    return res.status(400).json({ error: "Webhook invalide." });
  }

  try {
    const name = event.name || event.event || "";
    const entity = event.entity || event.object || event.data || {};
    const txId = String(entity.id || event.id || "");
    if (!txId) return res.status(200).json({ received: true, ignored: "no-id" });

    const row = {
      provider: "fedapay",
      transaction_id: txId,
      reference: entity.reference || null,
      status: entity.status || null,
      amount: entity.amount || null,
      currency: (entity.currency && entity.currency.iso) || entity.currency || "XOF",
      customer_email: (entity.customer && entity.customer.email) || null,
      event_name: name,
      metadata: entity.custom_metadata || entity.metadata || {},
      updated_at: new Date().toISOString()
    };

    await sbFetch("fedapay_payments", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(row)
    });

    return res.status(200).json({ received: true, id: txId, event: name });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur webhook." });
  }
};
