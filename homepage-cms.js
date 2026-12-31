(function(){
  "use strict";
  const API="https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function trustedMediaUrl(value, mediaType){
    try{
      const u=new URL(String(value||""));
      const typePath=mediaType==="image" ? "/image/upload/" : mediaType==="video" ? "/video/upload/" : "";
      return u.protocol==="https:" && u.hostname==="res.cloudinary.com" && !u.username && !u.password && !u.port && !!typePath && u.pathname.includes(typePath) ? u.href : "";
    }catch(_){return "";}
  }
  function mediaMarkup(item){
    const url=trustedMediaUrl(item.media_url,item.media_type);
    if(!url)return '<div class="home-cms-media-placeholder"><span>SMARTTOOLS BD</span><small>Promotional media coming soon</small></div>';
    if(item.media_type==="video"){
      return '<video class="home-cms-media" src="'+esc(url)+'" autoplay muted loop playsinline controls preload="metadata"></video>';
    }
    if(item.media_type==="image"){
      return '<img class="home-cms-media" src="'+esc(url)+'" alt="'+esc(item.title||"SmartTools BD promotion")+'" loading="lazy" referrerpolicy="no-referrer">';
    }
    return '<div class="home-cms-media-placeholder"><span>SMARTTOOLS BD</span></div>';
  }
  function offerButtonUrl(item){
    const raw=String(item.button_url||"").trim();
    if(!raw||raw==="/marketplace"||raw==="marketplace")return "#marketplace";
    if(raw.startsWith("#"))return raw;
    if(raw.startsWith("/"))return raw;
    try{
      const url=new URL(raw);
      return url.protocol==="https:"?url.href:"#marketplace";
    }catch(_){return "#marketplace";}
  }
  window.syncHomepageOfferCategories=function(ads){
    const list=Array.isArray(ads)?ads:[];
    const normalize=value=>String(value||"").normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase();
    const ids=[];
    document.querySelectorAll(".home-cms-offer").forEach(card=>{
      const wantedId=String(card.dataset.marketAdId||"").trim();
      const title=normalize(card.dataset.marketTitle||card.querySelector("h3")?.textContent||"");
      let match=wantedId?list.find(ad=>String(ad.id??ad.ad_id??"")===wantedId):null;
      if(!match&&title)match=list.find(ad=>normalize(ad.title)===title);
      if(!match)return;
      const id=String(match.id??match.ad_id??"");
      if(!id)return;
      card.dataset.marketAdId=id;
      card.dataset.marketCategory=String(match.category||"");
      if(!ids.includes(id))ids.push(id);
    });
    window.__smarttoolsFlashSaleAdIds=ids;
    document.dispatchEvent(new Event("smarttools:flash-sale-linked"));
  };
  function render(items){
    const banners=items.filter(x=>x.content_type==="banner" && String(x.title||"").trim()).slice(0,10);
    const offers=items.filter(x=>x.content_type==="offer");
  function offerData(body){
    const raw=String(body||"").trim();
    if(!raw)return {description:""};
    let value=raw;
    for(let i=0;i<3;i++){
      try{
        const p=typeof value==="string"?JSON.parse(value):value;
        if(p&&typeof p==="object"){
          const nested=String(p.description||"").trim();
          if(nested.includes("__smarttoolsOffer")){
            const inner=offerData(nested);
            return {...p,...inner,description:inner.description||""};
          }
          if(p.__smarttoolsOffer===1)return p;
        }
        if(typeof p==="string"){value=p;continue;}
        break;
      }catch(_){break;}
    }
    const start=raw.indexOf("{"),end=raw.lastIndexOf("}");
    if(start>=0&&end>start){try{const p=JSON.parse(raw.slice(start,end+1));if(p&&p.__smarttoolsOffer===1)return p;}catch(_){}}
    if(raw.includes("__smarttoolsOffer")){
      const read=(pattern)=>{const m=raw.match(pattern);return m?m[1]:"";};
      let description=read(/"description"\s*:\s*"([^"]*)"/);
      try{description=JSON.parse('"'+description+'"');}catch(_){}
      if(String(description).includes("__smarttoolsOffer"))return offerData(description);
      return {description,price:read(/"price"\s*:\s*"([^"]*)"/),discount:read(/"discount"\s*:\s*"([^"]*)"/),coupon:read(/"coupon"\s*:\s*"([^"]*)"/)};
    }
    return {description:raw};
  }
    const tickers=items.filter(x=>x.content_type==="ticker");
    const oldHero=document.querySelector("main > .hero");
    if(banners.length&&oldHero){
      const wrap=document.createElement("section");wrap.className="home-cms-slider";wrap.id="homeCmsSlider";wrap.setAttribute("aria-label","SmartTools BD featured promotions");
      wrap.innerHTML=banners.map((x,i)=>'<article class="home-cms-slide template-'+esc(x.template_key||"gradient-purple")+'" '+(i?'hidden':'')+'><div class="home-cms-media-frame">'+mediaMarkup(x)+'</div><div class="home-cms-copy"><div class="eyebrow">SMARTTOOLS BD • FEATURED</div><h2>'+esc(x.title)+'</h2>'+(x.body?'<p>'+esc(x.body)+'</p>':'')+(x.button_label?'<a class="home-cms-cta" href="'+esc(x.button_url||"#")+'">'+esc(x.button_label)+'</a>':'')+'</div></article>').join("")+'<div class="home-cms-dots">'+banners.map((x,i)=>'<button type="button" aria-label="Slide '+(i+1)+'" data-slide="'+i+'" class="'+(!i?'active':'')+'"></button>').join("")+'</div>'+(banners.length>1?'<div class="home-cms-controls"><button type="button" data-prev aria-label="Previous">‹</button><button type="button" data-next aria-label="Next">›</button></div>':'');
      oldHero.insertAdjacentElement("beforebegin",wrap);
      let current=0,timer;
      const slides=[...wrap.querySelectorAll(".home-cms-slide")],dots=[...wrap.querySelectorAll("[data-slide]")];
      const show=n=>{current=(n+slides.length)%slides.length;slides.forEach((el,i)=>{el.hidden=i!==current;const v=el.querySelector("video");if(v){if(i===current){v.play().catch(()=>{});}else{v.pause();v.currentTime=0;}}});dots.forEach((el,i)=>el.classList.toggle("active",i===current));};
      const restart=()=>{clearInterval(timer);if(slides.length>1)timer=setInterval(()=>show(current+1),6000);};
      wrap.addEventListener("click",e=>{if(e.target.closest("[data-prev]")){show(current-1);restart();}if(e.target.closest("[data-next]")){show(current+1);restart();}const dot=e.target.closest("[data-slide]");if(dot){show(Number(dot.dataset.slide));restart();}});
      wrap.addEventListener("mouseenter",()=>clearInterval(timer));wrap.addEventListener("mouseleave",restart);
      restart();
    }
    let tickerElement=null;
    if(tickers.length){
      const ticker=document.createElement("div");ticker.className="home-cms-ticker";ticker.setAttribute("aria-label","Latest updates");
      const tickerItems=tickers.map(x=>'<span class="home-cms-ticker-item"><i></i>'+esc(x.body||x.title)+'</span>').join("");
      ticker.innerHTML='<span class="home-cms-ticker-live"><b></b> LIVE</span><span class="home-cms-ticker-label">NEWS UPDATE</span><div class="home-cms-ticker-window"><div class="home-cms-ticker-track">'+tickerItems+'<span class="home-cms-ticker-duplicate" aria-hidden="true">'+tickerItems+'</span></div></div><span class="home-cms-ticker-clock"><small>BD TIME</small><b data-home-cms-clock>--:--:--</b><span data-home-cms-date>-- --- ----</span></span>';
      const clock=ticker.querySelector("[data-home-cms-clock]");
      const date=ticker.querySelector("[data-home-cms-date]");
      const updateClock=()=>{const now=new Date();if(clock)clock.textContent=new Intl.DateTimeFormat("en-BD",{timeZone:"Asia/Dhaka",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true}).format(now);if(date)date.textContent=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",day:"2-digit",month:"short",year:"numeric"}).format(now);};
      updateClock();setInterval(updateClock,1000);
      tickerElement=ticker;
    }
    if(offers.length){
      const section=document.createElement("section");section.className="home-cms-offers";
      section.innerHTML='<h2>⚡ Flash Sale <span class="home-cms-flash-subtitle">সময় সীমিত অফার</span></h2><div class="home-cms-offer-grid">'+offers.map(x=>{const d=offerData(x.body);return '<article class="home-cms-offer'+(d.featured?' is-featured':'')+'" '+(x.media_url?'style="display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto!important;align-items:stretch!important;gap:0!important;width:100%!important;padding:0!important;overflow:hidden!important"':'style="display:block!important;width:100%!important"')+' data-market-title="'+esc(x.title)+'" data-market-ad-id="'+esc(d.ad_id||d.marketplace_ad_id||x.ad_id||x.marketplace_ad_id||"")+'" data-offer-id="'+esc(x.id)+'" '+(x.ends_at?'data-offer-ends="'+esc(x.ends_at)+'"':'')+'>'+(x.media_url?'<div class="home-cms-offer-media" style="display:block!important;width:100%!important;height:auto!important;min-width:0!important;min-height:0!important;flex:0 0 auto!important;overflow:hidden!important">'+mediaMarkup(x)+'</div>':'')+'<div class="home-cms-copy"><aside class="home-cms-offer-side"><span class="home-cms-offer-side-icon">🎁</span><b>LIMITED DEAL</b>'+(d.discount?'<strong>'+esc(d.discount)+' OFF</strong>':'<strong>HOT OFFER</strong>')+'</aside><div class="home-cms-offer-details"><h3>'+esc(x.title)+'</h3>'+(d.featured?'<span class="home-cms-offer-featured">FEATURED</span>':'')+(d.discount?'<span class="home-cms-offer-discount">'+esc(d.discount)+' OFF</span>':'')+(d.old_price?'<p class="home-cms-offer-old-price">Was: <s>'+esc(d.old_price)+'</s></p>':'')+(d.price?'<p class="home-cms-offer-price">Price: <b>'+esc(d.price)+'</b></p>':'')+(d.coupon?'<p class="home-cms-offer-coupon">Code: <b>'+esc(d.coupon)+'</b> <button type="button" class="home-cms-coupon-copy" data-copy-code="'+esc(d.coupon)+'">Copy</button></p>':'')+(x.ends_at?'<p class="home-cms-offer-countdown" aria-live="polite"></p>':'')+'<div class="home-cms-offer-actions"><button type="button" class="home-cms-cta home-cms-offer-details-button" data-offer-details="'+esc(x.id)+'">View Details</button><a class="home-cms-cta" href="'+esc(offerButtonUrl(x))+'">'+esc(x.button_label||"Buy Now")+'</a></div>'+'</div></div></article>';}).join("")+'</div>';
      section.addEventListener("click",e=>{const detailButton=e.target.closest("[data-offer-details]");if(detailButton){const offer=offers.find(item=>String(item.id)===String(detailButton.dataset.offerDetails));if(offer&&typeof window.showMarketProduct==="function"){const d=offerData(offer.body);window.showMarketProduct({id:"flash-offer-"+offer.id,flash_offer_id:offer.id,is_flash_sale_offer:true,title:offer.title,description:d.description||"",price:Number(d.price)||0,category:d.category||"",images:offer.media_url?[{image_url:offer.media_url}]:[],created_at:offer.created_at||""});}return;}const cta=e.target.closest(".home-cms-offer .home-cms-cta:not(.home-cms-offer-details-button)");if(cta){e.preventDefault();const card=cta.closest(".home-cms-offer");if(typeof window.submitHomepageOfferOrder==="function"){window.submitHomepageOfferOrder(card?.dataset.marketTitle||"",card?.dataset.offerId||"");}else{alert("Order system এখনো প্রস্তুত নয়। পেজটি Refresh করে আবার চেষ্টা করুন।");}}const b=e.target.closest("[data-copy-code]");if(b){const code=b.getAttribute("data-copy-code");if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(code).then(()=>{b.textContent="Copied!";setTimeout(()=>b.textContent="Copy",1600);}).catch(()=>{b.textContent=code;});}else{b.textContent=code;}}});
      const updateOfferTimers=()=>{section.querySelectorAll("[data-offer-ends]").forEach(card=>{const out=card.querySelector(".home-cms-offer-countdown");if(!out)return;const end=new Date(card.getAttribute("data-offer-ends")).getTime();if(!Number.isFinite(end)){out.remove();return;}const left=end-Date.now();if(left<=0){out.textContent="Offer ended";card.classList.add("offer-expired");return;}const days=Math.floor(left/86400000),hours=Math.floor(left%86400000/3600000),mins=Math.floor(left%3600000/60000),secs=Math.floor(left%60000/1000);out.textContent="⏳ Ends in "+(days?days+"d ":"")+hours+"h "+mins+"m "+secs+"s";});};
      updateOfferTimers();setInterval(updateOfferTimers,1000);
      const target=document.querySelector(".home-shortcut-bar")||oldHero;if(target)target.insertAdjacentElement("afterend",section);
    }
    window.dispatchEvent(new CustomEvent("smarttools:flash-sale-offers",{detail:offers.map(x=>{const d=offerData(x.body);return {id:x.id,title:x.title,description:d.description||"",price:d.price||"",category:d.category||"",media_url:x.media_url||"",created_at:x.created_at||""};})}));
    if(typeof window.syncHomepageOfferCategories==="function") {
      window.syncHomepageOfferCategories(window.__smarttoolsApprovedAds||[]);
    }
    // Keep the ticker directly below the featured image-and-copy banner.
    if(tickerElement){
      const cmsSlider=document.getElementById("homeCmsSlider");
      const offersSection=document.querySelector(".home-cms-offers");
      if(cmsSlider){
        cmsSlider.insertAdjacentElement("afterend",tickerElement);
      }else if(offersSection){
        offersSection.insertAdjacentElement("beforebegin",tickerElement);
      }else if(oldHero){
        oldHero.insertAdjacentElement("afterend",tickerElement);
      }
    }
  }
  function normalizeSocialUrl(value){
    let url=String(value||"").trim();
    // Accept either a plain URL or Markdown such as [label](https://example.com).
    const markdown=url.match(/^\s*\[[^\]]*\]\(\s*(https:\/\/[^\s)]+)\s*\)\s*$/i);
    if(markdown)url=markdown[1];
    url=url.replace(/^<|>$/g,"").trim();
    try{
      const parsed=new URL(url);
      return parsed.protocol==="https:"?parsed.href:"";
    }catch(_){return "";}
  }
  function renderSocialLinks(links){
    const grid=document.querySelector(".mini-grid");
    if(!grid)return;
    // Find the YouTube URL in ANY of the six Admin social slots.
    // Admin fields are generic, so do not assume YouTube was saved specifically in slot 2.
    const list=Array.isArray(links)?links:[];
    const youtubeItem=list.find(item=>{
      const candidate=normalizeSocialUrl(item&&item.url);
      if(!candidate || (item&&item.enabled===false))return false;
      try{
        const host=new URL(candidate).hostname.toLowerCase().replace(/^www\./,"");
        return host==="youtube.com"||host==="m.youtube.com"||host==="youtu.be";
      }catch(_){return false;}
    });
    const youtubeUrl=normalizeSocialUrl(youtubeItem&&youtubeItem.url)||"https://www.youtube.com/@Smarttoolsbd-s2k";
    const indexes={facebook:0,linkedin:2};
    const cards=[...grid.querySelectorAll("[data-social-network]")];
    cards.forEach(card=>{
      const network=card.dataset.socialNetwork;
      const item=network==="youtube"?youtubeItem:list[indexes[network]];
      if(network!=="youtube" && indexes[network]===undefined)return;
      const url=network==="youtube"?youtubeUrl:(normalizeSocialUrl(item&&item.url)||"");
      const name=String(network==="youtube"?(youtubeItem&&youtubeItem.name||"YouTube"):(item&&item.name|| (network==="facebook"?"Facebook":"LinkedIn"))).trim();
      const label=card.querySelector("span");
      const icon=card.querySelector("b");
      const note=card.querySelector("small");
      if(label)label.textContent=name;
      if(icon)icon.textContent=network==="youtube"?"▶":name.slice(0,2).toUpperCase();
      if(note)note.textContent=url?(network==="youtube"?"Official YouTube channel":"Visit official page"):"Add your link in Admin Settings";
      card.setAttribute("aria-label",network==="youtube"?"SmartTools BD Official YouTube Channel":name);
      card.href=url||"#";
      card.target=url?"_blank":"";
      card.rel=url?"noopener noreferrer":"";
      card.onclick=event=>{if(!url)event.preventDefault();};
    });
  }
  // Apply the official YouTube channel immediately, even if the settings API is unavailable.
  renderSocialLinks([]);
  fetch(API+"/api/public-settings",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{
    if(data&&data.success&&data.settings&&Array.isArray(data.settings.socialLinks)){
      renderSocialLinks(data.settings.socialLinks);
    }
  }).catch(()=>{});
    fetch(API+"/api/homepage-content",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{if(data&&data.success&&Array.isArray(data.items))render(data.items);}).catch(()=>{});
})();