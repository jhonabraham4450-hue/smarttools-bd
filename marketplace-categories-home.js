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
            '<a href="/categories.html?category='+encodeURIComponent(String(root.category_name || "").trim())+'" aria-label="'+escapeHtml(root.category_name)+' category">'+
            categoryVisual(root)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></a>'
          ).join("");
        }
        if (container) {
          container.innerHTML = roots.map(root =>
            '<a class="market-main-category-tile" href="/categories.html?category='+encodeURIComponent(String(root.category_name || "").trim())+'" aria-label="'+escapeHtml(root.category_name)+' category">'+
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
      const renderItems = (items, className, dataAttribute, activeId) => items.map(item =>
        '<button type="button" class="'+className+(Number(item.id)===Number(activeId)?' active':'')+'" '+dataAttribute+'="'+Number(item.id)+'">'+
        categoryVisual(item)+'<span>'+escapeHtml(item.category_name)+'</span><b aria-hidden="true">›</b></button>'
      ).join("");
      const render = () => {
        let content = "";
        if (!selectedRoot) {
          content =
            '<div class="market-daraz-category-browser market-daraz-level-main">'+
              '<nav class="market-daraz-main-list" aria-label="Main categories">'+roots.map(root => '<a class="market-daraz-main-item" href="/categories.html?category='+encodeURIComponent(String(root.category_name || "").trim())+'">'+categoryVisual(root)+'<span>'+escapeHtml(root.category_name)+'</span><b aria-hidden="true">›</b></a>').join("")+'</nav>'+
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
      };
      container.addEventListener("click", event => {
        const main = event.target.closest("[data-main-category]");
        if (main) {
          selectedRoot = roots.find(root => Number(root.id) === Number(main.dataset.mainCategory)) || null;
          selectedChild = null;
          selectedProduct = null;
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
          if (!nestedCategories.length) {
            window.location.href = "/?market_category=" + encodeURIComponent(categoryPath(chosenSubcategory)) + "#marketplace";
            return;
          }
          selectedChild = chosenSubcategory;
          selectedProduct = null;
          render();
          return;
        }
        if (event.target.closest("[data-back-sub]")) {
          selectedChild = null;
          selectedProduct = null;
          render();
          return;
        }
        const product = event.target.closest("[data-product-category]");
        if (product) {
          const chosenProductCategory = children.get(Number(selectedChild.id))?.find(item => Number(item.id) === Number(product.dataset.productCategory));
          if (!chosenProductCategory) return;
          window.location.href = "/?market_category=" + encodeURIComponent(categoryPath(chosenProductCategory)) + "#marketplace";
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