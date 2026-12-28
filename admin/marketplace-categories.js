"use strict";
(() => {
  const API_BASE = "https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const TOKEN_KEY = "smarttools_bd_admin_token";
  const $ = id => document.getElementById(id);
  let categories = [];
  const safe = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  async function api(path, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY) || "";
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: {"Content-Type":"application/json", ...(token ? {Authorization:"Bearer "+token} : {}), ...(options.headers || {})}
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.message || "Request failed.");
    return data;
  }
  function message(text, ok = false) {
    const node = $("marketplaceCategoryMessage");
    if (node) { node.textContent = text; node.style.color = ok ? "#28d99a" : "#ffbd4a"; }
  }
  function render() {
    const body = $("marketplaceCategoriesBody");
    const parent = $("marketplaceCategoryForm")?.elements.namedItem("parent_id");
    if (!body || !parent) return;
    const selected = parent.value;
    parent.innerHTML = '<option value="">Main Category (কোনো Parent নেই)</option>' +
      categories.filter(item => Number(item.level) < 3 && Number(item.id) !== Number($("marketplaceCategoryForm")?.elements.namedItem("id")?.value || 0)).map(item =>
        '<option value="'+Number(item.id)+'">'+("— ".repeat(Math.max(0,Number(item.level)-1)))+safe(item.category_name)+' (Level '+Number(item.level)+')</option>'
      ).join("");
    if (categories.some(item => String(item.id) === selected)) parent.value = selected;
    if (!categories.length) {
      body.innerHTML = '<tr><td colspan="6">এখনো কোনো Category যোগ করা হয়নি।</td></tr>';
      return;
    }
    body.innerHTML = categories.map(item => '<tr>'+
      '<td><strong>'+safe(item.category_name)+'</strong>'+(item.image_url ? '<br><small>Image set</small>' : '')+'</td>'+
      '<td>'+Number(item.level)+'</td><td>'+safe(item.parent_name || "—")+'</td>'+
      '<td>'+ (Number(item.is_active) ? "Active" : "Inactive")+'</td><td>'+Number(item.sort_order || 0)+'</td>'+
      '<td><button type="button" class="action-btn" data-category-edit="'+Number(item.id)+'">Edit</button> '+
      '<button type="button" class="action-btn danger" data-category-delete="'+Number(item.id)+'">Delete</button></td></tr>'
    ).join("");
  }
  async function load() {
    const body = $("marketplaceCategoriesBody");
    if (body) body.innerHTML = '<tr><td colspan="6">Loading...</td></tr>';
    try {
      const result = await api("/api/admin/categories");
      categories = result.categories || [];
      render();
      message(categories.length+"টি Category পাওয়া গেছে।", true);
    } catch (error) {
      if (body) body.innerHTML = '<tr><td colspan="6">'+safe(error.message)+'</td></tr>';
      message(error.message);
    }
  }
  function resetForm() {
    const form = $("marketplaceCategoryForm");
    if (!form) return;
    form.reset();
    form.elements.namedItem("id").value = "";
    form.elements.namedItem("sort_order").value = "0";
    render();
    $("saveMarketplaceCategory").textContent = "Save Category";
    message("নতুন Category যোগ করতে তথ্য লিখুন।");
  }
  function initialize() {
    const form = $("marketplaceCategoryForm");
    if (!form) return;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form).entries());
      const payload = {
        id: values.id ? Number(values.id) : undefined,
        category_name: values.category_name,
        parent_id: values.parent_id && Number.isInteger(Number(values.parent_id)) && Number(values.parent_id) > 0 ? Number(values.parent_id) : null,
        image_url: values.image_url,
        sort_order: Number(values.sort_order || 0),
        is_active: values.is_active === "1"
      };
      const button = $("saveMarketplaceCategory");
      button.disabled = true;
      try {
        const result = await api("/api/admin/categories", {method:"POST",body:JSON.stringify(payload)});
        message(result.message || "Saved.", true);
        resetForm();
        await load();
      } catch (error) { message(error.message); }
      finally { button.disabled = false; }
    });
    $("cancelMarketplaceCategoryEdit")?.addEventListener("click", resetForm);
    $("refreshMarketplaceCategories")?.addEventListener("click", load);
    $("seedMarketplaceCategories")?.addEventListener("click", async event => {
      const button = event.currentTarget;
      if (!confirm("১৩টি Main Category এবং তাদের Subcategory ও Product Category যোগ করবেন? আগে থাকা Category বা Advertisement মুছে ফেলা হবে না।")) return;
      button.disabled = true;
      button.textContent = "Category যোগ হচ্ছে...";
      try {
        const result = await api("/api/admin/categories/seed-defaults", {method:"POST",body:"{}"});
        message((result.message || "Default categories যোগ হয়েছে।")+" নতুন যোগ হয়েছে: "+Number(result.added||0)+"টি।", true);
        await load();
      } catch (error) { message(error.message); }
      finally { button.disabled = false; button.textContent = "১৩টি Default Main Category + Subcategory যোগ করুন"; }
    });
    $("marketplaceCategoriesBody")?.addEventListener("click", async event => {
      const edit = event.target.closest("[data-category-edit]");
      const remove = event.target.closest("[data-category-delete]");
      if (edit) {
        const item = categories.find(row => Number(row.id) === Number(edit.dataset.categoryEdit));
        if (!item) return;
        form.elements.namedItem("id").value = item.id;
        render();
        form.elements.namedItem("category_name").value = item.category_name || "";
        form.elements.namedItem("parent_id").value = item.parent_id || "";
        form.elements.namedItem("image_url").value = item.image_url || "";
        form.elements.namedItem("sort_order").value = item.sort_order || 0;
        form.elements.namedItem("is_active").value = Number(item.is_active) ? "1" : "0";
        $("saveMarketplaceCategory").textContent = "Update Category";
        message("Category edit mode চালু হয়েছে।");
        window.scrollTo({top:0,behavior:"smooth"});
      } else if (remove) {
        const id = Number(remove.dataset.categoryDelete);
        if (!confirm("এই Category Delete করবেন?")) return;
        remove.disabled = true;
        try { const result = await api("/api/admin/categories?id="+id,{method:"DELETE"}); message(result.message || "Deleted.",true); await load(); }
        catch(error) { message(error.message); remove.disabled = false; }
      }
    });
    document.querySelectorAll('.nav-btn[data-page="marketplaceCategoriesPage"]').forEach(button => button.addEventListener("click", load));
    $("marketplaceCategoriesPage")?.addEventListener("visibilitychange", () => {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, {once:true});
  else initialize();
})();
