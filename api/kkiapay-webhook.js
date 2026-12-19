/* ============================================================
   Cartelia — Webhook KkiaPay

   Vérifie le secret x-kkiapay-secret et enregistre la preuve
   de paiement dans Supabase. Le retour navigateur ne fait pas foi.
   ============================================================ */

const { getPayment, upsertPayment } = require("../lib/momo-lib");

function getRawBody(req) {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  return JSON.stringify(req.body || {});
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method Not Allowed");

  try {
    const secret = process.env.KKIAPAY_SECRET || "";
    const headerSecret = req.headers["x-kkiapay-secret"] || "";
    if (!secret || headerSecret !== secret) {
      return res.status(401).send("Invalid signature");
    }

    const raw = getRawBody(req);
    const event = typeof req.body === "object" && !Buffer.isBuffer(req.body) ? req.body : JSON.parse(raw || "{}");

    const transactionId = String(event.transactionId || event.transaction_id || "");
    const status = event.isPaymentSucces ? "SUCCESS" : (event.event === "transaction.success" ? "SUCCESS" : "FAILED");
    const record = {
      reference_id: transactionId,
      provider: "kkiapay",
      order_id: `KK-${transactionId.slice(-12)}`,
      amount: Number(event.amount || 0),
      currency: "XOF",
      status,
      provider_transaction_id: transactionId,
      customer_phone: event.account || null,
      customer_email: null,
      raw: { ...event, receivedAt: new Date().toISOString() },
      updated_at: new Date().toISOString()
    };

    if (transactionId) {
      const existing = await getPayment(transactionId);
      if (!existing || String(existing.status).toUpperCase() !== "SUCCESSFUL" || status === "SUCCESS") {
        // normalise SUCCESSFUL pour fulfill-order
        record.status = status === "SUCCESS" ? "SUCCESSFUL" : status;
        await upsertPayment(record);
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Webhook error" });
  }
};
