"use strict";
(() => {
  const API_BASE = "https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const container = document.querySelector(".market-cats");
  const sidebar = document.querySelector(".home-category-sidebar-list");
  if (!container && !sidebar) return;
  const isCategoryPage = /(?:^|\/)categories\.html$/i.test(window.location.pathname);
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
            '<a href="/categories.html?category='+Number(root.id)+'" aria-label="'+escapeHtml(root.category_name)+' category">'+
            categoryVisual(root)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></a>'
          ).join("");
        }
        if (container) {
          container.innerHTML = roots.map(root =>
            '<a class="market-main-category-tile" href="/categories.html?category='+Number(root.id)+'" aria-label="'+escapeHtml(root.category_name)+' category">'+
            categoryVisual(root)+'<b>'+escapeHtml(root.category_name)+'</b></a>'
          ).join("");
          container.classList.add("market-cats-dynamic");
        }
        return;
      }
      if (!container) return;
      const requestedId = Number(new URLSearchParams(window.location.search).get("category") || 0);
      let selectedRoot = roots.find(root => Number(root.id) === requestedId) || roots[0];
      const renderSubcategories = root => {
        const kids = children.get(Number(root.id)) || [];
        if (!kids.length) return '<p class="market-daraz-empty">এই ক্যাটাগরিতে এখনো কোনো Subcategory যোগ করা হয়নি।</p>';
        return '<div class="market-daraz-sub-grid">'+kids.map(child => {
          const grand = children.get(Number(child.id)) || [];
          const childPath = categoryPath(child);
          return '<section class="market-daraz-subgroup">'+
            '<button type="button" class="market-daraz-subtitle" data-market-category="'+escapeHtml(childPath)+'">'+
            categoryVisual(child)+'<b>'+escapeHtml(child.category_name)+'</b></button>'+
            (grand.length ? '<div class="market-daraz-product-links">'+grand.map(last =>
              '<button type="button" data-market-category="'+escapeHtml(categoryPath(last))+'">'+escapeHtml(last.category_name)+'</button>'
            ).join("")+'</div>' : '')+
            '</section>';
        }).join("")+'</div>';
      };
      const render = () => {
        const mainItems = roots.map(root =>
          '<button type="button" class="market-daraz-main-item'+(Number(root.id)===Number(selectedRoot.id)?' active':'')+'" data-main-category="'+Number(root.id)+'" aria-expanded="'+(Number(root.id)===Number(selectedRoot.id))+'">'+
          categoryVisual(root)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></button>'
        ).join("");
        container.innerHTML =
          '<div class="market-daraz-category-browser">'+
            '<nav class="market-daraz-main-list" aria-label="Main categories">'+mainItems+'</nav>'+
            '<section class="market-daraz-sub-panel" aria-live="polite">'+
              '<h3>'+escapeHtml(selectedRoot.category_name)+'</h3>'+
              renderSubcategories(selectedRoot)+
            '</section>'+
          '</div>';
        container.classList.add("market-cats-dynamic");
      };
      container.addEventListener("click", event => {
        const main = event.target.closest("[data-main-category]");
        if (!main) return;
        const next = roots.find(root => Number(root.id) === Number(main.dataset.mainCategory));
        if (!next) return;
        selectedRoot = next;
        render();
        const url = new URL(window.location.href);
        url.searchParams.set("category", String(next.id));
        window.history.replaceState({}, "", url);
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