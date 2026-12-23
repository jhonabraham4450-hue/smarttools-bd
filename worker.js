const corsHeaders = {

  "Access-Control-Allow-Origin": "*",

  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",

  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Setup-Key",

  "Access-Control-Max-Age": "86400"

};



const json = (data, status = 200) => new Response(JSON.stringify(data), {

  status,

  headers: {

    ...corsHeaders,

    "Content-Type": "application/json; charset=utf-8",

    "Cache-Control": "no-store"

  }

});



const encoder = new TextEncoder();

const decoder = new TextDecoder();



function bytesToBase64Url(bytes) {

  let binary = "";

  for (const byte of bytes) binary += String.fromCharCode(byte);

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

}



function base64UrlToBytes(value) {

  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") +

    "=".repeat((4 - value.length % 4) % 4);

  const binary = atob(base64);

  return Uint8Array.from(binary, char => char.charCodeAt(0));

}



async function hmacKey(secret) {

  return crypto.subtle.importKey(

    "raw",

    encoder.encode(secret),

    { name: "HMAC", hash: "SHA-256" },

    false,

    ["sign", "verify"]

  );

}



async function hashResetCode(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

function safeEqualText(a, b) {
  const left = encoder.encode(String(a));
  const right = encoder.encode(String(b));
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function createToken(user, secret) {

  const now = Math.floor(Date.now() / 1000);



  const header = bytesToBase64Url(

    encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))

  );



  const payload = bytesToBase64Url(

    encoder.encode(JSON.stringify({

      sub: String(user.id),

      username: user.username,

      role: user.role,

      iat: now,

      exp: now + 60 * 60 * 24 * 7

    }))

  );



  const content = `${header}.${payload}`;



  const signature = await crypto.subtle.sign(

    "HMAC",

    await hmacKey(secret),

    encoder.encode(content)

  );



  return `${content}.${bytesToBase64Url(new Uint8Array(signature))}`;

}



async function verifyToken(token, secret) {

  try {

    const parts = token.split(".");

    if (parts.length !== 3) return null;



    const content = `${parts[0]}.${parts[1]}`;



    const valid = await crypto.subtle.verify(

      "HMAC",

      await hmacKey(secret),

      base64UrlToBytes(parts[2]),

      encoder.encode(content)

    );



    if (!valid) return null;



    const payload = JSON.parse(

      decoder.decode(base64UrlToBytes(parts[1]))

    );



    if (!payload.sub || !payload.exp ||

        payload.exp < Math.floor(Date.now() / 1000)) {

      return null;

    }



    return payload;

  } catch {

    return null;

  }

}



async function hashPassword(password) {

  const salt = crypto.getRandomValues(new Uint8Array(16));



  const key = await crypto.subtle.importKey(

    "raw",

    encoder.encode(password),

    "PBKDF2",

    false,

    ["deriveBits"]

  );



  const bits = await crypto.subtle.deriveBits({

    name: "PBKDF2",

    salt,

    iterations: 100000,

    hash: "SHA-256"

  }, key, 256);



  return `pbkdf2$100000$${bytesToBase64Url(salt)}$${bytesToBase64Url(new Uint8Array(bits))}`;

}



async function verifyPassword(password, stored) {

  try {

    const [scheme, iterationsText, saltText, hashText] = stored.split("$");



    if (scheme !== "pbkdf2") return false;



    const iterations = Number(iterationsText);



    if (!Number.isInteger(iterations) ||

        iterations < 100000 || iterations > 500000) {

      return false;

    }



    const salt = base64UrlToBytes(saltText);

    const expected = base64UrlToBytes(hashText);



    const key = await crypto.subtle.importKey(

      "raw",

      encoder.encode(password),

      "PBKDF2",

      false,

      ["deriveBits"]

    );



    const bits = await crypto.subtle.deriveBits({

      name: "PBKDF2",

      salt,

      iterations,

      hash: "SHA-256"

    }, key, 256);



    const actual = new Uint8Array(bits);



    if (actual.length !== expected.length) return false;



    let diff = 0;

    for (let i = 0; i < actual.length; i++) {

      diff |= actual[i] ^ expected[i];

    }



    return diff === 0;

  } catch {

    return false;

  }

}



async function readJson(request) {

  try {

    return await request.json();

  } catch {

    return null;

  }

}



function cleanUser(row) {

  if (!row) return null;



  return {

    id: row.id,

    full_name: row.full_name,

    username: row.username,

    email: row.email,

    phone: row.phone,

    role: row.role,

    status: row.status,

    created_at: row.created_at

  };

}



async function getAuth(request, env) {

  const header = request.headers.get("Authorization") || "";

  const match = header.match(/^Bearer\s+(.+)$/i);



  if (!match) {

    return {

      error: json({

        success: false,

        message: "Authorization token required"

      }, 401)

    };

  }



  const payload = await verifyToken(match[1], env.JWT_SECRET || "");



  if (!payload) {

    return {

      error: json({

        success: false,

        message: "Invalid or expired token"

      }, 401)

    };

  }



  const user = await env.DB.prepare(

    "SELECT id, full_name, username, email, phone, role, status, created_at FROM users WHERE id = ?"

  ).bind(Number(payload.sub)).first();



  if (!user || user.status !== "active") {

    return {

      error: json({

        success: false,

        message: "User not found or blocked"

      }, 401)

    };

  }



  return { user };

}



async function requireAdmin(request, env) {

  const auth = await getAuth(request, env);



  if (auth.error) return auth;



  if (auth.user.role !== "admin") {

    return {

      error: json({

        success: false,

        message: "Admin access required"

      }, 403)

    };

  }



  return auth;

}




async function cloudinarySignature(params, secret) {

  const keys = Object.keys(params).sort();



  const stringToSign =

    keys.map(key => `${key}=${params[key]}`).join("&") + secret;



  const digest = await crypto.subtle.digest(

    "SHA-1",

    encoder.encode(stringToSign)

  );



  return Array.from(new Uint8Array(digest))

    .map(byte => byte.toString(16).padStart(2, "0"))

    .join("");

}




async function attachAdImages(env, ads) {

  if (!ads || ads.length === 0) return [];



  const ids = ads.map(ad => Number(ad.id)).filter(Number.isInteger);



  if (ids.length === 0) {

    return ads.map(ad => ({ ...ad, images: [] }));

  }



  const placeholders = ids.map(() => "?").join(",");



  const result = await env.DB.prepare(

    `SELECT ad_id, image_url, public_id

     FROM ad_images

     WHERE ad_id IN (${placeholders})

     ORDER BY id ASC`

  ).bind(...ids).all();



  const grouped = {};



  for (const image of (result.results || [])) {

    const id = String(image.ad_id);



    if (!grouped[id]) grouped[id] = [];



    grouped[id].push({

      image_url: image.image_url,

      public_id: image.public_id

    });

  }



  return ads.map(ad => ({

    ...ad,

    images: grouped[String(ad.id)] || []

  }));

}




function validCloudinaryImage(image) {

  try {

    if (!image || typeof image !== "object") return false;



    const imageUrl = String(

      image.image_url || image.secure_url || image.url || ""

    );



    const parsed = new URL(imageUrl);



    return (

      parsed.protocol === "https:" &&

      parsed.hostname === "res.cloudinary.com" &&

      parsed.pathname.startsWith("/atr8qtjo/image/upload/")

    );

  } catch {

    return false;

  }

}



