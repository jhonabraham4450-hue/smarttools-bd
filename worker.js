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




  if (method === "POST" && path === "/api/register") {

    const body = await readJson(request);

