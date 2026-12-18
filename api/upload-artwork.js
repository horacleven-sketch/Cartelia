/* ============================================================
   Cartelia — Upload du visuel d’impression vers Supabase Storage

   Le fichier doit être accessible publiquement en HTTPS pour que
   Gelato puisse le télécharger lors de la création de la commande.

   Variables d’environnement :
     SUPABASE_URL = https://xxxx.supabase.co
     SUPABASE_SERVICE_ROLE_KEY = cle-service-role
     SUPABASE_BUCKET = cartelia-artwork  (optionnel)
   ============================================================ */

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const BUCKET = process.env.SUPABASE_BUCKET || "cartelia-artwork";

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });

  if (!SUPABASE_URL || !SERVICE_KEY) {
    return res.status(503).json({ error: "Stockage d’images non configuré (SUPABASE_URL / SERVICE_ROLE_KEY)." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const match = String(body.image || "").match(/^data:image\/(png|jpeg);base64,(.+)$/);
    if (!match) return res.status(400).json({ error: "Image invalide (PNG ou JPEG attendu)." });

    const mime = match[1] === "png" ? "image/png" : "image/jpeg";
    const ext = match[1] === "png" ? "png" : "jpg";
    const buffer = Buffer.from(match[2], "base64");

    if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
      return res.status(400).json({ error: "Taille d’image invalide (8 Mo maximum)." });
    }

    const safeName = String(body.filename || "carte")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "carte";
    const path = `${Date.now()}-${safeName}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const upload = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": mime,
        "x-upsert": "true"
      },
      body: buffer
    });

    if (!upload.ok) {
      const detail = await upload.text();
      return res.status(502).json({ error: "Échec de l’upload vers Supabase Storage.", detail: detail.slice(0, 300) });
    }

    const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
    return res.status(200).json({ url, path, bytes: buffer.length });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur d’upload." });
  }
};
