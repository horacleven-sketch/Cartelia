/* ============================================================
   Cartelia — logique du prototype MVP (sans dépendance)
   ============================================================ */
(function () {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const CONFIG = window.CARTELIA_CONFIG || {};
  const paymentEnabled = () => Boolean(String(CONFIG.checkoutEndpoint || "").trim());

  function money(n) {
    const currency = (CONFIG.currency || "XOF").toUpperCase();
    if (currency === "XOF") return Math.round(n).toLocaleString("fr-FR") + " F CFA";
    return Number(n).toFixed(2).replace(".", ",") + " €";
  }

  /* ------------------------------- Données ------------------------------- */

  const OCCASIONS = [
    {
      id: "noel", icon: "🎄", label: "Noël", hint: "Flocons & lumières chaleureuses",
      title: "Joyeux Noël", message: "Que cette période vous apporte joie, chaleur et de beaux moments partagés.",
      signature: "Avec toute mon affection", bg: "#0f3d3e", accent: "#e6b85c", text: "#fffaf0", motif: "snow"
    },
    {
      id: "nouvel-an", icon: "🎆", label: "Nouvel an", hint: "Feux d’artifice & promesses",
      title: "Bonne année 2027", message: "Une nouvelle année, de nouvelles idées, et beaucoup de bonheur à venir.",
      signature: "Meilleurs vœux", bg: "#16264a", accent: "#ffd166", text: "#ffffff", motif: "fireworks"
    },
    {
      id: "mariage", icon: "💍", label: "Mariage", hint: "Élégance & alliances",
      title: "Félicitations", message: "Qu’une vie remplie d’amour et de complicité s’ouvre à vous deux.",
      signature: "De tout cœur", bg: "#f7efe4", accent: "#b8912f", text: "#3c2f2f", motif: "rings"
    },
    {
      id: "anniversaire", icon: "🎂", label: "Anniversaire", hint: "Ballons & confettis",
      title: "Joyeux anniversaire", message: "Encore une année pour rêver grand, rire fort et savourer chaque instant.",
      signature: "Avec une pensée spéciale", bg: "#5b2c57", accent: "#ffd166", text: "#fff8f0", motif: "balloons"
    },
    {
      id: "naissance", icon: "🍼", label: "Naissance", hint: "Douceur & petites étoiles",
      title: "Bienvenue au monde", message: "Quel bonheur d’accueillir ce petit être. Plein de tendresse à la famille.",
      signature: "Avec amour", bg: "#cfe3e0", accent: "#d9a441", text: "#214344", motif: "stars"
    },
    {
      id: "remerciement", icon: "🙏", label: "Remerciements", hint: "Feuilles & gratitude",
      title: "Merci", message: "Merci pour votre générosité et votre présence. Cela compte beaucoup pour moi.",
      signature: "Reconnaissant(e)", bg: "#2f5d50", accent: "#f0c987", text: "#fdf8ec", motif: "leaves"
    },
    {
      id: "saint-valentin", icon: "❤️", label: "Saint-Valentin", hint: "Cœurs & déclarations",
      title: "Je t’aime", message: "Merci d’être ma plus belle idée. Je te choisis encore et toujours.",
      signature: "Pour toujours", bg: "#6e2338", accent: "#ffb3b3", text: "#fff5f5", motif: "hearts"
    },
    {
      id: "fetes", icon: "🏮", label: "Fêtes & événements", hint: "Lanternes & célébrations",
      title: "C’est l’heure de fêter !", message: "Une belle occasion de se retrouver, de célébrer et de créer des souvenirs.",
      signature: "À très vite", bg: "#8a3b2e", accent: "#f2c14e", text: "#fff6e6", motif: "lanterns"
    }
  ];

  const TEMPLATES = [
    { id: "auto", name: "Occasion", motif: "auto" },
    { id: "flakes", name: "Flocons", motif: "snow" },
    { id: "lights", name: "Guirlande", motif: "lights" },
    { id: "hearts", name: "Cœurs", motif: "hearts" },
    { id: "confetti", name: "Confettis", motif: "confetti" },
    { id: "frame", name: "Cadre doré", motif: "frame" }
  ];

  const PRICES = { digital: 2000, print: 3000, subscription: 350000 }; // XOF

  /* ------------------------------ État ---------------------------------- */

  const defaultDesign = () => {
    const o = OCCASIONS[0];
    return {
      occasion: o.id, template: "auto", title: o.title, message: o.message,
      signature: o.signature, bg: o.bg, accent: o.accent, text: o.text,
      font: "elegant", photo: null
    };
  };

  let storedCart = [];
  try { storedCart = JSON.parse(localStorage.getItem("cartelia_cart") || "[]"); } catch (_) { storedCart = []; }

  const state = {
    design: defaultDesign(),
    cart: Array.isArray(storedCart) ? storedCart : [],
    bizContacts: []
  };

  let photoImage = null;
  let bizLogoImage = null;

  /* ---------------------------- Utilitaires ----------------------------- */

  function hexToRgb(hex) {
    const h = String(hex).replace("#", "");
    const full = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return { r: 15, g: 61, b: 62 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
  }

  function shade(hex, amount) {
    const c = hexToRgb(hex);
    const target = amount < 0 ? 0 : 255;
    const p = Math.abs(amount);
    return `rgb(${Math.round(c.r + (target - c.r) * p)}, ${Math.round(c.g + (target - c.g) * p)}, ${Math.round(c.b + (target - c.b) * p)})`;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines, align) {
    ctx.textAlign = align;
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
      else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      kept[maxLines - 1] = kept[maxLines - 1].replace(/\s+\S*$/, "") + "…";
      lines.length = 0;
      lines.push(...kept);
    }
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
    return y + lines.length * lineHeight;
  }

  function drawHeart(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.bezierCurveTo(-90, -30, -52, -92, 0, -48);
    ctx.bezierCurveTo(52, -92, 90, -30, 0, 28);
    ctx.closePath();
    ctx.fillStyle = rgba(color, alpha == null ? 1 : alpha);
    ctx.fill();
    ctx.restore();
  }

  function drawMotif(ctx, W, H, motif, accent, textColor) {
    const rnd = mulberry32(2027 + motif.length * 97);
    ctx.save();

    if (motif === "snow") {
      ctx.strokeStyle = rgba(textColor, 0.28);
      ctx.fillStyle = rgba(textColor, 0.35);
      for (let i = 0; i < 46; i++) {
        const x = rnd() * W, y = rnd() * H, r = 4 + rnd() * 9;
        ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 6; a++) {
          const ang = (Math.PI / 3) * a;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(ang) * r, y - Math.sin(ang) * r);
          ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
          ctx.stroke();
        }
      }
    } else if (motif === "fireworks") {
      for (let b = 0; b < 5; b++) {
        const cx = 130 + rnd() * (W - 260), cy = 100 + rnd() * (H - 320);
        const color = b % 2 ? accent : textColor;
        ctx.strokeStyle = rgba(color, 0.3);
        ctx.lineWidth = 2;
        for (let i = 0; i < 26; i++) {
          const ang = (Math.PI * 2 * i) / 26, len = 45 + rnd() * 80;
          ctx.beginPath(); ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
          ctx.stroke();
          ctx.fillStyle = rgba(color, 0.45);
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (motif === "rings") {
      ctx.strokeStyle = rgba(accent, 0.5); ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(W * 0.18, H * 0.2, 70, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(W * 0.27, H * 0.24, 70, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba(textColor, 0.22); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(W * 0.82, H * 0.82, 95, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        drawHeart(ctx, W * 0.82 + Math.cos(ang) * 120, H * 0.82 + Math.sin(ang) * 120, 16, accent, 0.4);
      }
    } else if (motif === "balloons") {
      const colors = [accent, textColor, "#ff8fa3", "#9ad7c4"];
      for (let i = 0; i < 14; i++) {
        const x = 60 + rnd() * (W - 120), y = 60 + rnd() * (H - 160);
        ctx.fillStyle = rgba(colors[i % colors.length], 0.28);
        ctx.beginPath(); ctx.ellipse(x, y, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(textColor, 0.2); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.quadraticCurveTo(x + 12, y + 70, x - 6, y + 100); ctx.stroke();
      }
    } else if (motif === "stars") {
      for (let i = 0; i < 34; i++) {
        const x = rnd() * W, y = rnd() * H, s = 5 + rnd() * 10;
        ctx.fillStyle = rgba(i % 3 ? accent : textColor, 0.4);
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const ang = (Math.PI / 4) * p - Math.PI / 2;
          const rad = p % 2 ? s * 0.4 : s;
          const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
          p ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
    } else if (motif === "leaves") {
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W, y = rnd() * H, s = 14 + rnd() * 20;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = rgba(i % 2 ? accent : textColor, 0.22);
        ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(accent, 0.3); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
        ctx.restore();
      }
    } else if (motif === "hearts") {
      for (let i = 0; i < 24; i++) {
        drawHeart(ctx, 50 + rnd() * (W - 100), 50 + rnd() * (H - 100), 12 + rnd() * 20, i % 2 ? accent : textColor, 0.22);
      }
    } else if (motif === "lanterns") {
      for (let i = 0; i < 12; i++) {
        const x = 50 + rnd() * (W - 100), y = 50 + rnd() * (H - 140);
        ctx.fillStyle = rgba(accent, 0.3);
        roundRect(ctx, x, y, 44, 58, 20); ctx.fill();
        ctx.strokeStyle = rgba(textColor, 0.22); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 22, y - 30); ctx.lineTo(x + 22, y); ctx.stroke();
      }
    } else if (motif === "lights") {
      ctx.strokeStyle = rgba(textColor, 0.25); ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const y = 80 + Math.sin(x / 70) * 28;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      for (let x = 20; x < W; x += 52) {
        const y = 80 + Math.sin(x / 70) * 28;
        ctx.fillStyle = rgba(accent, 0.65);
        ctx.beginPath(); ctx.arc(x, y + 8, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (motif === "confetti") {
      const colors = [accent, textColor, "#ff8fa3", "#8ec7bd"];
      for (let i = 0; i < 70; i++) {
        ctx.save(); ctx.translate(rnd() * W, rnd() * H); ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = rgba(colors[i % colors.length], 0.3);
        ctx.fillRect(-5, -3, 10, 6); ctx.restore();
      }
    } else if (motif === "frame") {
      ctx.strokeStyle = rgba(accent, 0.55); ctx.lineWidth = 4;
      roundRect(ctx, 34, 34, W - 68, H - 68, 24); ctx.stroke();
      ctx.strokeStyle = rgba(accent, 0.25); ctx.lineWidth = 2;
      roundRect(ctx, 48, 48, W - 96, H - 96, 18); ctx.stroke();
      ctx.fillStyle = rgba(accent, 0.5);
      [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      ctx.fillStyle = rgba(accent, 0.4);
      [[90, 90], [W - 90, 90], [90, H - 90], [W - 90, H - 90]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.restore();
  }

  /* --------------------------- Rendu carte ------------------------------ */

  function currentOccasion() {
    return OCCASIONS.find(o => o.id === state.design.occasion) || OCCASIONS[0];
  }

  function renderCard(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const d = state.design;
    const occ = currentOccasion();
    const template = TEMPLATES.find(t => t.id === d.template) || TEMPLATES[0];
    const motif = template.motif === "auto" ? occ.motif : template.motif;

    ctx.clearRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, shade(d.bg, 0.10));
    grad.addColorStop(1, shade(d.bg, -0.22));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    drawMotif(ctx, W, H, motif, d.accent, d.text);

    ctx.fillStyle = rgba("#ffffff", 0.05);
    ctx.strokeStyle = rgba(d.accent, 0.55);
    ctx.lineWidth = 2;
    roundRect(ctx, 56, 56, W - 112, H - 112, 26);
    ctx.fill(); ctx.stroke();

    const hasPhoto = Boolean(d.photo && photoImage && photoImage.complete);
    const serif = d.font === "elegant";
    const titleFont = serif ? 'italic 78px Georgia, "Times New Roman", serif' : '700 70px "Segoe UI", Arial, sans-serif';
    const bodyFont = serif ? '30px Georgia, "Times New Roman", serif' : '30px "Segoe UI", Arial, sans-serif';

    ctx.fillStyle = d.text;
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 12;

    if (hasPhoto) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 220, 105, 0, Math.PI * 2);
      ctx.closePath(); ctx.clip();
      const img = photoImage;
      const scale = Math.max(210 / img.width, 210 / img.height);
      const iw = img.width * scale, ih = img.height * scale;
      ctx.drawImage(img, W / 2 - iw / 2, 220 - ih / 2, iw, ih);
      ctx.restore();
      ctx.strokeStyle = rgba(d.accent, 0.9); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(W / 2, 220, 105, 0, Math.PI * 2); ctx.stroke();
    }

    const titleY = hasPhoto ? 392 : 340;
    ctx.font = titleFont;
    ctx.fillStyle = d.accent;
    wrapText(ctx, d.title, W / 2, titleY, W - 200, 88, 2, "center");

    ctx.font = bodyFont;
    ctx.fillStyle = d.text;
    ctx.shadowBlur = 6;
    wrapText(ctx, d.message, W / 2, titleY + 96, W - 260, 52, 5, "center");

    ctx.font = serif ? 'italic 30px Georgia, serif' : 'italic 28px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = rgba(d.accent, 0.95);
    ctx.textAlign = "right";
    ctx.fillText(d.signature, W - 100, H - 92);

    ctx.shadowBlur = 0;
    ctx.font = '18px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = rgba(d.text, 0.45);
    ctx.textAlign = "left";
    ctx.fillText("Cartelia ✉", 92, H - 92);
  }

  /* --------------------------- Rendu entreprise ------------------------- */

  function renderBusiness() {
    const canvas = $("#bizCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const name = $("#bizName").value.trim() || "Votre entreprise";
    const msg = $("#bizMessage").value.trim() || "Toute l’équipe vous souhaite une merveilleuse année !";
    const date = $("#bizDate").value || "";

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0f3d3e"); grad.addColorStop(1, "#176261");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    drawMotif(ctx, W, H, "lights", "#e6b85c", "#ffffff");

    if (bizLogoImage && bizLogoImage.complete) {
      ctx.save();
      ctx.beginPath(); ctx.arc(W / 2, 130, 62, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(W / 2 - 70, 60, 140, 140);
      const s = Math.max(124 / bizLogoImage.width, 124 / bizLogoImage.height);
      const iw = bizLogoImage.width * s, ih = bizLogoImage.height * s;
      ctx.drawImage(bizLogoImage, W / 2 - iw / 2, 130 - ih / 2, iw, ih);
      ctx.restore();
      ctx.strokeStyle = "#e6b85c"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(W / 2, 130, 62, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e6b85c";
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText(name.toUpperCase(), W / 2, 240);
    ctx.fillStyle = "#ffffff";
    ctx.font = 'italic 52px Georgia, serif';
    wrapText(ctx, "Meilleurs vœux", W / 2, 310, W - 100, 60, 1, "center");
    ctx.font = '24px Georgia, serif';
    wrapText(ctx, msg, W / 2, 380, W - 140, 36, 4, "center");
    ctx.fillStyle = "#e6b85c";
    ctx.font = '20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(date ? "Envoi prévu le " + date : "Envoi à planifier", W / 2, H - 60);
  }

  /* ------------------------------ Panier -------------------------------- */

  function saveCart() {
    try { localStorage.setItem("cartelia_cart", JSON.stringify(state.cart)); } catch (_) {}
    renderCart();
  }

  function formatEuro(n) { return money(n); }
    return n.toFixed(2).replace(".", ",") + " €";
  }


  function hasPrintItems() { return state.cart.some(i => i && i.format === "print"); }
  function isSubscriptionOnly() { return state.cart.length > 0 && state.cart.every(i => i && i.format === "subscription"); }
  function persistPendingOrder(method) {
    try {
      const last = JSON.parse(localStorage.getItem("cartelia_last_order") || "{}");
      localStorage.setItem("cartelia_last_order", JSON.stringify({
        ...last,
        items: state.cart.map(i => ({ ...i })),
        shipping: typeof readShipping === "function" ? readShipping() : (last.shipping || {}),
        email: (#shipEmail && #shipEmail.value || last.email || ""),
        method: method || "card",
        status: "pending",
        at: new Date().toISOString()
      }));
    } catch (_) {}
  }
  function confirmOrderDemo(message) { toast(message || "Mode démo."); demoCheckout(); }
  function refreshCartUI() { renderCart(); }
  async function handlePaidReturn() { return handlePaymentReturn(); }  function cartTotal() {
    return state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function renderCart() {
    const box = $("#cartItems");
    const count = $("#cartCount");
    if (!box || !count) return;
    count.textContent = state.cart.reduce((n, i) => n + i.qty, 0);
    $("#cartTotal").textContent = money(cartTotal());
    $("#checkoutBtn").disabled = state.cart.length === 0;

    if (!state.cart.length) {
      box.innerHTML = '<div class="cart-empty">Votre panier est vide.<br>Créez une carte pour commencer ✉</div>';
      return;
    }
    box.innerHTML = state.cart.map((item, index) => `
      <div class="cart-item">
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <small>${item.format === "print" ? "Carte imprimée · expédition incluse" : "Carte digitale · téléchargement immédiat"}</small>
          <div class="qty-controls" style="margin-top:8px;display:flex;gap:8px;align-items:center;font-size:.78rem">
            <button type="button" data-qty="dec" data-index="${index}" aria-label="Diminuer">−</button>
            <span>${item.qty}</span>
            <button type="button" data-qty="inc" data-index="${index}" aria-label="Augmenter">+</button>
            <button type="button" data-qty="remove" data-index="${index}">Supprimer</button>
          </div>
        </div>
        <div class="cart-item__price">${money(item.price * item.qty)}</div>
      </div>`).join("");
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ---------------------------- Interface ------------------------------- */

  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
  }

  function loadKkiapayScript() {
    if (window.openKkiapayWidget && window.addSuccessListener) return Promise.resolve();
    if (window.__kkiapayLoadingPromise) return window.__kkiapayLoadingPromise;
    window.__kkiapayLoadingPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-kkiapay-sdk]');
      if (existing) { existing.addEventListener('load', () => resolve(), { once: true }); existing.addEventListener('error', () => reject(new Error("Impossible de charger KkiaPay.")), { once: true }); return; }
      const s = document.createElement('script');
      s.src = 'https://cdn.kkiapay.me/k.js'; s.async = true; s.dataset.kkiapaySdk = 'true';
      s.onload = () => resolve(); s.onerror = () => reject(new Error("Impossible de charger KkiaPay."));
      document.body.appendChild(s);
    });
    return window.__kkiapayLoadingPromise;
  }

  function startKkiapayPayment(config) {
    return new Promise(async (resolve, reject) => {
      try {
        await loadKkiapayScript();
        if (typeof window.openKkiapayWidget !== 'function') throw new Error("Widget KkiaPay indisponible.");
        let settled = false;
        const cleanup = () => { try { window.removeKkiapayListener && window.removeKkiapayListener('success'); } catch (_) {} try { window.removeKkiapayListener && window.removeKkiapayListener('failed'); } catch (_) {} };
        if (typeof window.addSuccessListener === 'function') window.addSuccessListener((resp) => { if (settled) return; settled = true; cleanup(); resolve(resp || {}); });
        if (typeof window.addFailedListener === 'function') window.addFailedListener((err) => { if (settled) return; settled = true; cleanup(); reject(new Error((err && (err.message || err.reason)) || "Paiement annulé ou refusé.")); });
        window.openKkiapayWidget({
          amount: Number(config.amount || 0), key: config.key || CONFIG.kkiapayKey, sandbox: !!config.sandbox,
          position: 'center', theme: '#d4a017', reason: config.reason || 'Cartelia',
          name: config.name || '', email: config.email || '', phone: config.phone || '', data: config.data || '',
          countries: config.countries || ['BJ']
        });
      } catch (e) { reject(e); }
    });
  }

  async function startCheckout() {
    const total = cartTotal();
    if (!state.cart.length || total <= 0) { toast("Ton panier est vide."); return; }
    const email = (($("#checkoutEmail") && $("#checkoutEmail").value) || "").trim();
    const hasPrint = state.cart.some(i => i && i.format === "print");
    if (hasPrint) {
      const missing = [$("#shipName").value, $("#shipAddress").value, $("#shipPostal").value, $("#shipCity").value].some(v => !String(v||"").trim());
      if (missing) { toast("Ajoute une adresse de livraison pour la carte imprimée."); return; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("L'adresse e-mail de livraison n'est pas valide."); return; }
      if (!CONFIG.uploadEndpoint) { toast("Upload non configuré (uploadEndpoint). Impossible de préparer la carte imprimée."); return; }
    }
    if (!paymentEnabled()) { confirmOrderDemo("Paiement en mode démonstration : aucune transaction réelle n'a été effectuée."); return; }

    $("#btnCheckout").disabled = true;
    $("#btnCheckout").textContent = "Préparation du paiement...";
    try {
      let preparedItems = state.cart.map(i => ({ ...i }));
      if (hasPrint) {
        $("#btnCheckout").textContent = "Envoi du visuel...";
        preparedItems = await uploadArtworkFor(preparedItems);
      }

      const endpoint = isSubscriptionOnly() ? (CONFIG.subscriptionEndpoint || CONFIG.checkoutEndpoint) : CONFIG.checkoutEndpoint;
      if (!endpoint) throw new Error("Configuration paiement manquante.");
      const payload = isSubscriptionOnly()
        ? { mode: "subscription", plan: "business_annual", email: email || (($("#bizEmail")||{}).value || "").trim() }
        : { items: preparedItems.map(i => ({ title: i.title, format: i.format, qty: i.qty })), email, meta: { source: "cartelia", hasPrint } };
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Impossible de démarrer le paiement.");
      if (!data.key && !CONFIG.kkiapayKey) throw new Error("Configuration KkiaPay manquante.");

      try {
        localStorage.setItem("cartelia_last_order", JSON.stringify({
          items: preparedItems.map(cleanItem),
          shipping: hasPrint ? readShipping() : { email },
          email,
          method: "card",
          status: "pending",
          at: new Date().toISOString()
        }));
      } catch (_) {}

      $("#btnCheckout").textContent = "Ouverture du paiement...";
      const resp = await startKkiapayPayment({ ...data, email, name: (data.name || (($("#shipName")||{}).value || "").trim()) });
      const txId = resp && (resp.transactionId || resp.transaction_id || resp.id);
      if (!txId) throw new Error("Identifiant de transaction KkiaPay manquant.");

      $("#btnCheckout").textContent = "Vérification du paiement...";
      const params = new URLSearchParams(window.location.search);
      params.set('paid', '1'); params.set('provider', 'kkiapay'); params.set('session_id', String(txId));
      window.history.replaceState({}, '', window.location.pathname + '?' + params.toString() + window.location.hash);
      await handlePaidReturn();
    } catch (err) {
      console.error(err);
      toast(err.message || "Paiement indisponible.");
    } finally {
      $("#btnCheckout").disabled = false;
      refreshCartUI();
    }
  }
  function readShipping() {
    const fullName = $("#shipName").value.trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    const firstName = parts.shift() || "";
    return {
      country: $("#shipCountry").value,
      firstName,
      lastName: parts.join(" "),
      addressLine1: $("#shipAddress").value.trim(),
      postCode: $("#shipPostal").value.trim(),
      city: $("#shipCity").value.trim(),
      email: $("#checkoutEmail").value.trim()
    };
  }

  function validateShipping(hasPrint) {
    if (!hasPrint) return true;
    const s = readShipping();
    if (!s.firstName || !s.addressLine1 || !s.postCode || !s.city) {
      toast("Renseignez le nom, l’adresse, le code postal et la ville.");
      return false;
    }
    return true;
  }

  function cleanItem(item) {
    return { title: item.title, format: item.format, price: item.price, qty: item.qty, artworkUrl: item.artworkUrl || null };
  }

  async function uploadArtworkFor(items) {
    if (!CONFIG.uploadEndpoint) {
      throw new Error("Upload d’image non configuré (ajoutez uploadEndpoint dans config.js).");
    }
    const result = [];
    for (const item of items) {
      if (item.format === "print" && item.image && !item.artworkUrl) {
        const response = await fetch(CONFIG.uploadEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: item.image, filename: item.title })
        });
        let data;
        try { data = await response.json(); }
        catch (_) { throw new Error("Réponse invalide du service d’upload."); }
        if (!response.ok || !data.url) throw new Error(data.error || "Échec de l’envoi du visuel.");
        result.push({ ...item, artworkUrl: data.url, image: null });
      } else {
        result.push(item);
      }
    }
    return result;
  }

  async function fulfillPrintOrder(paymentId, paymentMethod) {
    if (!CONFIG.fulfillEndpoint) return;
    const last = JSON.parse(localStorage.getItem("cartelia_last_order") || "{}");
    const items = Array.isArray(last.items) ? last.items : [];
    if (!items.some(i => i.format === "print")) return;

    const response = await fetch(CONFIG.fulfillEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: paymentMethod === "momo" ? null : paymentId,
        referenceId: paymentMethod === "momo" ? paymentId : null,
        paymentMethod: paymentMethod || "card",
        items: items.map(cleanItem),
        shipping: last.shipping || {},
        email: last.email || ""
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Commande d’impression non confirmée.");
    toast(data.skipped ? "Paiement confirmé." : "Impression lancée chez Gelato ✓");
    localStorage.removeItem("cartelia_last_order");
  }

  async function startMobileMoney(payload) {
    if (!CONFIG.momoEndpoint || !CONFIG.momoStatusEndpoint) {
      throw new Error("Mobile Money non configuré (momoEndpoint / momoStatusEndpoint).");
    }
    const response = await fetch(CONFIG.momoEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data;
    try { data = await response.json(); }
    catch (_) { throw new Error("Réponse invalide du service Mobile Money."); }
    if (!response.ok || !data.referenceId) throw new Error(data.error || "Demande de paiement refusée.");
    return data;
  }

  function waitForMobileMoney(referenceId, attempts, provider) {
    return new Promise((resolve, reject) => {
      let count = 0;
      const poll = async () => {
        try {
          const query = `referenceId=${encodeURIComponent(referenceId)}&provider=${encodeURIComponent(provider || "mtn")}`;
          const response = await fetch(`${CONFIG.momoStatusEndpoint}?${query}`);
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Vérification impossible.");
          if (data.status === "SUCCESSFUL") { resolve(data); return; }
          if (data.status === "FAILED" || data.status === "TIMEOUT" || data.status === "EXPIRED") {
            reject(new Error("Paiement refusé ou expiré.")); return;
          }
        } catch (err) {
          reject(err); return;
        }
        count++;
        if (count >= (attempts || 20)) { reject(new Error("Délai dépassé. Réessayez.")); return; }
        setTimeout(poll, 4000);
      };
      poll();
    });
  }

  function recordOrder(method, referenceId) {
    const orders = JSON.parse(localStorage.getItem("cartelia_orders") || "[]");
    orders.push({
      date: new Date().toISOString(),
      items: state.cart.slice(),
      total: cartTotal(),
      method: method || "demo",
      referenceId: referenceId || null,
      mode: method === "demo" ? "demo" : "live-test"
    });
    try { localStorage.setItem("cartelia_orders", JSON.stringify(orders)); } catch (_) {}
  }

  function demoCheckout() {
    recordOrder("demo", null);
    state.cart = [];
    saveCart();
    close($("#checkoutModal"));
    close($("#cartDrawer"));
    close($("#cartBackdrop"));
    toast("Commande de démonstration enregistrée. Aucun débit.");
  }

  function open(el) { if (el) el.hidden = false; document.body.style.overflow = "hidden"; }
  function close(el) {
    if (el) el.hidden = true;
    if ($$(".overlay:not([hidden]), .drawer:not([hidden])").length === 0) document.body.style.overflow = "";
  }

  function swatchFor(template) {
    if (template.id === "auto") return "linear-gradient(135deg, #0f3d3e, #e6b85c)";
    if (template.id === "hearts") return "linear-gradient(135deg, #6e2338, #ffb3b3)";
    if (template.id === "confetti") return "linear-gradient(135deg, #5b2c57, #ffd166)";
    if (template.id === "frame") return "linear-gradient(135deg, #f7efe4, #b8912f)";
    return "linear-gradient(135deg, #0f3d3e, #8ec7bd)";
  }

  function buildOccasionGrids() {
    $("#occasionGrid").innerHTML = OCCASIONS.map(o => `
      <button class="occasion" data-occasion="${o.id}">
        <span class="occasion__icon">${o.icon}</span>
        <strong>${o.label}</strong>
        <span>${o.hint}</span>
      </button>`).join("");

    $("#editorOccasions").innerHTML = OCCASIONS.map(o => `
      <button class="chip" data-edit-occasion="${o.id}">${o.icon} ${o.label}</button>`).join("");

    $("#templateList").innerHTML = TEMPLATES.map(t => `
      <button class="template" data-template="${t.id}">
        <span class="template__swatch" style="background:${swatchFor(t)}"></span>
        <span>${t.name}</span>
      </button>`).join("");
  }

  function selectOccasion(id, resetText) {
    const o = OCCASIONS.find(x => x.id === id);
    if (!o) return;
    state.design.occasion = o.id;
    if (resetText !== false) {
      state.design.title = o.title;
      state.design.message = o.message;
      state.design.signature = o.signature;
      state.design.bg = o.bg;
      state.design.accent = o.accent;
      state.design.text = o.text;
    }
    syncControls();
  }

  function syncControls() {
    const d = state.design;
    $("#cardTitle").value = d.title;
    $("#cardMessage").value = d.message;
    $("#cardSignature").value = d.signature;
    $("#cardFont").value = d.font;
    $("#bgColor").value = d.bg;
    $("#accentColor").value = d.accent;
    $("#textColor").value = d.text;
    $$("[data-edit-occasion]").forEach(b => b.classList.toggle("is-active", b.dataset.editOccasion === d.occasion));
    $$("[data-template]").forEach(b => b.classList.toggle("is-active", b.dataset.template === d.template));
    $("#removePhoto").disabled = !d.photo;
    renderCard($("#cardCanvas"));
  }

  function openEditor(occasionId) {
    if (occasionId) selectOccasion(occasionId, true);
    else syncControls();
    open($("#editor"));
  }

  function bindEditor() {
    const inputs = [
      ["#cardTitle", "title"], ["#cardMessage", "message"], ["#cardSignature", "signature"]
    ];
    inputs.forEach(([sel, key]) => {
      $(sel).addEventListener("input", e => { state.design[key] = e.target.value; renderCard($("#cardCanvas")); });
    });

    $("#cardFont").addEventListener("change", e => { state.design.font = e.target.value; renderCard($("#cardCanvas")); });
    ["#bgColor", "#accentColor", "#textColor"].forEach((sel, i) => {
      $(sel).addEventListener("input", e => {
        state.design[["bg", "accent", "text"][i]] = e.target.value;
        renderCard($("#cardCanvas"));
      });
    });

    $("#photoInput").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        state.design.photo = ev.target.result;
        photoImage = new Image();
        photoImage.onload = () => renderCard($("#cardCanvas"));
        photoImage.src = ev.target.result;
        $("#removePhoto").disabled = false;
        toast("Photo ajoutée à votre carte.");
      };
      reader.readAsDataURL(file);
    });

    $("#removePhoto").addEventListener("click", () => {
      state.design.photo = null; photoImage = null;
      $("#photoInput").value = "";
      $("#removePhoto").disabled = true;
      renderCard($("#cardCanvas"));
    });

    $("#downloadPng").addEventListener("click", () => {
      const link = document.createElement("a");
      link.download = "cartelia-" + state.design.occasion + ".png";
      link.href = $("#cardCanvas").toDataURL("image/png");
      link.click();
      toast("Carte téléchargée en PNG.");
    });

    $("#printPdf").addEventListener("click", () => {
      const data = $("#cardCanvas").toDataURL("image/png");
      const w = window.open("", "_blank");
      if (!w) { toast("Autorisez les fenêtres pop-up pour imprimer."); return; }
      w.document.write(`<!DOCTYPE html><html><head><title>Cartelia — Impression</title><style>@page{size:A4 landscape;margin:12mm}body{margin:0;display:grid;place-items:center;height:100vh}img{width:100%;max-width:260mm}</style></head><body><img src="${data}" onload="window.print()" /></body></html>`);
      w.document.close();
    });

    $("#emailCard").addEventListener("click", () => {
      const subject = encodeURIComponent(state.design.title);
      const body = encodeURIComponent(state.design.message + "\n\n" + state.design.signature + "\n\n— envoyé avec Cartelia");
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      toast("Votre messagerie va s’ouvrir (démo).");
    });

    $("#addToCart").addEventListener("click", () => {
      const format = ($('input[name="format"]:checked') || {}).value || "digital";
      const title = state.design.title.trim() || "Carte personnalisée";
      const existing = state.cart.find(i => i.title === title && i.format === format);
      if (existing) existing.qty += 1;
      else state.cart.push({
        title,
        format,
        price: PRICES[format],
        qty: 1,
        image: format === "print" ? $("#cardCanvas").toDataURL("image/png") : null
      });
      saveCart();
      toast("Carte ajoutée au panier.");
    });
  }

  function bindCart() {
    $$('input[name="payMethod"]').forEach(radio => {
      radio.addEventListener("change", () => {
        const method = ($('input[name="payMethod"]:checked') || {}).value || "card";
        $("#momoBlock").hidden = method !== "momo";
        $("#confirmCheckout").textContent = method === "momo"
          ? "Payer par Mobile Money"
          : (paymentEnabled() ? "Payer maintenant" : "Confirmer (démo)");
      });
    });

    $("#cartItems").addEventListener("click", e => {
      const btn = e.target.closest("[data-qty]");
      if (!btn) return;
      const i = Number(btn.dataset.index);
      const action = btn.dataset.qty;
      if (!state.cart[i]) return;
      if (action === "inc") state.cart[i].qty++;
      else if (action === "dec") state.cart[i].qty = Math.max(1, state.cart[i].qty - 1);
      else if (action === "remove") state.cart.splice(i, 1);
      saveCart();
    });

    $("#checkoutBtn").addEventListener("click", () => {
      const n = state.cart.reduce((s, i) => s + i.qty, 0);
      $("#checkoutSummary").textContent = n + " carte(s)";
      $("#checkoutTotal").textContent = money(cartTotal());
      $("#shippingBlock").hidden = !state.cart.some(i => i.format === "print");
      const last = JSON.parse(localStorage.getItem("cartelia_last_order") || "{}");
      if (!$("#checkoutEmail").value && last.email) $("#checkoutEmail").value = last.email;
      open($("#checkoutModal"));
    });

    $("#confirmCheckout").addEventListener("click", async () => {
      await startCheckout();
    });
  }
  function parseContacts(raw) {
    return raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
      const parts = line.split(/[,;]/).map(p => p.trim());
      return { name: parts[0] || "", email: parts[1] || parts[0] || "" };
    });
  }

  function bindBusiness() {
    const update = () => {
      state.bizContacts = parseContacts($("#bizContacts").value);
      $("#bizCount").textContent = state.bizContacts.length;
      renderBusiness();
    };
    ["#bizName", "#bizEmail", "#bizMessage", "#bizDate", "#bizContacts"].forEach(sel => {
      $(sel).addEventListener("input", update);
    });
    $("#previewBiz").addEventListener("click", () => { update(); toast("Aperçu mis à jour."); });

    $("#bizLogo").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        bizLogoImage = new Image();
        bizLogoImage.onload = renderBusiness;
        bizLogoImage.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    function saveBizLead(mode) {
      const leads = JSON.parse(localStorage.getItem("cartelia_biz_leads") || "[]");
      leads.push({
        date: new Date().toISOString(),
        company: $("#bizName").value.trim(),
        email: $("#bizEmail").value.trim(),
        contacts: state.bizContacts.length,
        dateEnvoi: $("#bizDate").value,
        mode: mode || "demo"
      });
      try { localStorage.setItem("cartelia_biz_leads", JSON.stringify(leads)); } catch (_) {}
    }

    $("#sendBiz").addEventListener("click", () => {
      if (!state.bizContacts.length) { toast("Ajoutez au moins un contact."); return; }
      saveBizLead("demo");
      toast(state.bizContacts.length + " vœux préparés (démo). Aucun e-mail envoyé.");
    });

    $("#subscribeBiz").addEventListener("click", async () => {
      if (!paymentEnabled()) {
        saveBizLead("demo-abonnement");
        toast("Paiement non configuré : abonnement enregistré en démo.");
        return;
      }
      const button = $("#subscribeBiz");
      button.disabled = true;
        button.textContent = "Redirection vers le paiement...";
      try {
        await startCheckout({
          mode: "subscription",
          email: $("#bizEmail").value.trim(),
          company: $("#bizName").value.trim()
        });
      } catch (err) {
        toast(err.message || "Erreur de paiement.");
        button.disabled = false;
        button.textContent = "S'abonner — 350 000 F CFA/an";
      }
    });
  }

  function bindGlobal() {
    $$('[data-open-editor]').forEach(b => b.addEventListener("click", () => openEditor()));
    $$('[data-open-business]').forEach(b => b.addEventListener("click", () => open($("#businessModal"))));
    $$('[data-open-cart]').forEach(b => b.addEventListener("click", () => {
      open($("#cartBackdrop")); open($("#cartDrawer"));
    }));
    $$('[data-close-editor]').forEach(b => b.addEventListener("click", () => close($("#editor"))));
    $$('[data-close-cart]').forEach(b => b.addEventListener("click", () => {
      close($("#cartDrawer")); close($("#cartBackdrop"));
    }));
    $$('[data-close-business]').forEach(b => b.addEventListener("click", () => close($("#businessModal"))));
    $$('[data-close-checkout]').forEach(b => b.addEventListener("click", () => close($("#checkoutModal"))));

    $("#cartBackdrop").addEventListener("click", () => { close($("#cartDrawer")); close($("#cartBackdrop")); });
    $$(".overlay").forEach(ov => ov.addEventListener("click", e => { if (e.target === ov) close(ov); }));
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      ["#editor", "#businessModal", "#checkoutModal", "#cartDrawer", "#cartBackdrop"].forEach(sel => close($(sel)));
    });

    $("#occasionGrid").addEventListener("click", e => {
      const btn = e.target.closest("[data-occasion]");
      if (btn) openEditor(btn.dataset.occasion);
    });
    $("#editorOccasions").addEventListener("click", e => {
      const btn = e.target.closest("[data-edit-occasion]");
      if (btn) selectOccasion(btn.dataset.editOccasion, true);
    });
    $("#templateList").addEventListener("click", e => {
      const btn = e.target.closest("[data-template]");
      if (!btn) return;
      state.design.template = btn.dataset.template;
      $$("[data-template]").forEach(b => b.classList.toggle("is-active", b === btn));
      renderCard($("#cardCanvas"));
    });
  }

  function configurePaymentUI() {
    const live = paymentEnabled() || Boolean(CONFIG.momoEndpoint);
    const banner = $("#demoBanner");
    if (banner) banner.hidden = live;

    const notice = $("#checkoutNotice");
    const checkout = $("#confirmCheckout");
    const subscribe = $("#subscribeBiz");
    if (paymentEnabled()) {
      notice.textContent = "Paiement sécurisé KkiaPay (Mobile Money / carte). Aucun montant n'est débité avant confirmation.";
      checkout.textContent = "Payer maintenant";
      subscribe.textContent = "S'abonner — 350 000 F CFA/an";
    } else {
      notice.textContent = "Le paiement n'est pas encore configuré : cette commande reste en démonstration et aucun montant n'est débité.";
      checkout.textContent = "Confirmer (démo)";
      subscribe.textContent = "S'abonner — 350 000 F CFA/an (démo)";
    }
    const momoAvailable = Boolean(CONFIG.momoEndpoint);
    const option = $("#momoOption");
    if (option) option.hidden = !momoAvailable;
    if (!momoAvailable) {
      const cardRadio = $('input[name="payMethod"][value="card"]');
      if (cardRadio) cardRadio.checked = true;
    }
    const selected = ($('input[name="payMethod"]:checked') || {}).value || "card";
    $("#momoBlock").hidden = !momoAvailable || selected !== "momo";
    if (selected === "momo") checkout.textContent = "Payer par Mobile Money";
  }

  async function handlePaymentReturn() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("paid") === "1") {
      const sessionId = params.get("session_id") || "";
      recordOrder("card", sessionId || null);
      state.cart = [];
      saveCart();
      toast("Paiement confirmé. Merci !");
      try { window.history.replaceState({}, "", window.location.pathname); } catch (_) {}
      try { await fulfillPrintOrder(sessionId, "card"); }
      catch (err) { toast("Paiement ok, mais impression à finaliser : " + err.message); }
    } else if (params.get("canceled") === "1") {
      toast("Paiement annulé — votre panier est intact.");
      try { window.history.replaceState({}, "", window.location.pathname); } catch (_) {}
    }
  }

  /* ------------------------------- Init --------------------------------- */

  function init() {
    const today = new Date();
    const delivery = new Date(today.getFullYear(), 11, 24);
    const mm = String(delivery.getMonth() + 1).padStart(2, "0");
    const dd = String(delivery.getDate()).padStart(2, "0");
    $("#bizDate").value = `${delivery.getFullYear()}-${mm}-${dd}`;

    buildOccasionGrids();
    bindGlobal();
    bindEditor();
    bindCart();
    bindBusiness();
    syncControls();
    renderCart();
    renderBusiness();
    configurePaymentUI();
    handlePaymentReturn();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
