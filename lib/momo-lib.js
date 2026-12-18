/* ============================================================
   Cartelia — Adaptateurs Mobile Money (MTN / Orange / Wave)

   Les statuts sont persistés dans `momo_payments` (Supabase).
   Chaque opérateur peut être configuré avec ses propres variables
   d’environnement dans .env.local / Vercel.
   ============================================================ */

const { randomUUID } = require("crypto");

/* ----------------------------- Commun ------------------------------ */

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const CURRENCY = process.env.MOMO_CURRENCY || "EUR";

function normalisePhone(phone) {
  return String(phone || "").replace(/[^\d+]/g, "").replace(/^00/, "+");
}

function normaliseStatus(status) {
  const s = String(status || "PENDING").toUpperCase();
  if (["SUCCESS", "SUCCESSFUL", "COMPLETED", "COMPLETE", "PAID"].includes(s)) return "SUCCESSFUL";
  if (["FAILED", "REJECTED", "CANCELLED", "CANCELED", "TIMEOUT", "EXPIRED"].includes(s)) return "FAILED";
  return "PENDING";
}

function supportedProviders() {
  return ["mtn", "orange", "wave"];
}

function configured(provider) {
  if (!SUPABASE_URL || !SERVICE_KEY) return false;
  if (provider === "orange") return Boolean(process.env.ORANGE_PAYMENT_URL && process.env.ORANGE_API_KEY);
  if (provider === "wave") return Boolean(process.env.WAVE_API_KEY && process.env.WAVE_PAYMENT_URL);
  return Boolean(
    process.env.MOMO_SUBSCRIPTION_KEY &&
    process.env.MOMO_API_USER &&
    process.env.MOMO_API_KEY
  );
}

/* ------------------------------ MTN -------------------------------- */

const MTN_BASE = (process.env.MOMO_BASE_URL || "https://sandbox.momodeveloper.mtn.com").replace(/\/$/, "");
const MTN_TOKEN_PATH = process.env.MOMO_TOKEN_PATH || "/collection/token/";
const MTN_SUB = process.env.MOMO_SUBSCRIPTION_KEY || "";
const MTN_USER = process.env.MOMO_API_USER || "";
const MTN_KEY = process.env.MOMO_API_KEY || "";
const MTN_ENV = process.env.MOMO_TARGET_ENVIRONMENT || "sandbox";
let tokenCache = { token: null, expiresAt: 0 };

async function mtnToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) return tokenCache.token;
  const basic = Buffer.from(`${MTN_USER}:${MTN_KEY}`).toString("base64");
  const response = await fetch(`${MTN_BASE}${MTN_TOKEN_PATH}`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Ocp-Apim-Subscription-Key": MTN_SUB,
      "Content-Type": "application/json"
    },
    body: "{}"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new Error(data.message || `Token MTN indisponible (${response.status}).`);
  }
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in || 3600) - 90) * 1000
  };
  return tokenCache.token;
}

async function mtnRequest({ amount, phone, externalId, callbackUrl, currency }) {
  const referenceId = randomUUID();
  const token = await mtnToken();
  const headers = {
    Authorization: `Bearer ${token}`,
    "X-Reference-Id": referenceId,
    "X-Target-Environment": MTN_ENV,
    "Ocp-Apim-Subscription-Key": MTN_SUB,
    "Content-Type": "application/json"
  };
  if (callbackUrl) headers["X-Callback-Url"] = callbackUrl;

  const response = await fetch(`${MTN_BASE}/collection/v1_0/requesttopay`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      amount: String(Number(amount).toFixed(2)),
      currency: currency || CURRENCY,
      externalId: String(externalId),
      payer: { partyIdType: "MSISDN", partyId: normalisePhone(phone) },
      payerMessage: "Cartelia - carte de voeux",
      payeeNote: `Commande ${externalId}`
    })
  });
  if (response.status !== 202) {
    const detail = await response.text();
    throw new Error(`MTN MoMo a refusé (${response.status}) : ${detail.slice(0, 200)}`);
  }
  return { referenceId, raw: { status: "PENDING" } };
}

