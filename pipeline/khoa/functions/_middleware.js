/* Khoá bản xem bằng mật khẩu trên trang. Chỉ dùng cho atl-view-k7q2x (daily.yml đăng từ thư mục pipeline/khoa).
   Mật khẩu không nằm ở đây: trình duyệt băm PBKDF2 600.000 vòng rồi gửi kết quả, máy chủ so với KT.
   env.KHOA (đặt lúc đăng trang) ký cookie và cho bot, video đọc số qua đầu mục x-atl-may.
   Đổi mật khẩu: tạo salt mới trong TRANG và KT = sha256(kết quả PBKDF2); đổi KT là mọi máy phải nhập lại. */
const KT = 'ed3260d5323768ffdc86d0a3b3ec728005c5a279988c09f7431dafe8827aed2e', NGAY = 30;
const TRANG = "<!doctype html><html lang=\"vi\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex\"><title>Thời tiết thị trường</title><style>\n*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#0e131a;color:#e8ecf4;font-family:Inter,system-ui,\"Segoe UI\",Arial,sans-serif}\nform{width:100%;max-width:340px;background:#171d26;border:1px solid #2a3442;border-radius:14px;padding:26px 22px;text-align:center}img{height:48px;border-radius:9px;background:#fff;padding:4px}\nh1{font:400 22px Times New Roman,serif;margin:14px 0 20px}input,button{width:100%;min-height:46px;border-radius:10px;font-size:16px;font-family:inherit}input{background:#0e131a;border:1px solid #3a4658;color:#e8ecf4;padding:0 14px}button{margin-top:12px;border:0;background:#e8ecf4;color:#10151d;font-weight:600;cursor:pointer}button:disabled{opacity:.6}\np{color:#f2667a;font-size:14px;margin:12px 0 0;min-height:18px}</style></head><body><form id=\"f\"><img src=\"/logo-atl-mark.png\" alt=\"\"><h1>Thời tiết thị trường</h1><input id=\"m\" type=\"password\" placeholder=\"Mật khẩu\" aria-label=\"Mật khẩu\" autocomplete=\"current-password\" autocapitalize=\"none\" autofocus required><button id=\"n\">Vào xem</button><p id=\"l\" role=\"alert\"></p></form><script>\nvar f=document.getElementById('f'),m=document.getElementById('m'),n=document.getElementById('n'),l=document.getElementById('l');\nf.addEventListener('submit',async function(e){e.preventDefault();n.disabled=true;n.textContent='Đang kiểm tra…';l.textContent='';\ntry{var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(m.value.trim()),'PBKDF2',false,['deriveBits']);\nvar b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob('CubRnfJ3Fh8hr5pwyJ9joQ=='),function(c){return c.charCodeAt(0)}),iterations:600000},k,256);\nvar r=await fetch('/__vao',{method:'POST',body:btoa(String.fromCharCode.apply(null,new Uint8Array(b)))});\nif(r.ok){location.reload();return;}l.textContent=r.status===403?'Sai mật khẩu.':'Chưa vào được, thử lại sau ít phút.';}catch(x){l.textContent='Chưa vào được, thử lại sau ít phút.';}\nn.disabled=false;n.textContent='Vào xem';m.select();});<\/script></body></html>";
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const bang = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function ky(khoa, het) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(khoa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(het + '|' + KT)));
}
export async function onRequest({ request, env, next }) {
  const u = new URL(request.url), H = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  if (u.pathname === '/logo-atl-mark.png') return next();
  const khoa = env.KHOA || '';                                  // thiếu khoá thì đóng, không mở
  if (khoa) {
    if (bang(request.headers.get('x-atl-may') || '', khoa)) return next();
    if (u.pathname === '/__vao' && request.method === 'POST') {
      let b; try { b = Uint8Array.from(atob((await request.text()).slice(0, 100)), (c) => c.charCodeAt(0)); } catch (e) { b = new Uint8Array(); }
      if (!bang(hex(await crypto.subtle.digest('SHA-256', b)), KT)) return new Response('sai', { status: 403, headers: H });
      const het = Date.now() + NGAY * 864e5;
      return new Response('ok', { headers: { ...H, 'Set-Cookie': `atl_vao=${het}.${await ky(khoa, het)}; Path=/; Max-Age=${NGAY * 86400}; HttpOnly; Secure; SameSite=Lax` } });
    }
    const c = /(?:^|;\s*)atl_vao=(\d+)\.([0-9a-f]{64})/.exec(request.headers.get('Cookie') || '');
    if (c && +c[1] > Date.now() && bang(c[2], await ky(khoa, c[1]))) return next();
  }
  if ((request.headers.get('Accept') || '').includes('text/html')) return new Response(TRANG, { status: 401, headers: { ...H, 'Content-Type': 'text/html; charset=utf-8' } });
  return new Response('Cần mật khẩu', { status: 401, headers: H });
}
