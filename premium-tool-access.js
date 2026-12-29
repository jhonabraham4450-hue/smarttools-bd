(function(){
  const key=document.currentScript?.dataset.toolKey;
  if(!key)return;
  const API="https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
  const style=document.createElement("style");
  style.textContent=".stb-premium-gate{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:18px;font-family:system-ui,sans-serif}.stb-premium-card{width:min(460px,100%);background:#fff;color:#172033;border-radius:18px;padding:24px;box-shadow:0 20px 70px #0005;text-align:center}.stb-premium-card h2{margin:0 0 8px}.stb-premium-card p{line-height:1.55}.stb-premium-card button,.stb-premium-card a{display:inline-block;border:0;border-radius:10px;padding:12px 18px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;cursor:pointer;margin:5px}.stb-premium-card button:disabled{opacity:.6}.stb-premium-muted{color:#64748b;font-size:13px}";
  document.head.appendChild(style);
  function authHeaders(){const token=localStorage.getItem("smarttools_token")||localStorage.getItem("smarttools_bd_token")||localStorage.getItem("smarttools_token_v1")||"";return token?{"Authorization":"Bearer "+token}:{};}
  function gate(message,price,login){
    if(document.querySelector(".stb-premium-gate"))return;
    const wrap=document.createElement("div");wrap.className="stb-premium-gate";
    wrap.innerHTML='<div class="stb-premium-card"><h2>🔐 Premium Tool Access</h2><p>'+message+'</p><p class="stb-premium-muted">'+(price>0?'একবার ব্যবহার: ৳'+Number(price).toLocaleString("en-BD"):'')+'</p>'+(login?'<a href="/index.html">Login করুন</a>':'<button type="button" id="stbToolPay">Pay with SSLCommerz</button>')+'<p class="stb-premium-muted" id="stbToolMessage">পেমেন্ট সফল হলে এই Tool-এর Access চালু হবে।</p></div>';
    document.body.appendChild(wrap);
    const btn=wrap.querySelector("#stbToolPay");
    if(btn)btn.onclick=async()=>{
      btn.disabled=true;btn.textContent="Connecting...";
      const msg=wrap.querySelector("#stbToolMessage");
      try{
        const response=await fetch(API+"/api/premium/checkout",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json",...authHeaders()},body:JSON.stringify({plan_key:"premium",tool_key:key,frontend_url:location.origin})});
        const data=await response.json();
        if(!response.ok||!data.checkout_url)throw new Error(data.message||"Checkout শুরু করা যায়নি।");
        location.href=data.checkout_url;
      }catch(e){msg.textContent=e.message||"Payment শুরু করা যায়নি।";btn.disabled=false;btn.textContent="Pay with SSLCommerz";}
    };
  }
  async function init(){
    try{
      const pricingResponse=await fetch(API+"/api/public/premium-tool-prices");
      if(!pricingResponse.ok)return;
      const pricing=await pricingResponse.json();
      const configured=(pricing.prices||[]).find(x=>x.tool_key===key);
      if(!configured||Number(configured.amount)<=0)return;
      const response=await fetch(API+"/api/premium/tool-access?tool_key="+encodeURIComponent(key),{credentials:"include",headers:authHeaders()});
      const data=await response.json();
      if(response.status===401||response.status===403){gate("এই Advanced Tool ব্যবহার করতে Login করুন।",Number(configured.amount),true);return;}
      if(!response.ok)throw new Error(data.message||"Access check unavailable");
      if(data.allowed)return;
      gate("এই Advanced Tool ব্যবহার করতে একবারের Pay-per-use Payment প্রয়োজন।",Number(data.price||configured.amount),false);
    }catch(e){console.warn("Premium tool access check:",e);}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();