async function mtnStatus(referenceId) {
  const token = await mtnToken();
  const response = await fetch(`${MTN_BASE}/collection/v1_0/requesttopay/${encodeURIComponent(referenceId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Target-Environment": MTN_ENV,
      "Ocp-Apim-Subscription-Key": MTN_SUB
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Statut MTN indisponible (${response.status}).`);
  return data;
}

/* ---------------------------- Orange ------------------------------- */

async function orangeRequest({ amount, phone, externalId, callbackUrl, currency }) {
  const url = process.env.ORANGE_PAYMENT_URL;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.ORANGE_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: String(Number(amount).toFixed(2)),
      currency: currency || CURRENCY,
      phone: normalisePhone(phone),
      externalId: String(externalId),
      callbackUrl: callbackUrl || ""
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Orange Money a refusé (${response.status}).`);
  const referenceId = data.referenceId || data.paymentReference || data.transactionId || externalId;
  return { referenceId, raw: data };
}

async function orangeStatus(referenceId) {
  const template = process.env.ORANGE_STATUS_URL_TEMPLATE || "";
  if (!template) throw new Error("ORANGE_STATUS_URL_TEMPLATE non configurée.");
  const url = template.replace("{referenceId}", encodeURIComponent(referenceId));
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.ORANGE_API_KEY}` }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Statut Orange indisponible (${response.status}).`);
  return data;
}

/* ------------------------------ Wave ------------------------------- */

async function waveRequest({ amount, phone, externalId, callbackUrl, currency }) {
  const url = process.env.WAVE_PAYMENT_URL || "https://api.wave.com/v1/payment/checkout/session";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WAVE_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: String(Number(amount).toFixed(2)),
      currency: currency || CURRENCY,
      client_reference: String(externalId),
      customer_msisdn: normalisePhone(phone),
      callback_url: callbackUrl || ""
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || `Wave a refusé (${response.status}).`);
  const referenceId = data.checkout_session_id || data.id || data.referenceId || externalId;
  return { referenceId, raw: data, checkoutUrl: data.checkout_url || data.session_url || null };
}

async function waveStatus(referenceId) {
  const template = process.env.WAVE_STATUS_URL_TEMPLATE || "https://api.wave.com/v1/payment/checkout/session/{referenceId}";
  const url = template.replace("{referenceId}", encodeURIComponent(referenceId));
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.WAVE_API_KEY}` }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Statut Wave indisponible (${response.status}).`);
  return data;
}

/* -------------------------- Routeur public -------------------------- */

async function requestToPay({ provider, amount, phone, externalId, callbackUrl, currency }) {
  const p = supportedProviders().includes(provider) ? provider : "mtn";
  if (p === "orange") return orangeRequest({ amount, phone, externalId, callbackUrl, currency });
  if (p === "wave") return waveRequest({ amount, phone, externalId, callbackUrl, currency });
  return mtnRequest({ amount, phone, externalId, callbackUrl, currency });
}

async function momoStatus(provider, referenceId) {
  const p = supportedProviders().includes(provider) ? provider : "mtn";
  const raw = p === "orange" ? await orangeStatus(referenceId) : p === "wave" ? await waveStatus(referenceId) : await mtnStatus(referenceId);
  return { ...raw, status: normaliseStatus(raw.status) };
}

/* ------------------------- Persistance Supabase -------------------- */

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
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
  if (!response.ok) throw new Error(`Supabase ${response.status} : ${String(text).slice(0, 200)}`);
  return data;
}

async function savePayment(row) {
  return sbFetch("momo_payments", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(row)
  });
}

async function getPayment(referenceId) {
  const rows = await sbFetch(`momo_payments?reference_id=eq.${encodeURIComponent(referenceId)}&select=*`);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function getPaymentByExternalId(externalId) {
  const rows = await sbFetch(`momo_payments?external_id=eq.${encodeURIComponent(externalId)}&select=*`);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function updatePayment(referenceId, patch) {
  return sbFetch(`momo_payments?reference_id=eq.${encodeURIComponent(referenceId)}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch)
  });
}

module.exports = {
  configured,
  supportedProviders,
  requestToPay,
  momoStatus,
  savePayment,
  getPayment,
  getPaymentByExternalId,
  updatePayment,
  normalisePhone,
  normaliseStatus,
  CURRENCY
};
