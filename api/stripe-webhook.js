/* ============================================================
   Cartelia — Webhook Stripe (preuve de paiement serveur)

   Vérifie la signature avec STRIPE_WEBHOOK_SECRET puis enregistre
   les sessions payées dans Supabase. Le retour navigateur ?paid=1
   n’est jamais considéré comme une preuve.

   Événements écoutés :
     checkout.session.completed
     checkout.session.async_payment_succeeded
     checkout.session.expired
     charge.refunded
   ============================================================ */

const Stripe = require("stripe");

const SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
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

function sessionRow(session, eventType) {
  return {
    session_id: session.id,
    payment_intent: typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent && session.payment_intent.id) || null,
    mode: session.mode || "payment",
    payment_status: session.payment_status || null,
    status: session.status || null,
    amount_total: session.amount_total || 0,
    currency: session.currency || "eur",
    customer_email: session.customer_email || null,
    event_type: eventType,
    metadata: session.metadata || {},
    updated_at: new Date().toISOString()
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Méthode non autorisée." });
  }

  if (!SECRET_KEY || !WEBHOOK_SECRET || !SUPABASE_URL || !SERVICE_KEY) {
    return res.status(503).json({ error: "Webhook Stripe non configuré côté serveur." });
  }

  const signature = req.headers["stripe-signature"];
  if (!signature) return res.status(400).json({ error: "Signature manquante." });

  let event;
  try {
    const raw = await readRawBody(req);
    const stripe = new Stripe(SECRET_KEY);
    event = stripe.webhooks.constructEvent(raw, signature, WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ error: "Signature invalide." });
  }

  try {
    const type = event.type;

    if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
      const session = event.data.object;
      await sbFetch("stripe_payments", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(sessionRow(session, type))
      });
      return res.status(200).json({ received: true, saved: session.id });
    }

    if (type === "checkout.session.expired") {
      const session = event.data.object;
      await sbFetch("stripe_payments", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(sessionRow(session, type))
      });
      return res.status(200).json({ received: true, expired: session.id });
    }

    if (type === "charge.refunded") {
      const charge = event.data.object;
      const paymentIntent = typeof charge.payment_intent === "string"
        ? charge.payment_intent
        : (charge.payment_intent && charge.payment_intent.id) || null;
      if (!paymentIntent) return res.status(200).json({ received: true, skipped: true });
      await sbFetch(`stripe_payments?payment_intent=eq.${encodeURIComponent(paymentIntent)}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ refunded: true, updated_at: new Date().toISOString() })
      });
      return res.status(200).json({ received: true, refunded: paymentIntent });
    }

    return res.status(200).json({ received: true, ignored: type });
  } catch (err) {
    // Non-2xx : Stripe renvoie l’événement, ce qui évite de perdre un paiement.
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur webhook." });
  }
};
