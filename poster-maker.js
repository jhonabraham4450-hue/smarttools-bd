(()=>{'use strict';
const $=id=>document.getElementById(id);
const canvas=$('posterCanvas'),ctx=canvas.getContext('2d');
const API_BASE='https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev';
let uploaded=null,generatedImage=null,generatedUrl=null;
const presets={offer:['MEGA SALE','বিশেষ ছাড় চলছে','আজই অর্ডার করুন • সীমিত সময়ের অফার','#5b21b6'],business:['YOUR BRAND','আপনার ব্যবসার পরিচিতি','মানসম্মত পণ্য ও নির্ভরযোগ্য সেবা','#075985'],event:['YOU ARE INVITED','বিশেষ অনুষ্ঠানে আমন্ত্রণ','তারিখ • সময় • স্থান','#9f1239'],job:['WE ARE HIRING','নিয়োগ বিজ্ঞপ্তি','আজই আবেদন করুন','#14532d'],food:['TASTY & FRESH','সুস্বাদু খাবারের আয়োজন','এখনই অর্ডার করুন','#9a3412'],blank:['','আপনার সাব-টাইটেল','বিস্তারিত লিখুন','#1e293b']};
function draw(){
 const bg=$('bgColor').value,fg=$('textColor').value;
 ctx.clearRect(0,0,1080,1350);
 if(generatedImage||uploaded){
  const img=generatedImage||uploaded,scale=Math.max(1080/img.width,1350/img.height),w=img.width*scale,h=img.height*scale;
  ctx.drawImage(img,(1080-w)/2,(1350-h)/2,w,h);
  ctx.fillStyle='rgba(0,0,0,.24)';ctx.fillRect(0,0,1080,1350);
 }else{ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350);ctx.fillStyle='rgba(255,255,255,.10)';ctx.beginPath();ctx.arc(950,180,310,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(90,1240,260,0,Math.PI*2);ctx.fill();}
 ctx.textAlign='center';ctx.fillStyle=fg;ctx.shadowColor='#0009';ctx.shadowBlur=12;
 ctx.font='bold 92px Arial';wrap($('posterTitle').value.toUpperCase(),540,760,900,110);
 ctx.shadowBlur=0;ctx.font='bold 54px Arial';wrap($('posterSubtitle').value,540,950,900,72);
 ctx.font='36px Arial';wrap($('posterDetails').value,540,1120,900,58);
 ctx.font='bold 28px Arial';ctx.fillText('SMARTTOOLS BD',540,1280);
 ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(32,32,1016,1286);
}
function wrap(text,x,y,maxWidth,lineHeight){let line='';for(const word of String(text||'').split(/\s+/)){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){ctx.fillText(line,x,y);line=word;y+=lineHeight}else line=test}if(line)ctx.fillText(line,x,y)}
['posterTitle','posterSubtitle','posterDetails','bgColor','textColor'].forEach(id=>$(id).addEventListener('input',draw));
$('templateSelect').addEventListener('change',e=>{const p=presets[e.target.value];$('posterTitle').value=p[0];$('posterSubtitle').value=p[1];$('posterDetails').value=p[2];$('bgColor').value=p[3];generatedImage=null;draw()});
$('uploadImage').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const img=new Image();img.onload=()=>{uploaded=img;generatedImage=null;draw()};img.src=URL.createObjectURL(f)});
$('resetDesign').addEventListener('click',()=>{$('templateSelect').value='offer';$('posterTitle').value=presets.offer[0];$('posterSubtitle').value=presets.offer[1];$('posterDetails').value=presets.offer[2];$('bgColor').value=presets.offer[3];$('textColor').value='#ffffff';uploaded=null;generatedImage=null;$('uploadImage').value='';draw()});
$('downloadPng').addEventListener('click',()=>{const a=document.createElement('a');a.download='smarttools-bd-poster.png';a.href=canvas.toDataURL('image/png');a.click()});
$('aiGenerate').addEventListener('click',async()=>{
 const prompt=$('aiPrompt').value.trim(),button=$('aiGenerate'),notice=$('aiNotice');
 if(prompt.length<8){notice.textContent='দয়া করে অন্তত ৮ অক্ষরে আপনার পোস্টারের বর্ণনা লিখুন।';return}
 const token=localStorage.getItem('smarttools_token');
 button.disabled=true;button.textContent='AI ডিজাইন তৈরি করছে...';notice.textContent='আপনার বর্ণনা অনুযায়ী AI ছবি তৈরি হচ্ছে। Guest-রা প্রতিদিন ২টি এবং Login করা ব্যবহারকারীরা ৫টি AI generation পাবেন।';
 try{
  const headers={'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const response=await fetch(API_BASE+'/api/poster/generate',{method:'POST',headers,body:JSON.stringify({prompt})});
  if(!response.ok){let data={};try{data=await response.json()}catch(_){}throw new Error(data.message||'AI ছবি তৈরি করা যায়নি।')}
  const remaining=response.headers.get('X-Poster-AI-Remaining');
  const quotaText=remaining!==null?' আজ আরও '+remaining+'টি AI generation বাকি।':'';
  const blob=await response.blob();if(!blob.type.startsWith('image/'))throw new Error('AI থেকে সঠিক ছবি পাওয়া যায়নি।');
  if(generatedUrl)URL.revokeObjectURL(generatedUrl);generatedUrl=URL.createObjectURL(blob);
  const img=new Image();img.onload=()=>{generatedImage=img;uploaded=null;$('uploadImage').value='';draw();notice.textContent='AI পোস্টার ব্যাকগ্রাউন্ড তৈরি হয়েছে! এখন নিচের শিরোনাম ও লেখা নিজের মতো সম্পাদনা করুন।'+quotaText};img.onerror=()=>{notice.textContent='তৈরি করা ছবিটি খোলা যায়নি। আবার চেষ্টা করুন।'};img.src=generatedUrl;
 }catch(error){notice.textContent=error.message||'সমস্যা হয়েছে। আবার চেষ্টা করুন।'}
 finally{button.disabled=false;button.textContent='✦ AI দিয়ে ডিজাইন তৈরি'}
});
draw();
})();