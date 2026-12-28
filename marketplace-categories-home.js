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
      const roots = children.get(0) || [];
      if (!roots.length) return;
      const renderItem = (item, nested) => {
        const id = Number(item.id);
        const kids = children.get(id) || [];
        const image = String(item.image_url || "").trim();
        const visual = image
          ? '<img class="market-dynamic-category-image" src="'+escapeHtml(image)+'" alt="" loading="lazy">'
          : '<span class="market-dynamic-category-icon">'+icon+'</span>';
        const subcats = kids.length ? '<div class="market-dynamic-subcategories">'+kids.map(child => {
          const grand = children.get(Number(child.id)) || [];
          return '<div class="market-dynamic-subcategory"><button type="button" data-market-category="'+escapeHtml(child.category_name)+'">'+escapeHtml(child.category_name)+'</button>'+
            (grand.length ? '<div class="market-dynamic-product-categories">'+grand.map(last => '<button type="button" data-market-category="'+escapeHtml(last.category_name)+'">'+escapeHtml(last.category_name)+'</button>').join("")+'</div>' : '')+
            '</div>';
        }).join("")+'</div>' : '';
        return '<div class="market-dynamic-category'+(nested?' nested':'')+'" role="group">'+
          '<button class="market-dynamic-category-main" type="button" data-market-category="'+escapeHtml(item.category_name)+'">'+visual+'<b>'+escapeHtml(item.category_name)+'</b></button>'+subcats+'</div>';
      };
      container.innerHTML = roots.map(item => renderItem(item,false)).join("");
      container.classList.add("market-cats-dynamic");
    } catch (error) {
      console.warn("Homepage categories could not be loaded; keeping default categories.", error);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",loadCategories,{once:true});
  else loadCategories();
})();