async function handle(request, env) {

  if (request.method === "OPTIONS") {

    return new Response(null, {

      status: 204,

      headers: corsHeaders

    });

  }



  if (!env.DB) {

    return json({

      success: false,

      message: "Database binding missing. Add D1 binding named DB."

    }, 500);

  }



  const url = new URL(request.url);

  const path = url.pathname.replace(/\/$/, "") || "/";

  const method = request.method.toUpperCase();



  if (method === "GET" && path === "/") {

    return json({

      success: true,

      message: "SmartTools BD API is running"

    });

  }




  // Privacy-conscious visitor analytics: no IP address, name, email, or account data is collected.
  if (method === "POST" && (path === "/api/analytics/track" || path === "/api/analytics")) {
    const body = await readJson(request);
    const visitorId = String(body?.visitor_id || "").trim();
    const eventType = String(body?.event_type || "");
    const pagePath = String(body?.page_path || "/").trim();
    const itemId = body?.item_id == null ? null : String(body.item_id).slice(0, 80);
    if (!/^[A-Za-z0-9_-]{8,100}$/.test(visitorId) ||
        !["page_view", "heartbeat", "product_view"].includes(eventType) ||
        !pagePath.startsWith("/") || pagePath.length > 200) {
      return json({ success: false, message: "Invalid analytics event." }, 400);
    }
    try {
      await env.DB.prepare(
        "INSERT INTO analytics_events (visitor_id, event_type, page_path, item_id) VALUES (?, ?, ?, ?)"
      ).bind(visitorId, eventType, pagePath, itemId).run();
      return json({ success: true });
    } catch (error) {
      console.error("Analytics tracking error:", String(error.message || error));
      return json({ success: false, message: "Analytics storage is not ready. Run the analytics migration." }, 503);
    }
  }


  if (method === "GET" && path === "/admin-setup") {
    const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SmartTools BD Test Admin Setup</title>
<style>
body{font-family:Arial,sans-serif;background:#101426;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;padding:18px;box-sizing:border-box}
.card{width:min(100%,440px);background:#1b2340;padding:24px;border-radius:16px;box-sizing:border-box}
input,button{width:100%;box-sizing:border-box;padding:13px;margin:8px 0;border-radius:9px;border:1px solid #52608c;font-size:16px}
button{background:#7965ff;color:#fff;font-weight:bold;border:0}
small{color:#c4cbe0}#msg{white-space:pre-wrap;color:#ffe38a}
</style>
<div class="card">
<h2>SmartTools BD</h2>
<p>One-time Test Admin Account Setup</p>
<form id="f">
<label>ADMIN_SETUP_KEY</label><input id="key" type="password" autocomplete="off" required>
<label>Full name</label><input id="name" autocomplete="name" required>
<label>Admin username</label><input id="username" value="admin" autocomplete="username" required>
<label>Email (optional)</label><input id="email" type="email" autocomplete="email">
<label>Phone (optional)</label><input id="phone" autocomplete="tel">
<label>New password (minimum 12 characters)</label><input id="pw" type="password" minlength="12" autocomplete="new-password" required>
<label>Confirm password</label><input id="pw2" type="password" minlength="12" autocomplete="new-password" required>
<button>Create Test Admin Account</button>
</form>
<p id="msg"></p>
<small>Use only on the isolated Test Worker. Never share your setup key or password.</small>
</div>
<script>
document.getElementById('f').addEventListener('submit',async e=>{
e.preventDefault();
const v=id=>document.getElementById(id).value.trim();
const key=v('key'),password=document.getElementById('pw').value,password2=document.getElementById('pw2').value;
const msg=document.getElementById('msg');
if(password!==password2){msg.textContent='Passwords do not match.';return}
if(password.length<12){msg.textContent='Password must be at least 12 characters.';return}
msg.textContent='Creating Test Admin Account...';
try{
const r=await fetch('/api/setup-admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Setup-Key':key},body:JSON.stringify({full_name:v('name'),username:v('username'),email:v('email'),phone:v('phone'),password})});
const d=await r.json();msg.textContent=d.message||'Request finished';
if(d.success){document.getElementById('f').reset();msg.textContent=d.message+' You can now return to /admin/ and log in.'}
}catch(_){msg.textContent='Request failed. Please try again.'}
});
</script>
</html>`;
    return new Response(page, {status:200,headers:{...corsHeaders,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
  }

  if (method === "GET" && path === "/admin-reset") {

    const page = `<!doctype html>

<html lang="en">

<meta charset="utf-8">

<meta name="viewport" content="width=device-width,initial-scale=1">

<title>SmartTools BD Admin Reset</title>

<style>

body{font-family:Arial,sans-serif;background:#101426;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;padding:18px;box-sizing:border-box}

.card{width:min(100%,420px);background:#1b2340;padding:24px;border-radius:16px;box-sizing:border-box}

h2{margin-top:0}

input,button{width:100%;box-sizing:border-box;padding:13px;margin:8px 0;border-radius:9px;border:1px solid #52608c;font-size:16px}

button{background:#7965ff;color:#fff;font-weight:bold;border:0}

small{color:#c4cbe0}

#msg{white-space:pre-wrap;color:#ffe38a}

</style>

<div class="card">

<h2>SmartTools BD</h2>

<p>One-time Admin Password Reset</p>

<form id="f">

<label>ADMIN_SETUP_KEY</label>

<input id="key" type="password" autocomplete="off" required>

<label>New admin password</label>

<input id="pw" type="password" minlength="12" autocomplete="new-password" required>

<label>Confirm new password</label>

<input id="pw2" type="password" minlength="12" autocomplete="new-password" required>

<button>Reset Admin Password</button>

</form>

<p id="msg"></p>

<small>Use this page only over the official HTTPS Worker URL. Never share the setup key.</small>

</div>

<script>

document.getElementById('f').addEventListener('submit',async e=>{

e.preventDefault();

const key=document.getElementById('key').value;

const p=document.getElementById('pw').value;

const p2=document.getElementById('pw2').value;

const m=document.getElementById('msg');

if(p!==p2){m.textContent='Passwords do not match.';return}

if(p.length<12){m.textContent='Password must be at least 12 characters.';return}

m.textContent='Please wait...';

try{

const r=await fetch('/api/admin/reset-password',{

method:'POST',

headers:{'Content-Type':'application/json','X-Admin-Setup-Key':key},

body:JSON.stringify({password:p})

});

const d=await r.json();

m.textContent=d.message||'Request finished';

if(d.success)document.getElementById('f').reset();

}catch(_){m.textContent='Request failed. Please try again.'}

});

</script>

</html>`;



    return new Response(page, {

      status: 200,

      headers: {

        ...corsHeaders,

        "Content-Type": "text/html; charset=utf-8",

        "Cache-Control": "no-store"

      }

    });

  }




  if (method === "POST" && path === "/api/admin/reset-password") {

    if (!env.ADMIN_SETUP_KEY) {

      return json({

        success: false,

        message: "ADMIN_SETUP_KEY secret is missing"

      }, 500);

    }



    const suppliedKey = request.headers.get("X-Admin-Setup-Key") || "";



    if (suppliedKey !== env.ADMIN_SETUP_KEY) {

      return json({

        success: false,

        message: "Invalid setup key"

      }, 403);

    }



    const body = await readJson(request);

    const password = String(body && body.password || "");



    if (password.length < 12) {

      return json({

        success: false,

        message: "Password must be at least 12 characters"

      }, 400);

    }



    try {

      const admin = await env.DB.prepare(

        "SELECT id, password_hash FROM users WHERE username = 'admin' AND role = 'admin' LIMIT 1"

      ).first();



      if (!admin) {

        return json({

          success: false,

          message: "Admin account not found"

        }, 404);

      }



      if (String(admin.password_hash || "").startsWith("pbkdf2$")) {

        return json({

          success: false,

          message: "Reset is closed: the admin password already uses the current secure format"

        }, 409);

      }



      const passwordHash = await hashPassword(password);



      await env.DB.prepare(

        "UPDATE users SET password_hash = ? WHERE id = ? AND role = 'admin'"

      ).bind(passwordHash, admin.id).run();



      return json({

        success: true,

        message: "Admin password reset successful. Return to /admin and sign in with username admin."

      });

    } catch (error) {

      console.error("Admin password reset error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not reset admin password"

      }, 500);

    }

  }




  if (method === "GET" && path === "/api/health") {

    try {

      await env.DB.prepare("SELECT 1 AS ok").first();



      return json({

        success: true,

        message: "API and database are connected"

      });

    } catch (error) {

      return json({

        success: false,

        message: "Database check failed",

        detail: String(error.message || error)

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/password/forgot") {
    const body = await readJson(request);
    const email = String(body && body.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ success: false, message: "সঠিক Email Address দিন।" }, 400);
    if (!env.RESEND_API_KEY || !env.JWT_SECRET) return json({ success: false, message: "Password reset email service is not configured." }, 503);
    try {
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, email TEXT NOT NULL,
        token_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
        used_at INTEGER, created_at INTEGER NOT NULL
      )`).run();
      await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_password_reset_email_created ON password_reset_tokens(email, created_at)").run();
      const user = await env.DB.prepare("SELECT id, email FROM users WHERE lower(email) = ? AND status = 'active' LIMIT 1").bind(email).first();
      const generic = "যদি এই Email দিয়ে Active Account থাকে, তাহলে OTP পাঠানো হবে।";
      if (!user) return json({ success: true, message: generic });
      const now = Date.now();
      const recent = await env.DB.prepare("SELECT COUNT(*) AS total FROM password_reset_tokens WHERE email = ? AND created_at > ?").bind(email, now - 3600000).first();
      if (Number(recent && recent.total || 0) >= 5) return json({ success: true, message: "অনেকবার চেষ্টা হয়েছে। এক ঘণ্টা পরে আবার চেষ্টা করুন।" });
      const last = await env.DB.prepare("SELECT created_at FROM password_reset_tokens WHERE email = ? ORDER BY id DESC LIMIT 1").bind(email).first();
      if (last && now - Number(last.created_at) < 60000) return json({ success: true, message: "নতুন OTP পাঠানোর আগে এক মিনিট অপেক্ষা করুন।" });
      const random = new Uint32Array(1); crypto.getRandomValues(random);
      const otp = String(random[0] % 1000000).padStart(6, "0");
      const tokenHash = await hashResetCode(email + ":" + otp, env.JWT_SECRET);
      await env.DB.prepare("INSERT INTO password_reset_tokens (user_id, email, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)").bind(user.id, email, tokenHash, now + 600000, now).run();
      const mail = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "SmartTools BD <onboarding@resend.dev>", to: [email],
          subject: "SmartTools BD password reset code",
          text: "আপনার SmartTools BD Password Reset OTP: " + otp + "\nএই OTP ১০ মিনিটের মধ্যে ব্যবহার করুন। কাউকে OTP দেবেন না।",
          html: "<div style='font-family:Arial,sans-serif'><h2>SmartTools BD</h2><p>আপনার Password Reset OTP:</p><p style='font-size:30px;font-weight:bold;letter-spacing:8px'>" + otp + "</p><p>এই OTP ১০ মিনিটের মধ্যে ব্যবহার করুন। কাউকে OTP দেবেন না।</p></div>"
        })
      });
      if (!mail.ok) {
        await env.DB.prepare("DELETE FROM password_reset_tokens WHERE email = ? AND used_at IS NULL").bind(email).run();
        const mailError = await mail.text();
        console.error("Resend email error:", mailError.slice(0, 500));
        return json({ success: false, message: "ইমেইল পাঠানো যায়নি। Resend Domain Verify করা বা test recipient অনুমোদিত কি না পরীক্ষা করুন।" }, 502);
      }
      return json({ success: true, message: generic });
    } catch (error) {
      console.error("Password reset request error:", String(error.message || error));
      return json({ success: false, message: "Password reset request failed." }, 500);
    }
  }

  if (method === "POST" && path === "/api/password/reset") {
    const body = await readJson(request);
    const email = String(body && body.email || "").trim().toLowerCase();
    const otp = String(body && body.otp || "").trim();
    const password = String(body && body.password || "");
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) return json({ success: false, message: "Email এবং ৬ সংখ্যার OTP সঠিকভাবে দিন।" }, 400);
    if (password.length < 8) return json({ success: false, message: "নতুন Password কমপক্ষে ৮ অক্ষরের হতে হবে।" }, 400);
    if (!env.JWT_SECRET) return json({ success: false, message: "Password reset service is not configured." }, 503);
    try {
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, email TEXT NOT NULL,
        token_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
        used_at INTEGER, created_at INTEGER NOT NULL
      )`).run();
      const record = await env.DB.prepare("SELECT * FROM password_reset_tokens WHERE email = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1").bind(email).first();
      if (!record || Number(record.expires_at) < Date.now() || Number(record.attempts) >= 5) return json({ success: false, message: "OTP ভুল হয়েছে বা মেয়াদ শেষ। নতুন OTP নিন।" }, 400);
      const suppliedHash = await hashResetCode(email + ":" + otp, env.JWT_SECRET || "");
      if (!safeEqualText(suppliedHash, record.token_hash)) {
        await env.DB.prepare("UPDATE password_reset_tokens SET attempts = attempts + 1 WHERE id = ?").bind(record.id).run();
        return json({ success: false, message: "OTP সঠিক নয়। আবার চেষ্টা করুন।" }, 400);
      }
      const user = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND lower(email) = ? AND status = 'active' LIMIT 1").bind(record.user_id, email).first();
      if (!user) return json({ success: false, message: "Account পাওয়া যায়নি।" }, 404);
      const passwordHash = await hashPassword(password);
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(passwordHash, user.id),
        env.DB.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE email = ? AND used_at IS NULL").bind(Date.now(), email)
      ]);
      return json({ success: true, message: "Password সফলভাবে পরিবর্তন হয়েছে। এখন নতুন Password দিয়ে Login করুন।" });
    } catch (error) {
      console.error("Password reset confirmation error:", String(error.message || error));
      return json({ success: false, message: "Password reset failed." }, 500);
    }
  }

  
if (method === "POST" && path === "/api/register") {

    const body = await readJson(request);



    if (!body) {

      return json({

        success: false,

        message: "Invalid JSON body"

      }, 400);

    }



    const fullName = String(body.full_name || body.name || "").trim();

    const username = String(body.username || "").trim().toLowerCase();

    const email = String(body.email || "").trim().toLowerCase() || null;

    const phone = String(body.phone || "").trim() || null;

    const password = String(body.password || "");



    if (!fullName || !username || !password) {

      return json({

        success: false,

        message: "Full name, username and password are required"

      }, 400);

    }



    if (!/^[a-z0-9_]{3,30}$/.test(username)) {

      return json({

        success: false,

        message: "Username must be 3-30 characters (letters, numbers, underscore)"

      }, 400);

    }



    if (password.length < 8) {

      return json({

        success: false,

        message: "Password must be at least 8 characters"

      }, 400);

    }



    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

      return json({

        success: false,

        message: "Invalid email address"

      }, 400);

    }



    try {

      const passwordHash = await hashPassword(password);



      const result = await env.DB.prepare(

        "INSERT INTO users (full_name, username, email, phone, password_hash, role, status) VALUES (?, ?, ?, ?, ?, 'user', 'active')"

      ).bind(fullName, username, email, phone, passwordHash).run();



      const user = await env.DB.prepare(

        "SELECT id, full_name, username, email, phone, role, status, created_at FROM users WHERE id = ?"

      ).bind(result.meta.last_row_id).first();



      const token = await createToken(user, env.JWT_SECRET || "");



      return json({

        success: true,

        message: "Registration successful",

        token,

        user: cleanUser(user)

      }, 201);

    } catch (error) {

      const message = String(error.message || error);



      if (/unique|constraint/i.test(message)) {

        return json({

          success: false,

          message: "Username, email or phone already exists"

        }, 409);

      }



      console.error("Registration error:", message);



      return json({

        success: false,

        message: "Registration failed. Check the users table schema."

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/login") {

    const body = await readJson(request);



    if (!body) {

      return json({

        success: false,

        message: "Invalid JSON body"

      }, 400);

    }



    const identifier = String(

      body.identifier || body.username || body.email || body.phone || ""

    ).trim().toLowerCase();



    const password = String(body.password || "");



    if (!identifier || !password) {

      return json({

        success: false,

        message: "Username/email/phone and password are required"

      }, 400);

    }



    try {

      const user = await env.DB.prepare(

        "SELECT * FROM users WHERE lower(username) = ? OR lower(email) = ? OR phone = ? LIMIT 1"

      ).bind(identifier, identifier, identifier).first();



      if (!user) {

        return json({

          success: false,

          message: "Invalid login details"

        }, 401);

      }



      const passwordOk = await verifyPassword(password, user.password_hash);



      if (!passwordOk || user.status !== "active") {

        await env.DB.prepare(

          "INSERT INTO login_history (user_id, login_status) VALUES (?, ?)"

        ).bind(user.id, "failed").run();



        return json({

          success: false,

          message: user.status !== "active"

            ? "This account is blocked"

            : "Invalid login details"

        }, 401);

      }



      await env.DB.prepare(

        "INSERT INTO login_history (user_id, login_status) VALUES (?, 'success')"

      ).bind(user.id).run();



      const token = await createToken(user, env.JWT_SECRET || "");



      return json({

        success: true,

        message: "Login successful",

        token,

        user: cleanUser(user)

      });

    } catch (error) {

      console.error("Login error:", String(error.message || error));



      return json({

        success: false,

        message: "Login failed. Check database tables."

      }, 500);

    }

  }




  if (method === "GET" && path === "/api/me") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    return json({

      success: true,

      user: cleanUser(auth.user)

    });

  }



















  if (method === "GET" && path === "/api/account") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    return json({

      success: true,

      user: cleanUser(auth.user)

    });

  }



  if (method === "POST" && path === "/api/account") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    const body = await readJson(request);



    if (!body || typeof body !== "object") {

      return json({

        success: false,

        message: "Invalid JSON body"

      }, 400);

    }



    const fullName = String(body.full_name || body.name || "").trim();

    const email = String(body.email || "").trim().toLowerCase() || null;

    const phone = String(body.phone || "").trim() || null;



    const currentPassword = String(body.current_password || "");

    const newPassword = String(body.new_password || "");



    if (!fullName) {

      return json({

        success: false,

        message: "Full name is required"

      }, 400);

    }



    if (fullName.length > 120) {

      return json({

        success: false,

        message: "Name is too long"

      }, 400);

    }



    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

      return json({

        success: false,

        message: "Invalid email address"

      }, 400);

    }



    if (email && email.length > 190) {

      return json({

        success: false,

        message: "Email address is too long"

      }, 400);

    }



    if (phone && phone.length > 30) {

      return json({

        success: false,

        message: "Phone number is too long"

      }, 400);

    }



    if (newPassword && newPassword.length < 8) {

      return json({

        success: false,

        message: "New password must be at least 8 characters"

      }, 400);

    }



    if (newPassword && !currentPassword) {

      return json({

        success: false,

        message: "Current password is required to change password"

      }, 400);

    }



    try {

      let passwordHash = null;



      if (newPassword) {

        const account = await env.DB.prepare(

          "SELECT password_hash FROM users WHERE id = ?"

        ).bind(auth.user.id).first();



        if (!account || !(await verifyPassword(currentPassword, account.password_hash))) {

          return json({

            success: false,

            message: "Current password is incorrect"

          }, 401);

        }



        passwordHash = await hashPassword(newPassword);

      }



      if (passwordHash) {

        await env.DB.prepare(

          "UPDATE users SET full_name = ?, email = ?, phone = ?, password_hash = ? WHERE id = ?"

        ).bind(

          fullName,

          email,

          phone,

          passwordHash,

          auth.user.id

        ).run();

      } else {

        await env.DB.prepare(

          "UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ?"

        ).bind(

          fullName,

          email,

          phone,

          auth.user.id

        ).run();

      }



      const updatedUser = await env.DB.prepare(

        "SELECT id, full_name, username, email, phone, role, status, created_at FROM users WHERE id = ?"

      ).bind(auth.user.id).first();



      return json({

        success: true,

        message: passwordHash

          ? "Account information and password updated successfully"

          : "Account information updated successfully",

        user: cleanUser(updatedUser)

      });

    } catch (error) {

      const message = String(error.message || error);



      if (/unique|constraint/i.test(message)) {

        return json({

          success: false,

          message: "This email or phone number is already used by another account"

        }, 409);

      }



      console.error("Account update error:", message);



      return json({

        success: false,

        message: "Could not update account information"

      }, 500);

    }

  }







  if (method === "GET" && path === "/api/my-payments") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    try {

      const result = await env.DB.prepare(`

        SELECT payments.id, payments.payer_name, payments.amount, payments.purpose, payments.payment_method AS method, payments.transaction_id, payments.payment_status AS status, payments.payment_date AS created_at, payments.admin_note, payments.ad_id, ads.title AS ad_title FROM payments LEFT JOIN ads ON ads.id = payments.ad_id WHERE payments.user_id = ?

        ORDER BY payments.id DESC

        LIMIT 500

      `).bind(auth.user.id).all();



      return json({

        success: true,

        payments: result.results || []

      });

    } catch (error) {

      console.error("My payments error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not load your payment history. Check the payments table."

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/logout") {

    return json({

      success: true,

      message: "Logged out. Please discard the saved token on the client."

    });

  }




  if (method === "POST" && path === "/api/upload-signature") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    if (!env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {

      return json({

        success: false,

        message: "Cloudinary API key or secret is missing in Worker settings"

      }, 500);

    }



    try {

      const timestamp = Math.floor(Date.now() / 1000);



      const params = {

        timestamp: String(timestamp),

        upload_preset: "smarttools-ads"

      };



      const signature = await cloudinarySignature(

        params,

        env.CLOUDINARY_API_SECRET

      );



      return json({

        success: true,

        cloud_name: "atr8qtjo",

        api_key: env.CLOUDINARY_API_KEY,

        timestamp,

        upload_preset: "smarttools-ads",

        signature

      });

    } catch (error) {

      console.error("Cloudinary signature error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not create Cloudinary upload signature"

      }, 500);

    }

  }




  if (method === "GET" && path === "/api/ads") {

    try {

      await env.DB.prepare(
        "UPDATE ads SET status = 'expired' WHERE status = 'approved' AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP"
      ).run();

      const result = await env.DB.prepare(
        "SELECT id, user_id, category, title, description, price, location, contact, status, created_at, duration_days, expires_at FROM ads WHERE status = 'approved' AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP) ORDER BY id DESC LIMIT 100"
      ).all();



      const ads = await attachAdImages(env, result.results || []);



      return json({

        success: true,

        ads

      });

    } catch (error) {

      console.error("Ads list error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not load ads. Check ads and ad_images table schema."

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/ads") {
    const auth = await getAuth(request, env);
    if (auth.error) return auth.error;

    const body = await readJson(request);
    if (!body || typeof body !== "object") {
      return json({ success: false, message: "Invalid JSON body" }, 400);
    }

    const category = String(body.category || "").trim();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const price = body.price === "" || body.price === null || body.price === undefined ? null : Number(body.price);
    const location = String(body.location || "").trim();
    const contact = String(body.contact || auth.user.phone || "").trim();
    const durationDays = Number(body.duration_days ?? 7);
    const images = Array.isArray(body.images) ? body.images : [];

    if (![1, 3, 7, 15, 30].includes(durationDays)) {
      return json({ success: false, message: "বিজ্ঞাপনের মেয়াদ ১, ৩, ৭, ১৫ অথবা ৩০ দিন হতে হবে।" }, 400);
    }

    if (!category || !title) return json({ success: false, message: "Category and title are required" }, 400);
    if (price !== null && (!Number.isFinite(price) || price < 0)) return json({ success: false, message: "Invalid price" }, 400);
    if (images.length > 5) return json({ success: false, message: "Maximum 5 images are allowed" }, 400);
    for (const image of images) {
      if (!validCloudinaryImage(image)) {
        return json({ success: false, message: "Invalid image. Upload images using the SmartTools BD Cloudinary upload process." }, 400);
      }
    }

    const feeRow = await env.DB.prepare(
      "SELECT setting_value FROM site_settings WHERE setting_key = 'ad_posting_fee'"
    ).first();
    const feeValue = Number(feeRow?.setting_value ?? 0);
    const postingFee = Number.isFinite(feeValue) && feeValue >= 0 ? feeValue : 0;
    const payerName = String(body.payer_name || "").trim();
    const paymentMethod = String(body.payment_method || "").trim().toLowerCase();
    const transactionId = String(body.transaction_id || "").trim();

    if (postingFee > 0 && (!payerName || payerName.length > 100 || !transactionId || transactionId.length > 150 || !["bkash", "nagad", "rocket"].includes(paymentMethod))) {
      return json({ success: false, message: "পোস্টিং ফি দিতে bKash/Nagad/Rocket, প্রেরকের নম্বর এবং Transaction ID দিন।" }, 400);
    }

    let adId = null;
    try {
      const adResult = await env.DB.prepare(
        "INSERT INTO ads (user_id, category, title, description, price, location, contact, status, duration_days) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)"
      ).bind(auth.user.id, category, title, description, price, location, contact, durationDays).run();
      adId = Number(adResult.meta.last_row_id);

      let paymentId = null;
      if (postingFee > 0) {
        const paymentResult = await env.DB.prepare(
          "INSERT INTO payments (user_id, payer_name, amount, purpose, payment_method, transaction_id, payment_status, ad_id) VALUES (?, ?, ?, 'ad_posting_fee', ?, ?, 'pending', ?)"
        ).bind(auth.user.id, payerName, postingFee, paymentMethod, transactionId, adId).run();
        paymentId = Number(paymentResult.meta.last_row_id);
        await env.DB.prepare("UPDATE ads SET posting_payment_id = ? WHERE id = ? AND user_id = ?")
          .bind(paymentId, adId, auth.user.id).run();
      }

      for (const image of images) {
        const imageUrl = String(image.image_url || image.secure_url || image.url);
        const publicId = String(image.public_id || "").slice(0, 500);
        await env.DB.prepare(
          "INSERT INTO ad_images (ad_id, image_url, public_id) VALUES (?, ?, ?)"
        ).bind(adId, imageUrl, publicId || null).run();
      }

      return json({
        success: true,
        message: postingFee > 0 ? "Ad submitted. Payment is waiting for admin verification." : "Ad submitted and waiting for admin approval",
        ad_id: adId,
        payment_id: paymentId,
        payment_status: postingFee > 0 ? "pending" : null,
        amount: postingFee,
        image_count: images.length
      }, 201);
    } catch (error) {
      if (adId) {
        try {
          await env.DB.prepare("DELETE FROM ad_images WHERE ad_id = ?").bind(adId).run();
          await env.DB.prepare("DELETE FROM payments WHERE ad_id = ? AND user_id = ? AND payment_status = 'pending'").bind(adId, auth.user.id).run();
          await env.DB.prepare("DELETE FROM ads WHERE id = ? AND user_id = ? AND status = 'pending'").bind(adId, auth.user.id).run();
        } catch (cleanupError) {
          console.error("Ad rollback error:", String(cleanupError.message || cleanupError));
        }
      }
      const message = String(error.message || error);
      if (/unique|constraint/i.test(message)) {
        return json({ success: false, message: "এই Transaction ID আগে ব্যবহার করা হয়েছে অথবা পেমেন্ট তথ্য সঠিক নয়।" }, 409);
      }
      console.error("Ad submit error:", message);
      return json({ success: false, message: "Ad submission failed. Please check payment and image data." }, 500);
    }
  }

    if (method === "GET" && path === "/api/my-ads") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    try {

      const result = await env.DB.prepare(

        "SELECT id, category, title, description, price, location, contact, status, created_at, duration_days, expires_at, removal_reason, removed_at FROM ads WHERE user_id = ? ORDER BY id DESC"

      ).bind(auth.user.id).all();



      const ads = await attachAdImages(env, result.results || []);



      return json({

        success: true,

        ads

      });

    } catch (error) {

      console.error("My ads error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not load your ads."

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/my-ads/withdraw") {

    const auth = await getAuth(request, env);

    if (auth.error) return auth.error;



    const body = await readJson(request);

    const adId = Number(body && body.ad_id);



    if (!Number.isInteger(adId) || adId < 1) {

      return json({

        success: false,

        message: "Valid ad_id is required"

      }, 400);

    }



    try {

      const result = await env.DB.prepare(

        "UPDATE ads SET status = 'withdrawn' WHERE id = ? AND user_id = ? AND status IN ('pending', 'approved')"

      ).bind(adId, auth.user.id).run();



      if (!result.meta.changes) {

        const ad = await env.DB.prepare(

          "SELECT id, status FROM ads WHERE id = ? AND user_id = ?"

        ).bind(adId, auth.user.id).first();



        if (!ad) {

          return json({

            success: false,

            message: "Ad not found or you do not own this ad"

          }, 404);

        }



        return json({

          success: false,

          message: "This ad cannot be withdrawn because its status is " + ad.status

        }, 409);

      }



      return json({

        success: true,

        message: "Your ad has been withdrawn successfully",

        ad_id: adId,

        status: "withdrawn"

      });

    } catch (error) {

      console.error("Ad withdrawal error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not withdraw your ad"

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/setup-admin") {

    if (!env.ADMIN_SETUP_KEY) {

      return json({

        success: false,

        message: "ADMIN_SETUP_KEY secret is missing"

      }, 500);

    }



    const suppliedKey = request.headers.get("X-Admin-Setup-Key") || "";



    if (suppliedKey !== env.ADMIN_SETUP_KEY) {

      return json({

        success: false,

        message: "Invalid setup key"

      }, 403);

    }



    const body = await readJson(request);



    if (!body) {

      return json({

        success: false,

        message: "Invalid JSON body"

      }, 400);

    }



    const fullName = String(body.full_name || body.name || "").trim();

    const username = String(body.username || "").trim().toLowerCase();

    const email = String(body.email || "").trim().toLowerCase() || null;

    const phone = String(body.phone || "").trim() || null;

    const password = String(body.password || "");



    if (!fullName || !username || password.length < 12) {

      return json({

        success: false,

        message: "Full name, username and a password of at least 12 characters are required"

      }, 400);

    }



    try {

      const existing = await env.DB.prepare(

        "SELECT COUNT(*) AS total FROM users WHERE role = 'admin'"

      ).first();



      if (Number(existing.total) > 0) {

        return json({

          success: false,

          message: "An admin account already exists. Setup is closed."

        }, 409);

      }



      const passwordHash = await hashPassword(password);



      const result = await env.DB.prepare(

        "INSERT INTO users (full_name, username, email, phone, password_hash, role, status) VALUES (?, ?, ?, ?, ?, 'admin', 'active')"

      ).bind(

        fullName,

        username,

        email,

        phone,

        passwordHash

      ).run();



      return json({

        success: true,

        message: "Admin account created. Sign in using /api/login.",

        admin_id: result.meta.last_row_id

      }, 201);

    } catch (error) {

      console.error("Admin setup error:", String(error.message || error));



      return json({

        success: false,

        message: "Admin setup failed. Username/email/phone may already exist."

      }, 500);

    }

  }




  // Marketplace order APIs (separate from ad-posting-fee payments).
  if (path.startsWith("/api/orders") || path.startsWith("/api/seller/orders")) {
    const auth = await getAuth(request, env);
    if (auth.error) return auth.error;
    const user = auth.user;

    if (method === "POST" && path === "/api/orders") {
      const body = await readJson(request);
      const items = Array.isArray(body?.items) ? body.items : [];
      const buyerPhone = String(body?.buyer_phone || user.phone || "").trim();
      const address = String(body?.delivery_address || "").trim();
      const paymentMethod = String(body?.payment_method || "").trim().toLowerCase();
      const onlineMethod = String(body?.online_method || "").trim().toLowerCase();
      const payerName = String(body?.payer_name || "").trim();
      const transactionId = String(body?.transaction_id || "").trim();
      if (!address || address.length > 1000 || !buyerPhone || buyerPhone.length > 30) return json({success:false,message:"Delivery address and valid phone are required."},400);
      if (!items.length || items.length > 30 || !["online","cod"].includes(paymentMethod)) return json({success:false,message:"Invalid order items or payment method."},400);
      if (paymentMethod === "online" && (!["bkash","nagad","rocket"].includes(onlineMethod) || !payerName || !transactionId)) return json({success:false,message:"Online payment method, payer name and transaction ID are required."},400);
      const seen = new Set(); let subtotal = 0; const orderItems = [];
      for (const item of items) {
        const adId = Number(item.ad_id); const quantity = Number(item.quantity);
        if (!Number.isInteger(adId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99 || seen.has(adId)) return json({success:false,message:"Invalid or duplicate product item."},400);
        seen.add(adId);
        const ad = await env.DB.prepare("SELECT id,user_id,title,category,price,status FROM ads WHERE id = ?").bind(adId).first();
        if (!ad || ad.status !== "approved" || !Number.isFinite(Number(ad.price)) || Number(ad.price) <= 0) return json({success:false,message:"A product is unavailable or not approved."},409);
        if (Number(ad.user_id) === Number(user.id)) return json({success:false,message:"You cannot buy your own product."},400);
        const unit = Number(ad.price); const line = unit * quantity; subtotal += line;
        orderItems.push({ad_id:adId,seller_id:Number(ad.user_id),title:ad.title,category:ad.category,unit,quantity,line});
      }
      const settings = await env.DB.prepare("SELECT setting_key,setting_value FROM site_settings WHERE setting_key IN ('marketplace_delivery_charge','marketplace_commission_rate')").all();
      const sv = Object.fromEntries((settings.results||[]).map(x=>[x.setting_key,x.setting_value]));
      const delivery = Math.max(0,Number(sv.marketplace_delivery_charge ?? 0)||0);
      const commissionRate = Math.min(30,Math.max(0,Number(sv.marketplace_commission_rate ?? 7)||0));
      const commissionTotal = subtotal * commissionRate / 100;
      const orderNumber = "STB" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,6).toUpperCase();
      const paymentStatus = paymentMethod === "online" ? "pending" : "not_required";
      try {
        const result = await env.DB.prepare("INSERT INTO marketplace_orders (order_number,buyer_id,buyer_name,buyer_phone,delivery_address,payment_method,online_method,transaction_id,payer_name,payment_status,subtotal,delivery_charge,commission_rate,commission_total,grand_total,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending')")
          .bind(orderNumber,user.id,user.full_name,buyerPhone,address,paymentMethod,paymentMethod === "online" ? onlineMethod : null,paymentMethod === "online" ? transactionId : null,paymentMethod === "online" ? payerName : null,paymentStatus,subtotal,delivery,commissionRate,commissionTotal,subtotal+delivery).run();
        const orderId = Number(result.meta.last_row_id);
        for (const item of orderItems) {
          const commission = item.line * commissionRate / 100;
          await env.DB.prepare("INSERT INTO marketplace_order_items (order_id,ad_id,seller_id,product_title,category,unit_price,quantity,line_total,commission_amount,seller_amount,item_status) VALUES (?,?,?,?,?,?,?,?,?,?,'pending')")
            .bind(orderId,item.ad_id,item.seller_id,item.title,item.category,item.unit,item.quantity,item.line,commission,item.line-commission).run();
        }
        return json({success:true,message:"Order submitted for admin approval.",order_id:orderId,order_number:orderNumber,subtotal,delivery_charge:delivery,grand_total:subtotal+delivery,payment_status:paymentStatus},201);
      } catch (error) {
        console.error("Order create:", String(error.message || error));
        // Clean up a partially-created order if any item insert fails.
        try {
          await env.DB.prepare(
            "DELETE FROM marketplace_order_items WHERE order_id IN (SELECT id FROM marketplace_orders WHERE order_number = ?)"
          ).bind(orderNumber).run();
          await env.DB.prepare(
            "DELETE FROM marketplace_orders WHERE order_number = ?"
          ).bind(orderNumber).run();
        } catch (cleanupError) {
          console.error("Order cleanup:", String(cleanupError.message || cleanupError));
        }
        return json({ success: false, message: "Could not create order." }, 500);
      }
    }
    if (method === "GET" && path === "/api/orders") {
      const rows = await env.DB.prepare("SELECT o.*, (SELECT COUNT(*) FROM marketplace_order_items i WHERE i.order_id=o.id) AS item_count FROM marketplace_orders o WHERE o.buyer_id=? ORDER BY o.id DESC").bind(user.id).all();
      const orders = rows.results || [];
      for (const order of orders) { const it=await env.DB.prepare("SELECT * FROM marketplace_order_items WHERE order_id=? ORDER BY id").bind(order.id).all(); order.items=it.results||[]; }
      return json({success:true,orders});
    }
    if (method === "GET" && path === "/api/seller/orders") {
      const rows = await env.DB.prepare("SELECT i.*,o.order_number,o.buyer_name,o.buyer_phone,o.delivery_address,o.payment_method,o.online_method,o.payment_status,o.status AS order_status,o.created_at AS order_created_at FROM marketplace_order_items i JOIN marketplace_orders o ON o.id=i.order_id WHERE i.seller_id=? AND o.status IN ('approved','processing','shipped','delivered') ORDER BY o.id DESC").bind(user.id).all();
      return json({success:true,orders:rows.results||[]});
    }
    if (method === "POST" && path === "/api/seller/orders/status") {
      if (user.role === "admin") return json({success:false,message:"Use admin order controls."},400);
      const body=await readJson(request); const itemId=Number(body?.item_id); const status=String(body?.status||"");
      if (!Number.isInteger(itemId) || !["accepted","processing","shipped","delivered","cancelled"].includes(status)) return json({success:false,message:"Invalid item or status."},400);
      const result=await env.DB.prepare("UPDATE marketplace_order_items SET item_status=? WHERE id=? AND seller_id=? AND order_id IN (SELECT id FROM marketplace_orders WHERE status IN ('approved','processing','shipped'))").bind(status,itemId,user.id).run();
      return json({success:!!result.meta.changes,message:result.meta.changes?"Order item updated":"Order item not found or not available."},result.meta.changes?200:404);
    }
  }



  let adminAuth = null;



  if (path.startsWith("/api/admin/")) {

    adminAuth = await requireAdmin(request, env);

    if (adminAuth.error) return adminAuth.error;

  }

  if (method === "GET" && path === "/api/admin/analytics") {
    try {
      const [totals, pages, products, daily, monthly] = await Promise.all([
        env.DB.prepare(`
          SELECT
            SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) AS total_visits,
            SUM(CASE WHEN event_type = 'page_view' AND date(created_at) = date('now') THEN 1 ELSE 0 END) AS today_visits,
            COUNT(DISTINCT CASE WHEN event_type = 'page_view' THEN visitor_id END) AS unique_visitors,
            COUNT(DISTINCT CASE WHEN created_at >= datetime('now', '-5 minutes') THEN visitor_id END) AS active_visitors,
            SUM(CASE WHEN event_type = 'product_view' THEN 1 ELSE 0 END) AS product_views
          FROM analytics_events
        `).first(),
        env.DB.prepare("SELECT page_path, COUNT(*) AS views FROM analytics_events WHERE event_type = 'page_view' GROUP BY page_path ORDER BY views DESC LIMIT 10").all(),
        env.DB.prepare("SELECT item_id, COUNT(*) AS views FROM analytics_events WHERE event_type = 'product_view' AND item_id IS NOT NULL GROUP BY item_id ORDER BY views DESC LIMIT 10").all(),
        env.DB.prepare("SELECT date(created_at) AS day, COUNT(*) AS visits FROM analytics_events WHERE event_type = 'page_view' AND created_at >= datetime('now', '-30 days') GROUP BY date(created_at) ORDER BY day DESC LIMIT 30").all(),
        env.DB.prepare("SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS visits FROM analytics_events WHERE event_type = 'page_view' AND created_at >= datetime('now', '-12 months') GROUP BY strftime('%Y-%m', created_at) ORDER BY month DESC LIMIT 12").all()
      ]);
      return json({
        success: true,
        analytics: {
          total_visits: Number(totals?.total_visits || 0),
          today_visits: Number(totals?.today_visits || 0),
          unique_visitors: Number(totals?.unique_visitors || 0),
          active_visitors: Number(totals?.active_visitors || 0),
          product_views: Number(totals?.product_views || 0),
          popular_pages: pages.results || [],
          popular_products: products.results || [],
          daily_traffic: daily.results || [],
          monthly_traffic: monthly.results || []
        }
      });
    } catch (error) {
      console.error("Admin analytics error:", String(error.message || error));
      return json({ success: false, message: "Analytics data unavailable. Confirm the analytics migration was run." }, 503);
    }
  }





  const SETTINGS_MAP = {

    siteName: "site_name",

    logoUrl: "site_logo",

    faviconUrl: "favicon_url",

    siteDescription: "site_description",

    contactEmail: "contact_email",

    contactPhone: "contact_phone",

    maintenanceMode: "maintenance_mode",



    adminDisplayName: "admin_display_name",

    adminNotificationEmail: "admin_email",

    loginAlert: "login_alert",



    registrationEnabled: "registration_enabled",

    loginEnabled: "user_login_enabled",

    emailVerification: "email_verification",

    mobileVerification: "mobile_verification",

    newUserApproval: "user_approval",



    adPostingFee: "ad_posting_fee",

    featuredAdFee: "featured_ad_fee",

    adDuration: "ad_duration_days",

    adApproval: "ad_approval",
    marketplaceDeliveryCharge: "marketplace_delivery_charge",
    marketplaceCommissionRate: "marketplace_commission_rate",



    bkashNumber: "bkash_number",

    nagadNumber: "nagad_number",

    rocketNumber: "rocket_number",

    bankTransferInstructions: "bank_instructions",

    paymentInstructions: "payment_instructions",



    newUserAlert: "notify_new_user",

    newAdAlert: "notify_new_ad",

    paymentAlert: "notify_payment",

    notificationEmail: "notification_email",



    homepageBannerText: "homepage_banner",

    trendingZone: "trending_enabled",

    toolsSection: "tools_enabled",

    marketplaceSection: "marketplace_enabled",

    featuredTools: "featured_tools",



    aboutUs: "about_text",

    privacyPolicy: "privacy_policy",

    termsConditions: "terms_conditions",

    customerSupportUrl: "support_url",

    supportWhatsApp: "support_whatsapp"

  };




  if (method === "GET" && path === "/api/admin/orders") {
    const rows=await env.DB.prepare("SELECT * FROM marketplace_orders ORDER BY id DESC LIMIT 500").all();
    const orders=rows.results||[];
    for(const o of orders){const r=await env.DB.prepare("SELECT * FROM marketplace_order_items WHERE order_id=? ORDER BY id").bind(o.id).all();o.items=r.results||[];}
    return json({success:true,orders});
  }
  if (method === "POST" && path === "/api/admin/order-status") {
    const body=await readJson(request); const id=Number(body?.order_id); const status=String(body?.status||"");
    if(!Number.isInteger(id)||!["approved","rejected","processing","shipped","delivered","cancelled"].includes(status)) return json({success:false,message:"Invalid order or status."},400);
    const order=await env.DB.prepare("SELECT id,payment_method,payment_status,status FROM marketplace_orders WHERE id=?").bind(id).first();
    if(!order) return json({success:false,message:"Order not found."},404);
    if(status==="approved" && order.payment_method==="online" && order.payment_status!=="approved") return json({success:false,message:"Verify online payment before approving this order."},409);
    await env.DB.prepare("UPDATE marketplace_orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(status,id).run();
    if(status==="approved") await env.DB.prepare("UPDATE marketplace_order_items SET item_status='accepted' WHERE order_id=? AND item_status='pending'").bind(id).run();
    return json({success:true,message:"Order status updated."});
  }
  if (method === "POST" && path === "/api/admin/order-payment-status") {
    const body=await readJson(request); const id=Number(body?.order_id); const status=String(body?.status||"");
    if(!Number.isInteger(id)||!["approved","rejected"].includes(status)) return json({success:false,message:"Invalid payment status."},400);
    const result=await env.DB.prepare("UPDATE marketplace_orders SET payment_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND payment_method='online'").bind(status,id).run();
    return json({success:!!result.meta.changes,message:result.meta.changes?"Order payment updated.":"Online order not found."},result.meta.changes?200:404);
  }

  // Public payment settings used by the seller ad form.
  if (method === "GET" && path === "/api/public-settings") {
    try {
      const result = await env.DB.prepare(
        "SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('ad_posting_fee','bkash_number','nagad_number','rocket_number','payment_instructions','marketplace_delivery_charge','marketplace_commission_rate')"
      ).all();
      const values = {};
      for (const row of (result.results || [])) values[row.setting_key] = row.setting_value;
      const feeValue = Number(values.ad_posting_fee ?? 0);
      return json({
        success: true,
        settings: {
          adPostingFee: Number.isFinite(feeValue) && feeValue >= 0 ? feeValue : 0,
          bkashNumber: values.bkash_number || "",
          nagadNumber: values.nagad_number || "",
          rocketNumber: values.rocket_number || "",
          paymentInstructions: values.payment_instructions || "",
          marketplaceDeliveryCharge: Math.max(0, Number(values.marketplace_delivery_charge ?? 0) || 0),
          marketplaceCommissionRate: Math.min(30, Math.max(0, Number(values.marketplace_commission_rate ?? 7) || 0))
        }
      });
    } catch (error) {
      console.error("Public settings error:", String(error.message || error));
      return json({ success: false, message: "Could not load payment settings." }, 500);
    }
  }

  if (method === "GET" && path === "/api/admin/settings") {

    try {

      const result = await env.DB.prepare(

        "SELECT setting_key, setting_value FROM site_settings ORDER BY setting_key"

      ).all();



      const saved = {};



      for (const row of (result.results || [])) {

        saved[row.setting_key] = row.setting_value;

      }



      const settings = {};



      for (const [frontendKey, databaseKey] of Object.entries(SETTINGS_MAP)) {

        if (Object.prototype.hasOwnProperty.call(saved, databaseKey)) {

          settings[frontendKey] = saved[databaseKey];

        }

      }



      return json({

        success: true,

        settings

      });

    } catch (error) {

      console.error("Settings read error:", String(error.message || error));



      return json({

        success: false,

        message: "Settings table missing. Run migration-settings.sql in D1 first."

      }, 500);

    }

  }




  if (method === "POST" && path === "/api/admin/settings") {

    const body = await readJson(request);

    const settings = body && body.settings;



    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {

      return json({

        success: false,

        message: "Settings object is required."

      }, 400);

    }



    const entries = Object.entries(settings);



    if (

      entries.length > 50 ||

      entries.some(([key, value]) =>

        !Object.prototype.hasOwnProperty.call(SETTINGS_MAP, key) ||

        String(value ?? "").length > 10000

      )

    ) {

      return json({

        success: false,

        message: "Unknown setting or value too long."

      }, 400);

    }



    try {

      for (const [frontendKey, value] of entries) {

        const databaseKey = SETTINGS_MAP[frontendKey];



        await env.DB.prepare(

          `INSERT INTO site_settings

           (setting_key, setting_value, updated_at)

           VALUES (?, ?, CURRENT_TIMESTAMP)

           ON CONFLICT(setting_key)

           DO UPDATE SET

             setting_value = excluded.setting_value,

             updated_at = CURRENT_TIMESTAMP`

        ).bind(

          databaseKey,

          String(value ?? "")

        ).run();

      }



      return json({

        success: true,

        message: "Settings saved successfully",

        count: entries.length

      });

    } catch (error) {

      console.error("Settings save error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not save settings. Confirm the D1 migration was run."

      }, 500);

    }

  }




  if (method === "GET" && path === "/api/admin/users") {

    const result = await env.DB.prepare(

      "SELECT id, full_name, username, email, phone, role, status, created_at FROM users ORDER BY id DESC LIMIT 500"

    ).all();



    return json({

      success: true,

      users: result.results || []

    });

  }




  if (method === "GET" && path === "/api/admin/login-history") {

    const result = await env.DB.prepare(

      "SELECT login_history.id, login_history.user_id, users.username, users.full_name, login_history.login_time, login_history.login_status FROM login_history LEFT JOIN users ON users.id = login_history.user_id ORDER BY login_history.id DESC LIMIT 500"

    ).all();



    return json({

      success: true,

      login_history: result.results || []

    });

  }




  if (method === "GET" && path === "/api/admin/ads") {

    try {

      await env.DB.prepare(
        "UPDATE ads SET status = 'expired' WHERE status = 'approved' AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP"
      ).run();

      const result = await env.DB.prepare(
        "SELECT ads.*, users.username, users.full_name FROM ads LEFT JOIN users ON users.id = ads.user_id ORDER BY ads.id DESC LIMIT 500"
      ).all();



      const ads = await attachAdImages(env, result.results || []);



      return json({

        success: true,

        ads

      });

    } catch (error) {

      console.error("Admin ads error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not load admin ads."

      }, 500);

    }

  }




  if (method === "GET" && path === "/api/admin/payments") {

    try {

      const result = await env.DB.prepare(`

        SELECT p.id, p.user_id, p.payer_name, p.amount, p.purpose,

               p.payment_method AS method, p.transaction_id,

               p.payment_status AS status, p.payment_date AS created_at,

               p.admin_note, p.ad_id, a.title AS ad_title,

               u.username, u.full_name

        FROM payments p

        LEFT JOIN users u ON u.id = p.user_id

        LEFT JOIN ads a ON a.id = p.ad_id

        ORDER BY p.id DESC LIMIT 1000

      `).all();



      return json({

        success: true,

        payments: result.results || []

      });

    } catch (error) {

      console.error("Payments list error:", String(error.message || error));



      return json({

        success: false,

        message: "Could not load payment records."

      }, 500);

    }

  }



  if (method === "POST" && path === "/api/admin/payments") {

    const body = await readJson(request);



    if (!body) {

      return json({

        success: false,

        message: "Invalid JSON body"

      }, 400);

    }



    const userId = Number(body.user_id);

    const payerName = String(body.payer_name || "").trim();

    const amount = Number(body.amount);

    const purpose = String(body.purpose || "").trim();

    const paymentMethod = String(body.method || body.payment_method || "").trim();

    const transactionId = String(body.transaction_id || "").trim();

    const status = String(body.status || "pending").trim().toLowerCase();



    if (!Number.isInteger(userId) || userId < 1) {

      return json({

        success: false,

        message: "A valid User ID is required."

      }, 400);

    }



    if (

      !payerName ||

      !Number.isFinite(amount) ||

      amount <= 0 ||

      !purpose ||

      !paymentMethod ||

      !transactionId

    ) {

      return json({

        success: false,

        message: "Name, amount, purpose, payment method and Transaction ID are required."

      }, 400);

    }



    if (!["pending", "approved", "rejected"].includes(status)) {

      return json({

        success: false,

        message: "Invalid payment status."

      }, 400);

    }



    try {

      const user = await env.DB.prepare(

        "SELECT id FROM users WHERE id = ?"

      ).bind(userId).first();



      if (!user) {

        return json({

          success: false,

          message: "That User ID does not exist."

        }, 400);

      }



      const result = await env.DB.prepare(`

        INSERT INTO payments

        (user_id, payer_name, amount, purpose, payment_method, transaction_id, payment_status)

        VALUES (?, ?, ?, ?, ?, ?, ?)

      `).bind(

        userId,

        payerName,

        amount,

        purpose,

        paymentMethod,

        transactionId,

        status

      ).run();



      return json({

        success: true,

        message: "Payment record saved",

        payment_id: result.meta.last_row_id

      }, 201);

    } catch (error) {

      const message = String(error.message || error);



      if (/unique|constraint/i.test(message)) {

        return json({

          success: false,

          message: "Transaction ID already exists or payment data is invalid."

        }, 409);

      }



      console.error("Payment create error:", message);



      return json({

        success: false,

        message: "Could not save payment record."

      }, 500);

    }

  }



  if (method === "POST" && path === "/api/admin/payment-status") {
    const body = await readJson(request);
    const paymentId = Number(body && body.payment_id);
    const status = String(body && body.status || "").trim().toLowerCase();

    if (!Number.isInteger(paymentId) || paymentId < 1 || !["approved", "rejected"].includes(status)) {
      return json({ success: false, message: "Provide a valid payment ID and approved/rejected status." }, 400);
    }

    const payment = await env.DB.prepare(
      "SELECT id, ad_id FROM payments WHERE id = ?"
    ).bind(paymentId).first();
    if (!payment) return json({ success: false, message: "Payment not found" }, 404);

    await env.DB.prepare(
      "UPDATE payments SET payment_status = ? WHERE id = ?"
    ).bind(status, paymentId).run();

    if (status === "rejected" && payment.ad_id) {
      await env.DB.prepare(
        "UPDATE ads SET status = 'pending' WHERE id = ? AND posting_payment_id = ? AND status = 'approved'"
      ).bind(payment.ad_id, paymentId).run();
    }

    return json({
      success: true,
      message: status === "approved"
        ? "Payment approved. Admin may now approve the ad."
        : "Payment rejected; linked ad remains unpublished.",
      ad_id: payment.ad_id || null
    });
  }

    if (method === "POST" && path === "/api/admin/user-status") {

    const body = await readJson(request);

    const userId = Number(body && body.user_id);

    const status = String(body && body.status || "");



    if (

      !Number.isInteger(userId) ||

      userId < 1 ||

      !["active", "blocked"].includes(status)

    ) {

      return json({

        success: false,

        message: "Provide valid user_id and status (active/blocked)"

      }, 400);

    }



    if (userId === adminAuth.user.id) {

      return json({

        success: false,

        message: "You cannot change your own account status"

      }, 400);

    }



    const result = await env.DB.prepare(

      "UPDATE users SET status = ? WHERE id = ? AND role != 'admin'"

    ).bind(status, userId).run();



    return json({

      success: true,

      message: result.meta.changes

        ? "User status updated"

        : "User not found or is an admin"

    });

  }




  if (method === "POST" && path === "/api/admin/ad-status") {
    const body = await readJson(request);
    const adId = Number(body && body.ad_id);
    const status = String(body && body.status || "");
    if (!Number.isInteger(adId) || adId < 1 || !["approved", "rejected", "expired"].includes(status)) return json({ success: false, message: "Provide valid ad_id and status (approved/rejected/expired)" }, 400);
    const ad = await env.DB.prepare("SELECT id, status, duration_days, posting_payment_id FROM ads WHERE id = ?").bind(adId).first();
    if (!ad) return json({ success: false, message: "Ad not found" }, 404);
    if (ad.status === "removed") return json({ success: false, message: "এই বিজ্ঞাপন Admin সরিয়ে দিয়েছেন; পুনরায় Approve করা যাবে না।" }, 409);
    if (status === "approved") {
      const feeRow = await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'ad_posting_fee'").first();
      const feeValue = Number(feeRow?.setting_value ?? 0);
      const postingFee = Number.isFinite(feeValue) && feeValue >= 0 ? feeValue : 0;
      if (postingFee > 0) {
        const payment = ad.posting_payment_id ? await env.DB.prepare("SELECT id FROM payments WHERE id = ? AND ad_id = ? AND user_id = (SELECT user_id FROM ads WHERE id = ?) AND payment_status = 'approved'").bind(ad.posting_payment_id, adId, adId).first() : null;
        if (!payment) return json({ success: false, message: "এই বিজ্ঞাপন Approve করা যাবে না। আগে সংশ্লিষ্ট Posting Fee Payment Approve করুন।" }, 409);
      }
      const days = [1, 3, 7, 15, 30].includes(Number(ad.duration_days)) ? Number(ad.duration_days) : 7;
      const result = await env.DB.prepare("UPDATE ads SET status = 'approved', expires_at = datetime('now', '+' || ? || ' days') WHERE id = ? AND status != 'removed'").bind(days, adId).run();
      return json({ success: true, message: result.meta.changes ? "Ad approved; expiry timer started." : "Ad not found or unavailable." });
    }
    const result = await env.DB.prepare("UPDATE ads SET status = ?, expires_at = CASE WHEN ? = 'expired' THEN COALESCE(expires_at, CURRENT_TIMESTAMP) ELSE expires_at END WHERE id = ? AND status != 'removed'").bind(status, status, adId).run();
    return json({ success: true, message: result.meta.changes ? "Ad status updated" : "Ad not found or unavailable" });
  }

  if (method === "POST" && path === "/api/admin/ad-remove") {
    const body = await readJson(request);
    const adId = Number(body && body.ad_id);
    const reason = String(body && body.reason || "").trim();
    if (!Number.isInteger(adId) || adId < 1 || !reason || reason.length > 500) return json({ success: false, message: "বিজ্ঞাপন ID এবং সর্বোচ্চ ৫০০ অক্ষরের অপসারণের কারণ লিখুন।" }, 400);
    const result = await env.DB.prepare("UPDATE ads SET status = 'removed', removal_reason = ?, removed_at = CURRENT_TIMESTAMP, removed_by = ? WHERE id = ? AND status != 'removed'").bind(reason, adminAuth.user.id, adId).run();
    return json({ success: !!result.meta.changes, message: result.meta.changes ? "বিজ্ঞাপনটি সরানো হয়েছে এবং কারণ সংরক্ষণ করা হয়েছে।" : "বিজ্ঞাপন পাওয়া যায়নি অথবা আগেই সরানো হয়েছে।" }, result.meta.changes ? 200 : 404);
  }


  return json({

    success: false,

    message: "Route not found",

    path

  }, 404);

}



export default {

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(env.DB.prepare(
      "UPDATE ads SET status = 'expired' WHERE status = 'approved' AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP"
    ).run());
  },

  async fetch(request, env) {

    try {

      if (!env.JWT_SECRET) {

        return json({

          success: false,

          message: "Configuration missing: JWT_SECRET"

        }, 500);

      }



      return await handle(request, env);

    } catch (error) {

      console.error(

        "Unhandled Worker error:",

        error && error.stack ? error.stack : String(error)

      );



      return json({

        success: false,

        message: "Internal server error"

      }, 500);

    }

  }

};