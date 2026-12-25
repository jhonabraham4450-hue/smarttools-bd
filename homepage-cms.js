
(function(){
  "use strict";
  const API="https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeLink=v=>/^(https:\/\/|\/|#)/i.test(String(v||""))?String(v):"#";
  function mediaMarkup(item,cls){
    if(!item.media_url)return "";
    if(item.media_type==="video")return '<video class="'+cls+'" autoplay muted loop playsinline preload="metadata"><source src="'+esc(item.media_url)+'"></video>';
    return '<img class="'+cls+'" src="'+esc(item.media_url)+'" alt="" loading="lazy">';
  }
  function render(items){
    const banners=items.filter(x=>x.content_type==="banner");
    const offers=items.filter(x=>x.content_type==="offer");
    const tickers=items.filter(x=>x.content_type==="ticker");
    const oldHero=document.querySelector("main > .hero");
    if(banners.length&&oldHero){
      const wrap=document.createElement("section");wrap.className="home-cms-slider";wrap.id="homeCmsSlider";
      wrap.innerHTML=banners.map((x,i)=>'<article class="home-cms-slide template-'+esc(x.template_key||"gradient-purple")+'" '+(i?'hidden':'')+'>'+mediaMarkup(x,"home-cms-media")+'<div class="home-cms-copy"><div class="eyebrow">SMARTTOOLS BD • FEATURED</div><h1>'+esc(x.title||"SmartTools BD")+'</h1><p>'+esc(x.body||"Smart tools for everyday life.")+'</p>'+(x.button_label?'<a class="home-cms-cta" href="'+esc(safeLink(x.button_url))+'">'+esc(x.button_label)+'</a>':'')+'</div></article>').join("")+'<div class="home-cms-dots">'+banners.map((x,i)=>'<button type="button" aria-label="Slide '+(i+1)+'" data-slide="'+i+'" class="'+(!i?'active':'')+'"></button>').join("")+'</div><div class="home-cms-controls"><button type="button" data-prev aria-label="Previous">‹</button><button type="button" data-next aria-label="Next">›</button></div>';
      // Keep the original homepage hero intact; CMS banners appear above it.
      oldHero.insertAdjacentElement("beforebegin",wrap);
      let current=0,timer;
      const slides=[...wrap.querySelectorAll(".home-cms-slide")],dots=[...wrap.querySelectorAll("[data-slide]")];
      const show=n=>{current=(n+slides.length)%slides.length;slides.forEach((el,i)=>el.hidden=i!==current);dots.forEach((el,i)=>el.classList.toggle("active",i===current));};
      const restart=()=>{clearInterval(timer);if(slides.length>1)timer=setInterval(()=>show(current+1),3000);};
      wrap.addEventListener("click",e=>{if(e.target.closest("[data-prev]")){show(current-1);restart();}if(e.target.closest("[data-next]")){show(current+1);restart();}const dot=e.target.closest("[data-slide]");if(dot){show(Number(dot.dataset.slide));restart();}});
      restart();
    }
    if(tickers.length){
      const ticker=document.createElement("div");ticker.className="home-cms-ticker";ticker.setAttribute("aria-label","Latest updates");
      ticker.innerHTML='<span class="home-cms-ticker-label">LATEST NEWS</span><div class="home-cms-ticker-window"><div class="home-cms-ticker-track">'+tickers.map(x=>'<span>◆ '+esc(x.body||x.title)+'</span>').join("")+'</div></div>';
      const slider=document.getElementById("homeCmsSlider")||oldHero;
      if(slider)slider.insertAdjacentElement("afterend",ticker);
    }
    if(offers.length){
      const section=document.createElement("section");section.className="home-cms-offers";
      section.innerHTML='<h2>🎁 Special Offers</h2><div class="home-cms-offer-grid">'+offers.map(x=>'<article class="home-cms-offer template-'+esc(x.template_key||"gradient-purple")+'">'+mediaMarkup(x,"home-cms-media")+'<div class="home-cms-copy"><h3>'+esc(x.title)+'</h3><p>'+esc(x.body)+'</p>'+(x.button_label?'<a class="home-cms-cta" href="'+esc(safeLink(x.button_url))+'">'+esc(x.button_label)+'</a>':'')+'</div></article>').join("")+'</div>';
      const ticker=document.querySelector(".home-cms-ticker");const target=ticker||document.getElementById("homeCmsSlider")||oldHero;
      if(target)target.insertAdjacentElement("afterend",section);
    }
  }
  fetch(API+"/api/homepage-content",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{if(data&&data.success&&Array.isArray(data.items))render(data.items);}).catch(()=>{});
})();
