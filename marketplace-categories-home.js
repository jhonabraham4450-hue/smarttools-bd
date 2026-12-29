"use strict";
(() => {
  const API_BASE = "https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const container = document.querySelector(".market-cats");
  const sidebar = document.querySelector(".home-category-sidebar-list");
  if (!container && !sidebar) return;
  const isCategoryPage = /(?:^|\/)(?:categories(?:\.html)?|categories\/index\.html)\/?$/i.test(window.location.pathname);
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  async function loadCategories() {
    try {
      const response = await fetch(API_BASE + "/api/marketplace-categories?homepage=1", {headers:{"Accept":"application/json"},cache:"no-store",mode:"cors",credentials:"omit"});
      if (!response.ok) throw new Error("Category API returned " + response.status);
      const data = await response.json();
      if (!data || data.success !== true || !Array.isArray(data.categories) || !data.categories.length) throw new Error("No category data");
      const rows = data.categories;
      const children = new Map();
      rows.forEach(item => {
        const key = Number(item.parent_id || 0);
        if (!children.has(key)) children.set(key, []);
        children.get(key).push(item);
      });
      let roots = children.get(0) || [];
      if (!roots.length) return;
      const headingNode = roots.find(item => String(item.category_name || "").trim().toLowerCase() === "popular categories for you");
      if (headingNode) {
        const promoted = children.get(Number(headingNode.id)) || [];
        if (promoted.length) roots = promoted;
      }
      const categoryEmoji = name => {
        const value = String(name || "").toLowerCase();
        if (value.includes("fashion")) return "👗";
        if (value.includes("electronic")) return "📱";
        if (value.includes("home")) return "🏠";
        if (value.includes("beauty")) return "💄";
        if (value.includes("baby")) return "🧸";
        if (value.includes("grocer")) return "🛒";
        if (value.includes("automotive")) return "🚗";
        if (value.includes("sport")) return "⚽";
        if (value.includes("book")) return "📚";
        if (value.includes("toy")) return "🧩";
        if (value.includes("propert")) return "🏡";
        if (value.includes("service")) return "🛠️";
        if (value.includes("job")) return "💼";
        return "🛍️";
      };
      const categoryVisual = (item, colorfulEmoji = false) => {
        const name = String(item.category_name || "").toLowerCase();
        // Every level (main, subcategory and product category) uses the same
        // colorful dimensional SVG icon system for a consistent live category UI.
        const themes = [
          {test:/jewell?ery|jewelry|necklace|earring|ring|bracelet/, bg:"#fff0c2", a:"#ffd166", b:"#d97706", path:'<path d="M20 5l11 10-11 20L9 15 20 5z" fill="url(#g)"/><path d="M9 15h22M15 10l5 5 5-5M15 20l5 15 5-15" fill="none" stroke="#fff8dc" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 5l-5 5 5 5 5-5-5-5z" fill="#fff2b2"/>'},
          {test:/saree|sari/, bg:"#ffe0ec", a:"#fb7185", b:"#a21caf", path:'<path d="M10 6h20l-4 9 5 19H9l5-19-4-9z" fill="url(#g)"/><path d="M10 6l10 8 10-8M14 15l-5 19m17-19l5 19" fill="none" stroke="#fff3f8" stroke-width="2.2"/><path d="M11 25h19" stroke="#fef08a" stroke-width="2.5"/>'},
          {test:/salwar|kameez|kurti|panjabi/, bg:"#e8e0ff", a:"#a78bfa", b:"#6d28d9", path:'<path d="M12 7l8-3 8 3 6 8-6 4-3-4v19H15V15l-3 4-6-4 6-8z" fill="url(#g)"/><path d="M16 6q4 7 8 0M20 13v20" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="20" cy="18" r="1.3" fill="#fde68a"/>'},
          {test:/three.?piece|3.?piece|two.?piece|set.?dress/, bg:"#d9f7ed", a:"#34d399", b:"#0f766e", path:'<path d="M9 8l7-4 4 5 4-5 7 4-3 10-4-2v17H13V16l-4 2L6 8z" fill="url(#g)"/><path d="M16 5l4 4 4-4M13 19h14M13 24h14" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M17 9l3 4 3-4" fill="none" stroke="#fef3c7" stroke-width="2"/>'},
          {test:/tops?|t.?shirts?|shirt|blouse|hoodie/, bg:"#dff1ff", a:"#38bdf8", b:"#1d4ed8", path:'<path d="M12 8l8-4 8 4 7 8-6 4-4-4v17H15V16l-4 4-6-4 7-8z" fill="url(#g)"/><path d="M16 5q4 6 8 0M16 22h8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'},
          {test:/underwear|undergarment|bra|lingerie|panty/, bg:"#ffe2ee", a:"#f472b6", b:"#be185d", path:'<path d="M7 13q6-8 13 0 7-8 13 0l-3 14H10L7 13z" fill="url(#g)"/><path d="M7 13l6 3 7-3 7 3 6-3M10 27v5m20-5v5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'},
          {test:/shoes?|sandals?|sneaker|footwear|heels?/, bg:"#e0e7ff", a:"#818cf8", b:"#4338ca", path:'<path d="M7 24q7 0 10-13l5 2q2 8 8 10l4 3v6H7q-4-3 0-8z" fill="url(#g)"/><path d="M8 28h25M19 18l5 2m-8 1l5 2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'},
          {test:/bags?|handbag|backpack|purse|wallet/, bg:"#ffead8", a:"#fb923c", b:"#c2410c", path:'<rect x="7" y="14" width="26" height="21" rx="5" fill="url(#g)"/><path d="M14 15v-4a6 6 0 0112 0v4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M7 21h26" stroke="#fed7aa" stroke-width="2"/><rect x="17" y="22" width="6" height="5" rx="2" fill="#fff2d8"/>'},
          {test:/watch|watches|accessor|sunglass|belt|cap|hat/, bg:"#e0f2fe", a:"#60a5fa", b:"#1e40af", path:'<path d="M15 4h10l2 8H13l2-8zm-2 24h14l-2 8H15l-2-8z" fill="url(#g)"/><rect x="10" y="11" width="20" height="18" rx="5" fill="#2563eb"/><circle cx="20" cy="20" r="6" fill="#fff"/><path d="M20 16v4l3 2" stroke="#2563eb" stroke-width="1.8" stroke-linecap="round"/>'},
          {test:/^(man|men|male|mens|gentleman)$/, bg:"#dceeff", a:"#38a7e8", b:"#2464bd", path:'<circle cx="20" cy="13" r="7" fill="url(#g)"/><path d="M7 35c1-9 5-14 13-14s12 5 13 14H7z" fill="url(#g)"/><path d="M14 13h12" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'},
          {test:/^(woman|women|female|womens|ladies|lady)$/, bg:"#ffe1ef", a:"#ed78b5", b:"#a83c91", path:'<circle cx="20" cy="13" r="7" fill="url(#g)"/><path d="M7 35c1-9 5-14 13-14s12 5 13 14H7z" fill="url(#g)"/><path d="M13 12q7-10 14 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'},
          {test:/fashion|cloth|dress/, bg:"#ffe1ef", a:"#ec4899", b:"#a855f7", path:'<path d="M8 11l8-5 8 5 5-3 5 8-5 3v14H11V19l-5-3 5-8z" fill="url(#g)"/><path d="M16 6c0 5 8 5 8 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'},
          {test:/electronic|mobile|phone/, bg:"#dceeff", a:"#38bdf8", b:"#2563eb", path:'<rect x="12" y="4" width="16" height="28" rx="3" fill="url(#g)"/><rect x="15" y="8" width="10" height="18" rx="1" fill="#fff" opacity=".9"/><circle cx="20" cy="29" r="1.4" fill="#fff"/>'},
          {test:/home|living|furniture/, bg:"#dcfce9", a:"#34d399", b:"#0f9f72", path:'<path d="M4 17L20 5l16 12v16H24V22h-8v11H4V17z" fill="url(#g)"/><path d="M2 17L20 3l18 14" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'},
          {test:/beauty|personal|cosmetic/, bg:"#ffe1e8", a:"#fb7185", b:"#db2777", path:'<path d="M20 4c-2 7-11 11-11 20a11 11 0 0022 0C31 15 22 11 20 4z" fill="url(#g)"/><path d="M14 25c1 3 3 4 6 4" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'},
          {test:/baby|kid|child/, bg:"#fff0cf", a:"#fbbf24", b:"#f97316", path:'<circle cx="20" cy="20" r="14" fill="url(#g)"/><circle cx="15" cy="18" r="1.8" fill="#fff"/><circle cx="25" cy="18" r="1.8" fill="#fff"/><path d="M15 25q5 5 10 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'},
          {test:/grocer|daily|food/, bg:"#e8e7ff", a:"#818cf8", b:"#4f46e5", path:'<path d="M8 13h24l-2 20H10L8 13z" fill="url(#g)"/><path d="M14 13a6 6 0 0112 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M15 20v7m10-7v7" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'},
          {test:/automotive|motorcycle|car|vehicle/, bg:"#d9f4ff", a:"#22d3ee", b:"#0284c7", path:'<path d="M8 22l3-10h18l5 10v9h-4v-4H12v4H8v-9z" fill="url(#g)"/><path d="M13 15h13l3 6H11l2-6z" fill="#fff" opacity=".9"/><circle cx="14" cy="27" r="3" fill="#fff"/><circle cx="28" cy="27" r="3" fill="#fff"/>'},
          {test:/sport|outdoor|fitness/, bg:"#ffedd5", a:"#fb923c", b:"#ea580c", path:'<circle cx="20" cy="20" r="15" fill="url(#g)"/><path d="M20 5v30M5 20h30M9 9l22 22M31 9L9 31" stroke="#fff" stroke-width="2" opacity=".9"/>'},
          {test:/book|stationery|education/, bg:"#e0e7ff", a:"#818cf8", b:"#4338ca", path:'<path d="M5 9q8-3 15 2v23q-7-5-15-2V9zm30 0q-8-3-15 2v23q7-5 15-2V9z" fill="url(#g)"/><path d="M20 11v23" stroke="#fff" stroke-width="2"/>'},
          {test:/toy|game/, bg:"#f3e8ff", a:"#c084fc", b:"#9333ea", path:'<rect x="5" y="12" width="30" height="19" rx="7" fill="url(#g)"/><path d="M13 21h8m-4-4v8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="27" cy="19" r="2" fill="#fff"/><circle cx="30" cy="25" r="2" fill="#fff"/>'},
          {test:/propert|real estate|house/, bg:"#d9f7ef", a:"#2dd4bf", b:"#0f766e", path:'<path d="M5 18L20 6l15 12v15H24V22h-8v11H5V18z" fill="url(#g)"/><circle cx="29" cy="9" r="5" fill="#fbbf24"/>'},
          {test:/service|repair|work/, bg:"#ffe8d9", a:"#fb923c", b:"#c2410c", path:'<path d="M27 7a9 9 0 00-11 11L6 28l6 6 10-10A9 9 0 0033 13l-6 6-6-6 6-6z" fill="url(#g)"/>'},
          {test:/laptop|computer|desktop|monitor|keyboard|mouse/, bg:"#dceeff", a:"#60a5fa", b:"#1d4ed8", path:'<rect x="7" y="6" width="26" height="21" rx="3" fill="url(#g)"/><rect x="10" y="9" width="20" height="15" rx="1" fill="#eaf7ff"/><path d="M4 31h32l-3 3H7l-3-3z" fill="#2563eb"/><path d="M15 30h10" stroke="#fff" stroke-width="2"/>'},
          {test:/television|\btv\b|speaker|headphone|audio|sound/, bg:"#e4e4ff", a:"#818cf8", b:"#4338ca", path:'<rect x="5" y="7" width="30" height="23" rx="4" fill="url(#g)"/><rect x="9" y="11" width="22" height="15" rx="2" fill="#eef2ff"/><path d="M15 34h10M20 30v4" stroke="#6366f1" stroke-width="2.5" stroke-linecap="round"/>'},
          {test:/camera|photograph|video|drone/, bg:"#e0f2fe", a:"#38bdf8", b:"#0369a1", path:'<path d="M7 12h7l3-4h7l3 4h6a3 3 0 013 3v15H4V15a3 3 0 013-3z" fill="url(#g)"/><circle cx="20" cy="21" r="8" fill="#e0f2fe"/><circle cx="20" cy="21" r="5" fill="#0284c7"/><circle cx="18" cy="19" r="1.5" fill="#fff"/>'},
          {test:/phone case|mobile cover|charger|cable|power bank|accessor/, bg:"#dbeafe", a:"#60a5fa", b:"#1e40af", path:'<rect x="12" y="4" width="16" height="29" rx="4" fill="url(#g)"/><rect x="15" y="8" width="10" height="20" rx="2" fill="#eff6ff"/><circle cx="20" cy="30" r="1.2" fill="#fff"/>'},
          {test:/sofa|chair|table|bed|mattress|decor|curtain|kitchen|appliance/, bg:"#dcfce7", a:"#4ade80", b:"#15803d", path:'<path d="M6 19a5 5 0 015-5h18a5 5 0 015 5v12H6V19z" fill="url(#g)"/><path d="M9 19h22M10 31v4m20-4v4M12 14V9h16v5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'},
          {test:/makeup|lipstick|skincare|skin care|perfume|fragrance|cosmetic/, bg:"#ffe4ef", a:"#fb7185", b:"#be185d", path:'<path d="M14 15h12v19H14z" fill="url(#g)"/><path d="M16 9h8v6h-8zM17 4h6v5h-6z" fill="#f9a8d4"/><path d="M14 22h12" stroke="#fff" stroke-width="2"/>'},
          {test:/grocery|groceries|vegetable|fruit|meat|fish|rice|drink|beverage|snack|bakery|food/, bg:"#dcfce7", a:"#86efac", b:"#16a34a", path:'<path d="M8 14h24l-2 20H10L8 14z" fill="url(#g)"/><path d="M14 14q-1-8 6-8 4 0 5 5M20 14q1-8 8-7" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="22" r="3" fill="#fff"/><circle cx="25" cy="25" r="3" fill="#fef08a"/>'},
          {test:/motorcycle|bike|bicycle|scooter/, bg:"#ffedd5", a:"#fb923c", b:"#c2410c", path:'<circle cx="10" cy="28" r="6" fill="none" stroke="url(#g)" stroke-width="4"/><circle cx="30" cy="28" r="6" fill="none" stroke="url(#g)" stroke-width="4"/><path d="M10 28l7-12 7 12H10l7-12h8l5 12M24 16h5" fill="none" stroke="#ea580c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'},
          {test:/car|automotive|vehicle|auto parts|spare parts/, bg:"#dbeafe", a:"#60a5fa", b:"#1d4ed8", path:'<path d="M7 22l3-10h20l4 10v10h-5v-4H12v4H7V22z" fill="url(#g)"/><path d="M13 15h14l3 6H11l2-6z" fill="#eff6ff"/><circle cx="13" cy="29" r="3" fill="#1e40af"/><circle cx="28" cy="29" r="3" fill="#1e40af"/>'},
          {test:/football|cricket|badminton|tennis|gym|fitness|sports|sport/, bg:"#ffedd5", a:"#fb923c", b:"#c2410c", path:'<circle cx="20" cy="20" r="15" fill="url(#g)"/><path d="M12 7l5 6-2 8-8 2m21-16l-5 6 2 8 8 2M15 33l5-7 5 7M17 13h6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>'},
          {test:/book|novel|textbook|stationery|education|pen|pencil|school|office supplies/, bg:"#e0e7ff", a:"#818cf8", b:"#4338ca", path:'<path d="M5 9q8-3 15 2v23q-7-5-15-2V9zm30 0q-8-3-15 2v23q7-5 15-2V9z" fill="url(#g)"/><path d="M20 11v23M9 15h6m10 0h6" stroke="#fff" stroke-width="2"/>'},
          {test:/toy|game|gaming|console|doll|puzzle/, bg:"#f3e8ff", a:"#c084fc", b:"#9333ea", path:'<rect x="5" y="12" width="30" height="19" rx="7" fill="url(#g)"/><path d="M13 21h8m-4-4v8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="27" cy="19" r="2" fill="#fff"/><circle cx="30" cy="25" r="2" fill="#fff"/>'},
          {test:/property|real estate|flat|apartment|land|plot|house/, bg:"#d9f7ef", a:"#2dd4bf", b:"#0f766e", path:'<path d="M5 18L20 6l15 12v15H24V22h-8v11H5V18z" fill="url(#g)"/><rect x="11" y="20" width="5" height="6" rx="1" fill="#fff"/><rect x="24" y="20" width="5" height="6" rx="1" fill="#fff"/>'},
          {test:/job|career|recruit|employment|cv|resume|freelance/, bg:"#dbeafe", a:"#60a5fa", b:"#1e40af", path:'<rect x="5" y="13" width="30" height="21" rx="4" fill="url(#g)"/><path d="M14 13V9a3 3 0 013-3h6a3 3 0 013 3v4M5 21h30M17 21v4h6v-4" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>'},
          {test:/pet|animal|bird|cat|dog|aquarium|livestock/, bg:"#ffedd5", a:"#fdba74", b:"#c2410c", path:'<path d="M20 18c-7-8-14-3-12 5 1 5 6 9 12 9s11-4 12-9c2-8-5-13-12-5z" fill="url(#g)"/><circle cx="10" cy="10" r="4" fill="#fb923c"/><circle cx="30" cy="10" r="4" fill="#fb923c"/><circle cx="5" cy="20" r="3" fill="#fdba74"/><circle cx="35" cy="20" r="3" fill="#fdba74"/>'},
          {test:/agriculture|farming|seed|fertilizer|plant|garden|nursery/, bg:"#dcfce7", a:"#4ade80", b:"#15803d", path:'<path d="M20 34V17M20 23C7 23 6 13 7 7c10 0 15 4 13 16zm0-5C20 7 29 5 34 6c1 10-4 15-14 12z" fill="url(#g)"/>'},
          {test:/travel|tour|hotel|ticket|transport|booking/, bg:"#dbeafe", a:"#38bdf8", b:"#1d4ed8", path:'<path d="M35 5L5 18l12 4 5 13 13-30z" fill="url(#g)"/><path d="M17 22l18-17M17 22l-2 10 7-9" fill="none" stroke="#fff" stroke-width="2"/>'},
          {test:/food delivery|restaurant|catering|cafe|fast food/, bg:"#ffedd5", a:"#fb923c", b:"#c2410c", path:'<path d="M7 18h26l-3 16H10L7 18z" fill="url(#g)"/><path d="M13 18q0-10 7-10t7 10M20 8V4" fill="none" stroke="#ea580c" stroke-width="3" stroke-linecap="round"/><path d="M14 25h12" stroke="#fff" stroke-width="2.5"/>'},
          {test:/music|instrument|guitar|keyboard|drum/, bg:"#f3e8ff", a:"#c084fc", b:"#7e22ce", path:'<path d="M24 8v19a6 6 0 11-4-5V12l14-4v15a6 6 0 11-4-5V5l-6 3z" fill="url(#g)"/>'},
          {test:/health|medical|medicine|pharmacy|clinic|hospital/, bg:"#dcfce7", a:"#4ade80", b:"#0f766e", path:'<rect x="6" y="6" width="28" height="28" rx="7" fill="url(#g)"/><path d="M17 20h6m-3-3v6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'},
          {test:/industrial|machinery|equipment|construction|tools|hardware/, bg:"#ffedd5", a:"#fbbf24", b:"#c2410c", path:'<path d="M8 33V18l9 5v-7l9 5V9h6v24H8z" fill="url(#g)"/><path d="M12 28h4m4 0h4m4 0h4" stroke="#fff" stroke-width="2"/>'},
          {test:/gift|craft|art|hobby|collectible/, bg:"#fce7f3", a:"#f472b6", b:"#a21caf", path:'<rect x="6" y="16" width="28" height="18" rx="3" fill="url(#g)"/><path d="M4 11h32v7H4z" fill="#ec4899"/><path d="M20 11c-9 0-10-8-4-8 4 0 4 8 4 8zm0 0c0-8 0-8 4-8 6 0 5 8-4 8z" fill="#f9a8d4"/>'}
        ];
        const theme = themes.find(t=>t.test.test(name)) || {bg:"#ffeadb",a:"#fb923c",b:"#c2410c",path:'<path d="M6 14l14-9 14 9v18H6V14z" fill="url(#g)"/><path d="M6 14h28M14 14v18m12-18v18" stroke="#fff1e6" stroke-width="2"/><path d="M17 5l3-3 3 3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'};
        const gradientId = "market-icon-gradient-" + String(item.id || name.replace(/[^a-z0-9]+/g,"-"));
        const artwork = theme.path.replace(/url\(#g\)/g, "url(#" + gradientId + ")");
        return '<span class="market-daraz-category-icon market-category-art" aria-hidden="true" style="--icon-bg:'+theme.bg+';--icon-a:'+theme.a+';--icon-b:'+theme.b+'"><svg viewBox="0 0 40 40" width="40" height="40" focusable="false" aria-hidden="true"><defs><linearGradient id="'+gradientId+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+theme.a+'"/><stop offset="1" stop-color="'+theme.b+'"/></linearGradient></defs>'+artwork+'</svg></span>';
      };
      const categoryPath = item => {
        const parts = [String(item.category_name || "").trim()];
        let parentId = Number(item.parent_id || 0);
        while (parentId) {
          const parent = rows.find(row => Number(row.id) === parentId);
          if (!parent) break;
          parts.unshift(String(parent.category_name || "").trim());
          parentId = Number(parent.parent_id || 0);
        }
        return parts.filter(Boolean).join(" > ");
      };
      if (!isCategoryPage) {
        if (sidebar) {
          sidebar.innerHTML = roots.map(root =>
            '<a href="/categories.html?category='+encodeURIComponent(String(root.id))+'" aria-label="'+escapeHtml(root.category_name)+' category">'+
            categoryVisual(root)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></a>'
          ).join("");
        }
        if (container) {
          container.innerHTML = roots.map(root =>
            '<a class="market-main-category-tile" href="/categories.html?category='+encodeURIComponent(String(root.id))+'" aria-label="'+escapeHtml(root.category_name)+' category">'+
            categoryVisual(root)+'<b>'+escapeHtml(root.category_name)+'</b></a>'
          ).join("");
          container.classList.add("market-cats-dynamic");
        }
        return;
      }
      if (!container) return;
      const requestedCategory = String(new URLSearchParams(window.location.search).get("category") || "").trim();
      const normalizeCategory = value => String(value || "").trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "");
      const matchesRequestedCategory = item =>
        (requestedCategory !== "" && Number.isFinite(Number(requestedCategory)) && Number(item.id) === Number(requestedCategory)) ||
        (requestedCategory !== "" && normalizeCategory(item.category_name) === normalizeCategory(requestedCategory));
      // Resolve from the complete API dataset, not only the displayed root list.
      // This also supports databases where top-level categories are nested under a
      // grouping row such as "Popular Categories for You".
      // Resolve the clicked main category directly from the API rows.
      // Do not depend on the root-list rendering/grouping map for navigation.
      let selectedRoot = rows.find(matchesRequestedCategory) || null;
      let selectedChild = null;
      let selectedProduct = null;
      let selectedLeaf = null;
      let adsForCurrentCategory = [];
      const renderItems = (items, className, dataAttribute, activeId) => items.map(item =>
        '<button type="button" class="'+className+(Number(item.id)===Number(activeId)?' active':'')+'" '+dataAttribute+'="'+Number(item.id)+'">'+
        categoryVisual(item)+'<span>'+escapeHtml(item.category_name)+'</span><b aria-hidden="true">›</b></button>'
      ).join("");
      const render = () => {
        let content = "";
        if (!selectedRoot) {
          content =
            '<div class="market-daraz-category-browser market-daraz-level-main">'+
              '<nav class="market-daraz-main-list" aria-label="Main categories">'+roots.map(root => '<a class="market-daraz-main-item" href="/categories.html?category='+encodeURIComponent(String(root.id))+'">'+categoryVisual(root,true)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></a>').join("")+'</nav>'+
            '</div>';
        } else if (selectedLeaf) {
          content =
            '<div class="market-daraz-category-browser market-daraz-level-leaf">'+
              '<section class="market-daraz-sub-panel">'+
                '<button type="button" class="market-daraz-back" data-back-leaf>← '+escapeHtml(selectedChild ? selectedChild.category_name : selectedRoot.category_name)+'</button>'+
                '<h3>'+escapeHtml(selectedLeaf.category_name)+'</h3>'+
                '<p class="market-daraz-empty">এই ক্যাটাগরির অনুমোদিত ও প্রকাশিত বিজ্ঞাপন নিচে দেখানো হবে।</p>'+
              '</section>'+
            '</div>';
        } else if (!selectedChild) {
          const kids = rows.filter(item => Number(item.parent_id) === Number(selectedRoot.id));
          content =
            '<div class="market-daraz-category-browser market-daraz-level-sub">'+
              '<section class="market-daraz-sub-panel">'+
                '<button type="button" class="market-daraz-back" data-back-main>← সব Main Category</button>'+
                '<h3>'+escapeHtml(selectedRoot.category_name)+'</h3>'+
                (kids.length ? '<nav class="market-daraz-main-list market-daraz-child-list" aria-label="'+escapeHtml(selectedRoot.category_name)+' subcategories">'+renderItems(kids,"market-daraz-main-item","data-sub-category",0)+'</nav>' : '<p class="market-daraz-empty">এই ক্যাটাগরিতে এখনো কোনো Subcategory যোগ করা হয়নি।</p>')+
              '</section>'+
            '</div>';
        } else {
          const products = children.get(Number(selectedChild.id)) || [];
          content =
            '<div class="market-daraz-category-browser market-daraz-level-products">'+
              '<section class="market-daraz-sub-panel">'+
                '<button type="button" class="market-daraz-back" data-back-sub>← '+escapeHtml(selectedRoot.category_name)+'</button>'+
                '<h3>'+escapeHtml(selectedChild.category_name)+'</h3>'+
                (products.length ? '<div class="market-daraz-product-grid">'+products.map(product =>
                  '<button type="button" class="market-daraz-product-item'+(Number(product.id)===Number(selectedProduct)?' active':'')+'" data-product-category="'+Number(product.id)+'">'+categoryVisual(product)+'<span>'+escapeHtml(product.category_name)+'</span></button>'
                ).join("")+'</div>' : '<p class="market-daraz-empty">এই Subcategory-তে এখনো Product Category যোগ করা হয়নি।</p>')+
              '</section>'+
            '</div>';
        }
        container.innerHTML = content;
        container.classList.add("market-cats-dynamic");
        if (selectedLeaf) renderCategoryAds(selectedLeaf);
      };
      async function submitCategoryAdOrder(ad) {
        if (!ad || !ad.id) return;
        const buyerName = (prompt("আপনার সম্পূর্ণ নাম লিখুন:", "") || "").trim();
        if (!buyerName) { alert("অর্ডার করতে আপনার নাম লিখতে হবে।"); return; }
        let settings;
        try {
          const response = await fetch(API_BASE + "/api/public-settings", {cache:"no-store"});
          const data = await response.json();
          if (!response.ok || !data.success) throw new Error(data.message || "Payment settings load করা যায়নি।");
          settings = data.settings || {};
        } catch (error) { alert(error.message || "Payment settings load করা যায়নি।"); return; }
        const methods = [];
        if (settings.codEnabled !== false) methods.push({key:"cod",label:"Cash on Delivery (COD)"});
        if (settings.bkashEnabled && settings.bkashNumber) methods.push({key:"bkash",label:"bKash"});
        if (settings.nagadEnabled && settings.nagadNumber) methods.push({key:"nagad",label:"Nagad"});
        if (settings.rocketEnabled && settings.rocketNumber) methods.push({key:"rocket",label:"Rocket"});
        if (settings.bankTransferEnabled && settings.bankTransferInstructions) methods.push({key:"bank",label:"Bank Transfer"});
        if (!methods.length) { alert("এই মুহূর্তে কোনো Payment Method চালু নেই। Admin-এর সঙ্গে যোগাযোগ করুন।"); return; }
        const choice = prompt("Payment Method বেছে নিন:\n" + methods.map((m,i)=>(i+1)+". "+m.label).join("\n") + "\n\nনম্বর লিখুন:", "1");
        if (choice === null) return;
        const selected = methods[Number(choice)-1];
        if (!selected) { alert("সঠিক Payment Method নির্বাচন করুন।"); return; }
        const phone = prompt("আপনার যোগাযোগের মোবাইল নম্বর দিন:", "");
        if (phone === null) return;
        if (!/^[+0-9][0-9\s-]{6,19}$/.test(phone.trim())) { alert("সঠিক মোবাইল নম্বর দিন।"); return; }
        const address = prompt("পণ্য পৌঁছে দেওয়ার সম্পূর্ণ ঠিকানা লিখুন:", "");
        if (address === null || !address.trim()) { alert("সঠিক Delivery Address দিন।"); return; }
        const body = {items:[{ad_id:Number(ad.id),quantity:1}],buyer_name:buyerName,buyer_phone:phone.trim(),delivery_address:address.trim(),payment_method:selected.key==="cod"?"cod":"online"};
        if (selected.key !== "cod") {
          const info = selected.key==="bkash" ? "bKash Number: "+settings.bkashNumber : selected.key==="nagad" ? "Nagad Number: "+settings.nagadNumber : selected.key==="rocket" ? "Rocket Number: "+settings.rocketNumber : "Bank Transfer Instructions:\n"+settings.bankTransferInstructions;
          alert("পেমেন্ট সম্পন্ন করে নিচের তথ্য দিন।\n"+info);
          const payer = prompt("যে নামে পেমেন্ট করেছেন সেই নাম লিখুন:", "");
          if (payer === null || !payer.trim()) return;
          const payerPhone = prompt("যে নম্বর থেকে পেমেন্ট করেছেন:", "");
          if (payerPhone === null || !/^[+0-9][0-9\s-]{6,19}$/.test(payerPhone.trim())) { alert("সঠিক Payment Sender Number দিন।"); return; }
          const trx = prompt("Transaction ID লিখুন:", "");
          if (trx === null || !trx.trim()) return;
          body.online_method=selected.key; body.payer_name=payer.trim(); body.payer_phone=payerPhone.trim(); body.transaction_id=trx.trim();
        } else if (!confirm("COD Order Request Admin-এর কাছে পাঠাবেন? পণ্যের দাম ও Delivery Charge ডেলিভারির সময় পরিশোধ করবেন।")) return;
        try {
          const response = await fetch(API_BASE + "/api/orders", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
          const data = await response.json().catch(()=>({}));
          if (!response.ok || !data.success) throw new Error(data.message || "Order request পাঠানো যায়নি।");
          alert("আপনার Order Request Admin-এর কাছে পাঠানো হয়েছে। Order ID: "+(data.order_number || data.order_id || "—"));
        } catch (error) { alert(error.message || "Order request পাঠানো যায়নি।"); }
      }
      async function renderCategoryAds(category) {
        let results = document.getElementById("categoryAdResults");
        if (!results) { results = document.createElement("section"); results.id = "categoryAdResults"; results.className = "category-ad-results"; container.appendChild(results); }
        results.replaceChildren();
        const heading = document.createElement("h3"); heading.textContent = category.category_name + " — বিজ্ঞাপন"; results.appendChild(heading);
        const status = document.createElement("p"); status.textContent = "অনুমোদিত বিজ্ঞাপন লোড হচ্ছে..."; results.appendChild(status);
        try {
          const response = await fetch(API_BASE + "/api/ads?marketplace_refresh=20261228-category", {headers:{"Accept":"application/json"},cache:"no-store",mode:"cors",credentials:"omit"});
          const data = await response.json();
          if (!response.ok || !data || data.success !== true || !Array.isArray(data.ads)) throw new Error("Ads unavailable");
          const path = categoryPath(category);
          const normalizePart = value => String(value || "").trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "");
          const wantedParts = path.split(">").map(part => normalizePart(part)).filter(Boolean);
          const leafName = normalizePart(category.category_name);
          const ads = data.ads.filter(ad => {
            const adParts = String(ad.category || "").split(">").map(part => normalizePart(part)).filter(Boolean);
            if (!adParts.length) return false;
            // Accept the complete category path, a shortened stored path such as
            // "Women > Undergarments", or a legacy leaf-only value "Undergarments".
            const pathMatches = adParts.length >= wantedParts.length &&
              wantedParts.every((part, index) => adParts[adParts.length - wantedParts.length + index] === part);
            const leafOnlyMatches = adParts.length === 1 && adParts[0] === leafName;
            return pathMatches || leafOnlyMatches;
          });
          adsForCurrentCategory = ads;
          results.replaceChildren(heading);
          if (!ads.length) { const empty = document.createElement("p"); empty.textContent = "এই ক্যাটাগরিতে এখনো কোনো অনুমোদিত ও প্রকাশিত বিজ্ঞাপন নেই।"; results.appendChild(empty); return; }
          const grid = document.createElement("div"); grid.className = "category-ad-grid";
          ads.forEach(ad => {
            const card = document.createElement("article"); card.className = "category-ad-card";
            const imageUrl = Array.isArray(ad.images) && ad.images.length ? (ad.images[0].image_url || ad.images[0].secure_url || "") : "";
            if (imageUrl.startsWith("https://res.cloudinary.com/") || imageUrl.startsWith("https://images.pexels.com/")) { const img = document.createElement("img"); img.src = imageUrl; img.alt = ad.title || "বিজ্ঞাপনের ছবি"; img.loading = "lazy"; card.appendChild(img); }
            const title = document.createElement("h4"); title.textContent = ad.title || "বিজ্ঞাপন";
            const price = document.createElement("p"); price.className = "category-ad-price"; price.textContent = ad.price === null || ad.price === undefined || ad.price === "" ? "দাম আলোচনা সাপেক্ষে" : "৳" + Number(ad.price).toLocaleString("en-BD");
            const desc = document.createElement("p"); desc.className = "category-ad-description"; desc.textContent = ad.description || "বিস্তারিত তথ্য দেওয়া হয়নি।"; card.append(title, price, desc);
            if (ad.location) { const loc = document.createElement("small"); loc.textContent = "📍 " + ad.location; card.appendChild(loc); }
            const actions = document.createElement("div"); actions.className = "category-ad-actions";
            const details = document.createElement("button"); details.type = "button"; details.textContent = "Details"; details.dataset.categoryCardAction = "details"; details.dataset.adId = String(ad.id);
            const wish = document.createElement("button"); wish.type = "button"; wish.textContent = "♡ Wishlist"; wish.dataset.categoryCardAction = "wishlist"; wish.dataset.adId = String(ad.id);
            const cart = document.createElement("button"); cart.type = "button"; cart.textContent = "🛒 Cart"; cart.dataset.categoryCardAction = "cart"; cart.dataset.adId = String(ad.id);
            const buy = document.createElement("button"); buy.type = "button"; buy.className = "category-ad-buy"; buy.textContent = "Buy Now"; buy.dataset.buyAdId = String(ad.id);
            actions.append(details, wish, cart, buy); card.appendChild(actions);
            grid.appendChild(card);
          });
          results.appendChild(grid);
        } catch (error) { status.textContent = "বিজ্ঞাপন লোড করা যায়নি। আবার চেষ্টা করুন।"; }
      }
      container.addEventListener("click", event => {
        const buyButton = event.target.closest("[data-buy-ad-id]");
        if (buyButton) {
          const selectedAd = adsForCurrentCategory.find(item => Number(item.id) === Number(buyButton.dataset.buyAdId));
          if (selectedAd) submitCategoryAdOrder(selectedAd);
          return;
        }
        const cardAction = event.target.closest("[data-category-card-action]");
        if (cardAction) {
          const adId = String(cardAction.dataset.adId || "");
          const cardAd = adsForCurrentCategory.find(item => String(item.id) === adId);
          if (!cardAd) return;
          if (cardAction.dataset.categoryCardAction === "details") {
            const card = cardAction.closest(".category-ad-card");
            const opened = card.classList.toggle("details-open");
            cardAction.textContent = opened ? "Hide Details" : "Details";
          } else {
            const storageKey = cardAction.dataset.categoryCardAction === "wishlist" ? "smarttools_market_wishlist" : "smarttools_market_cart";
            try {
              const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
              const values = Array.isArray(saved) ? saved.map(String) : [];
              if (!values.includes(adId)) values.push(adId);
              localStorage.setItem(storageKey, JSON.stringify(values));
              cardAction.textContent = cardAction.dataset.categoryCardAction === "wishlist" ? "♥ Saved" : "✓ Added";
              alert(cardAction.dataset.categoryCardAction === "wishlist" ? "Wishlist-এ যোগ হয়েছে।" : "Cart-এ যোগ হয়েছে।");
            } catch (_) { alert("এই মুহূর্তে সংরক্ষণ করা যায়নি।"); }
          }
          return;
        }
        const main = event.target.closest("[data-main-category]");
        if (main) {
          selectedRoot = roots.find(root => Number(root.id) === Number(main.dataset.mainCategory)) || null;
          selectedChild = null;
          selectedProduct = null;
          selectedLeaf = null;
          const url = new URL(window.location.href);
          if (selectedRoot) url.searchParams.set("category", String(selectedRoot.id));
          window.history.replaceState({}, "", url);
          render();
          return;
        }
        if (event.target.closest("[data-back-main]")) {
          selectedRoot = null;
          selectedChild = null;
          selectedProduct = null;
          const url = new URL(window.location.href);
          url.searchParams.delete("category");
          window.history.replaceState({}, "", url);
          render();
          return;
        }
        const sub = event.target.closest("[data-sub-category]");
        if (sub) {
          const chosenSubcategory = (children.get(Number(selectedRoot.id)) || []).find(item => Number(item.id) === Number(sub.dataset.subCategory)) || null;
          if (!chosenSubcategory) return;
          const nestedCategories = children.get(Number(chosenSubcategory.id)) || [];
          if (!nestedCategories.length) { selectedLeaf = chosenSubcategory; render(); return; }
          selectedChild = chosenSubcategory;
          selectedProduct = null;
          selectedLeaf = null;
          render();
          return;
        }
        if (event.target.closest("[data-back-leaf]")) {
          selectedLeaf = null;
          selectedProduct = null;
          render();
          return;
        }
        if (event.target.closest("[data-back-sub]")) {
          selectedChild = null;
          selectedProduct = null;
          selectedLeaf = null;
          render();
          return;
        }
        const product = event.target.closest("[data-product-category]");
        if (product) {
          const chosenProductCategory = children.get(Number(selectedChild.id))?.find(item => Number(item.id) === Number(product.dataset.productCategory));
          if (!chosenProductCategory) return;
          selectedProduct = Number(chosenProductCategory.id);
          selectedLeaf = chosenProductCategory;
          render();
        }
      });
      render();
    } catch (error) {
      console.warn("Marketplace categories could not be loaded.", error);
      if (container) container.innerHTML = '<p class="market-daraz-empty">ক্যাটাগরি লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।</p>';
      if (sidebar) sidebar.innerHTML = '<p class="market-daraz-empty">ক্যাটাগরি লোড করা যায়নি।</p>';
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",loadCategories,{once:true});
  else loadCategories();
})();