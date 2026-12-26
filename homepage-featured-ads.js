"use strict";
(() => {
  const API = "https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);
  const money = value => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? "৳" + n.toLocaleString("en-BD") : "দাম আলোচনা সাপেক্ষে";
  };
  function renderAds(ads) {
    const hero = document.querySelector("main > .hero");
    if (!hero || document.getElementById("marketplaceFeaturedAds")) return;
    const section = document.createElement("section");
    section.id = "marketplaceFeaturedAds";
    section.className = "marketplace-featured-ads";
    const cards = ads.slice(0, 6).map(ad => {
      const image = Array.isArray(ad.images) && ad.images[0] && ad.images[0].image_url
        ? '<img src="' + esc(ad.images[0].image_url) + '" alt="' + esc(ad.title) + '" loading="lazy" referrerpolicy="no-referrer">'
        : '<div class="mfa-placeholder">SmartTools BD</div>';
      const price = ad.price === null || ad.price === undefined || ad.price === ""
        ? "দাম আলোচনা সাপেক্ষে" : money(ad.price);
      return '<article class="mfa-card"><a class="mfa-image" href="#marketplace">' + image +
        '</a><div class="mfa-info"><span class="mfa-category">' + esc(ad.category || "Marketplace") +
        '</span><h3>' + esc(ad.title || "Marketplace Ad") + '</h3><strong>' + esc(price) +
        '</strong><p>' + esc(ad.location || "বাংলাদেশ") + '</p><a class="mfa-link" href="#marketplace">বিস্তারিত দেখুন →</a></div></article>';
    }).join("");
    section.innerHTML = '<div class="mfa-heading"><div><span>SMARTTOOLS BD MARKETPLACE</span><h2>Featured Ads</h2><p>ব্যবহারকারীদের সাম্প্রতিক অনুমোদিত বিজ্ঞাপন</p></div><a href="#marketplace">সব বিজ্ঞাপন দেখুন →</a></div><div class="mfa-grid">' + cards + '</div>';
    hero.insertAdjacentElement("afterend", section);
  }
  const style = document.createElement("style");
  style.textContent = `
    .marketplace-featured-ads{margin:28px 0 34px;padding:24px 6%;background:linear-gradient(135deg,#111b35,#10152b);border-top:1px solid #ffffff18;border-bottom:1px solid #ffffff18}
    .mfa-heading{display:flex;justify-content:space-between;align-items:end;gap:14px;margin:0 auto 18px;max-width:1200px}
    .mfa-heading span{font-size:10px;letter-spacing:1.4px;color:#7dd3fc;font-weight:800}
    .mfa-heading h2{font-size:25px;margin:5px 0;color:#fff}.mfa-heading p{font-size:12px;color:#aab6ce;margin:0}
    .mfa-heading>a,.mfa-link{color:#7dd3fc;text-decoration:none;font-size:12px;font-weight:800}
    .mfa-grid{max-width:1200px;margin:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
    .mfa-card{min-width:0;overflow:hidden;border:1px solid #ffffff20;border-radius:13px;background:#18233d;display:flex;flex-direction:column}
    .mfa-image{height:150px;display:flex;align-items:center;justify-content:center;background:#0b1224;overflow:hidden}
    .mfa-image img{width:100%;height:100%;object-fit:cover}.mfa-placeholder{color:#8fa2c5;font-weight:900;letter-spacing:1px}
    .mfa-info{padding:12px;display:flex;flex-direction:column;align-items:flex-start;gap:6px}
    .mfa-category{font-size:10px;color:#8dd7ff}.mfa-info h3{font-size:14px;line-height:1.4;color:#fff;margin:0;overflow-wrap:anywhere}
    .mfa-info strong{color:#ffd166;font-size:14px}.mfa-info p{margin:0 0 4px;color:#aab6ce;font-size:11px}
    @media(max-width:700px){.marketplace-featured-ads{padding:20px 4%}.mfa-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mfa-image{height:120px}.mfa-heading{align-items:start;flex-direction:column}.mfa-heading h2{font-size:21px}}
    @media(max-width:380px){.mfa-grid{grid-template-columns:1fr 1fr}.mfa-image{height:100px}.mfa-info{padding:9px}}
  `;
  document.head.appendChild(style);
  fetch(API + "/api/ads", { cache: "no-store" })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (data && data.success && Array.isArray(data.ads) && data.ads.length) renderAds(data.ads);
    })
    .catch(() => {});
})();
