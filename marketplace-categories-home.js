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
      const categoryVisual = item => {
        const image = String(item.image_url || "").trim();
        return image
          ? '<img class="market-daraz-category-image" src="'+escapeHtml(image)+'" alt="" loading="lazy">'
          : '<span class="market-daraz-category-icon" aria-hidden="true">'+categoryEmoji(item.category_name)+'</span>';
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
      const renderItems = (items, className, dataAttribute, activeId) => items.map(item =>
        '<button type="button" class="'+className+(Number(item.id)===Number(activeId)?' active':'')+'" '+dataAttribute+'="'+Number(item.id)+'">'+
        categoryVisual(item)+'<span>'+escapeHtml(item.category_name)+'</span><b aria-hidden="true">›</b></button>'
      ).join("");
      const render = () => {
        let content = "";
        if (!selectedRoot) {
          content =
            '<div class="market-daraz-category-browser market-daraz-level-main">'+
              '<nav class="market-daraz-main-list" aria-label="Main categories">'+roots.map(root => '<a class="market-daraz-main-item" href="/categories.html?category='+encodeURIComponent(String(root.id))+'">'+categoryVisual(root)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></a>').join("")+'</nav>'+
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
          results.replaceChildren(heading);
          if (!ads.length) { const empty = document.createElement("p"); empty.textContent = "এই ক্যাটাগরিতে এখনো কোনো অনুমোদিত ও প্রকাশিত বিজ্ঞাপন নেই।"; results.appendChild(empty); return; }
          const grid = document.createElement("div"); grid.className = "category-ad-grid";
          ads.forEach(ad => {
            const card = document.createElement("article"); card.className = "category-ad-card";
            const imageUrl = Array.isArray(ad.images) && ad.images.length ? (ad.images[0].image_url || ad.images[0].secure_url || "") : "";
            if (imageUrl.startsWith("https://res.cloudinary.com/") || imageUrl.startsWith("https://images.pexels.com/")) { const img = document.createElement("img"); img.src = imageUrl; img.alt = ad.title || "বিজ্ঞাপনের ছবি"; img.loading = "lazy"; card.appendChild(img); }
            const title = document.createElement("h4"); title.textContent = ad.title || "বিজ্ঞাপন";
            const price = document.createElement("p"); price.className = "category-ad-price"; price.textContent = ad.price === null || ad.price === undefined || ad.price === "" ? "দাম আলোচনা সাপেক্ষে" : "৳" + Number(ad.price).toLocaleString("en-BD");
            const desc = document.createElement("p"); desc.textContent = ad.description || ""; card.append(title, price, desc);
            if (ad.location) { const loc = document.createElement("small"); loc.textContent = "📍 " + ad.location; card.appendChild(loc); }
            grid.appendChild(card);
          });
          results.appendChild(grid);
        } catch (error) { status.textContent = "বিজ্ঞাপন লোড করা যায়নি। আবার চেষ্টা করুন।"; }
      }
      container.addEventListener("click", event => {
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