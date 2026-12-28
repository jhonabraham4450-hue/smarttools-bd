"use strict";
(() => {
  const API_BASE = "https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const container = document.querySelector(".market-cats");
  if (!container) return;
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const icon = '<svg class="ui-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  async function loadCategories() {
    try {
      const response = await fetch(API_BASE + "/api/marketplace-categories?homepage=1", {headers:{"Accept":"application/json"},cache:"no-store",mode:"cors",credentials:"omit"});
      if (!response.ok) return;
      const data = await response.json();
      if (!data || data.success !== true || !Array.isArray(data.categories) || !data.categories.length) return;
      const rows = data.categories;
      const children = new Map();
      rows.forEach(item => {
        const key = Number(item.parent_id || 0);
        if (!children.has(key)) children.set(key, []);
        children.get(key).push(item);
      });
      let roots = children.get(0) || [];
      if (!roots.length) return;
      // Older setup may have saved the display heading as a category.
      // Promote its children to top-level navigation without changing stored ads.
      const headingNode = roots.find(item => String(item.category_name || "").trim().toLowerCase() === "popular categories for you");
      if (headingNode) {
        const promoted = children.get(Number(headingNode.id)) || [];
        if (promoted.length) roots = promoted;
      }
      let selectedRoot = roots[0];
      const renderDetails = root => {
        const kids = children.get(Number(root.id)) || [];
        if (!kids.length) return '<p class="market-category-empty">এই Category-তে এখনো Subcategory যোগ করা হয়নি।</p>';
        return kids.map(child => {
          const grand = children.get(Number(child.id)) || [];
          const image = String(child.image_url || "").trim();
          const visual = image ? '<img src="'+escapeHtml(image)+'" alt="" loading="lazy">' : '<span class="market-category-sub-icon">›</span>';
          return '<section class="market-category-subgroup">'+
            '<button type="button" class="market-category-subtitle" data-market-category="'+escapeHtml(child.category_name)+'">'+visual+'<b>'+escapeHtml(child.category_name)+'</b><span>›</span></button>'+
            (grand.length ? '<div class="market-category-products">'+grand.map(last => '<button type="button" data-market-category="'+escapeHtml(last.category_name)+'">'+escapeHtml(last.category_name)+'</button>').join("")+'</div>' : '')+
            '</section>';
        }).join("");
      };
      const renderBrowser = () => {
        const tileMarkup = roots.map(root => {
          const image = String(root.image_url || "").trim();
          const visual = image
            ? '<img src="'+escapeHtml(image)+'" alt="" loading="lazy">'
            : '<span class="market-category-tile-symbol" aria-hidden="true">✦</span>';
          return '<button type="button" class="market-category-tile'+(Number(root.id)===Number(selectedRoot.id)?' active':'')+'" data-main-category="'+Number(root.id)+'" data-market-category="'+escapeHtml(root.category_name)+'">'+
            visual+'<b>'+escapeHtml(root.category_name)+'</b></button>';
        }).join("");
        container.innerHTML = '<div class="market-category-tile-row" aria-label="Popular categories">'+tileMarkup+'</div>'+
          '<div class="market-category-sub-panel"><h3>'+escapeHtml(selectedRoot.category_name)+'</h3>'+renderDetails(selectedRoot)+'</div>';
        container.classList.add("market-cats-dynamic");
      };
      container.addEventListener("click", event => {
        const main = event.target.closest("[data-main-category]");
        if (!main) return;
        const next = roots.find(root => Number(root.id) === Number(main.dataset.mainCategory));
        if (!next) return;
        selectedRoot = next;
        renderBrowser();
      });
      renderBrowser();
    } catch (error) {
      console.warn("Homepage categories could not be loaded; keeping default categories.", error);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",loadCategories,{once:true});
  else loadCategories();
})();
