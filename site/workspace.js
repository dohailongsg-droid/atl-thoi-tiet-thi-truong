/* v154 · Workspace: người xem tự chọn bảng, kéo thả, đổi cỡ; lưu trên trình duyệt.
   Mỗi bảng là chính bảng của tab gốc, được MƯỢN sang đây khi mở tab Workspace và TRẢ về chỗ cũ khi rời tab. */
(function () {
  if (window.atlWS) return;
  var CELL = 40, GAP = 5, KEY = 'atl-ws1';
  /* [mã, tên, nhóm, rộng/12, cao tối đa khi tự co, rộng nhỏ nhất, cách lấy] · '#id' = thẻ có sẵn; '@' = phần dựng lại mỗi lần giá cập nhật; '=' = nguyên một tab */
  var F = [
    ['chi-so', 'Chỉ số chính', 'Bảng giá', 12, 5, 4, '@'], ['the-gioi', 'Thế giới', 'Bảng giá', 12, 6, 3, '@'],
    ['trong-ngay', 'VN-Index trong ngày', 'Bảng giá', 6, 10, 3, '@'], ['thanh-khoan', 'Thanh khoản trong ngày', 'Bảng giá', 6, 10, 3, '@'],
    ['bang-dien', 'Watchlist & bảng điện ngành', 'Bảng giá', 12, 18, 4, '@'], ['ban-do', 'Bản đồ nhiệt', 'Bảng giá', 6, 18, 4, '#card-ban-do'],
    ['tang', 'Tăng mạnh', 'Bảng giá', 4, 12, 3, '@'], ['giam', 'Giảm mạnh', 'Bảng giá', 4, 12, 3, '@'], ['gtgd', 'Giao dịch lớn nhất', 'Bảng giá', 4, 12, 3, '@'],
    ['ngoai', 'Khối ngoại hôm nay', 'Bảng giá', 4, 12, 3, '@'], ['tac-dong', 'Mã tác động VN-Index', 'Bảng giá', 6, 10, 4, '@'], ['nganh-phien', 'Ngành trong phiên', 'Bảng giá', 6, 10, 4, '@'], ['tien-quy', 'Vĩ mô & tiền của quỹ', 'Bảng giá', 4, 12, 3, '@'],
    ['huu-duyen', 'Hữu duyên', 'Bảng giá', 4, 12, 3, '@'], ['khau-vi', 'Khẩu vị thị trường', 'Bảng giá', 12, 18, 6, '#lv-kv-slot'], ['goc-nhin', 'Góc nhìn', 'Bảng giá', 6, 8, 3, '#tin-view'], ['tin-moi', 'Tin mới', 'Bảng giá', 6, 14, 3, '#lv-news-slot'],
    ['do-thi', 'Đồ thị', 'Theo mã', 8, 20, 4, '='], ['ho-so', 'Hồ sơ mã', 'Theo mã', 6, 20, 4, '='], ['so-sanh', 'So sánh mã', 'Theo mã', 8, 20, 5, '='], ['market-sense', 'Market Sense', 'Theo mã', 6, 18, 4, '='],
    ['tong-quan', 'Tổng quan', 'Thị trường', 12, 14, 6, '#card-tt-vm'], ['vnindex', 'VN-Index & Nhiệt kế', 'Thị trường', 6, 18, 4, '#card-lich-su'], ['vi-mo', 'Vĩ mô', 'Thị trường', 6, 18, 6, '#card-vimo'],
    ['dinh-gia', 'Định giá', 'Thị trường', 6, 16, 4, '#card-dgdb'], ['dinh-gia-ls', 'Định giá lịch sử', 'Thị trường', 6, 16, 4, '#card-dg-ls'], ['cau-truc', 'Cấu trúc thị trường', 'Thị trường', 6, 16, 4, '#card-cau-truc'],
    ['lai-lo', 'Lãi/lỗ 20 phiên', 'Thị trường', 6, 16, 4, '#card-phan-bo'], ['theo-thang', 'Hiệu suất theo tháng', 'Thị trường', 6, 16, 4, '#card-th'],
    ['tt-the-gioi', 'Thị trường thế giới', 'Thị trường', 8, 18, 5, '#card-tg'], ['von-ngoai', 'Dòng vốn ngoại', 'Thị trường', 6, 14, 4, '#card-dvn'], ['mua-lam-gi', 'Mùa này nên làm gì', 'Thị trường', 6, 16, 4, '#card-mua-lam-gi'], ['mua-chi-bao', 'Mùa nào thức nấy', 'Thị trường', 8, 18, 5, '#card-mua-chi-bao'],
    ['long-dau', 'Long đầu', 'Ngành & dòng tiền', 6, 18, 4, '#card-xep-hang'], ['rs', 'RS ngành & cổ phiếu', 'Ngành & dòng tiền', 6, 18, 4, '#card-rs'], ['nganh-vni', 'Ngành so với VN-Index', 'Ngành & dòng tiền', 6, 18, 5, '#card-nh'],
    ['rrg', 'RRG', 'Ngành & dòng tiền', 6, 20, 4, '#card-rrg'], ['chuyen-pha', 'Ngành chuyển pha', 'Ngành & dòng tiền', 6, 14, 4, '#card-chuyen-pha'], ['tien-gia', 'Thanh khoản và giá', 'Ngành & dòng tiền', 6, 18, 4, '#card-tien-gia'], ['tk-nganh', 'Thanh khoản theo ngành', 'Ngành & dòng tiền', 6, 16, 4, '#card-nganh'], ['top20', 'Top 20 thanh khoản', 'Ngành & dòng tiền', 6, 16, 4, '#card-top'],
    ['mua', 'Hôm nay mua gì', 'Lọc mã', 6, 16, 4, '#card-mua-hom-nay'], ['dang-giu', 'Đang giữ', 'Lọc mã', 6, 14, 4, '#card-dang-giu'], ['theo-doi', 'Theo dõi', 'Lọc mã', 6, 14, 4, '#card-theo-doi'], ['bo-loc', 'Bộ lọc', 'Lọc mã', 8, 20, 5, '='],
    ['mua-nay', 'Mùa hiện tại', 'Lọc mã', 6, 12, 4, '#card-mua'], ['diem-phien', 'Thành phần điểm phiên', 'Lọc mã', 4, 12, 3, '#card-thanh-phan'], ['la-chan', 'Lá chắn', 'Lọc mã', 6, 12, 4, '#card-la-chan'], ['su-kien', 'Sự kiện 10 ngày tới', 'Lọc mã', 6, 8, 3, '#card-ev'],
    ['lich-su-loc', 'Lịch sử tín hiệu đã chốt', 'Lọc mã', 6, 16, 4, '#card-lich-su-loc'], ['kiem-chung', 'Kiểm chứng thực tế', 'Lọc mã', 8, 16, 5, '#card-forward'], ['chua-mua', 'Theo dõi chưa mua', 'Lọc mã', 6, 14, 4, '#card-theo-doi-ls'],
    ['quy-mo', 'Quỹ mở', 'Dòng tiền lớn', 8, 20, 5, '='], ['ngoai-td', 'Khối ngoại & Tự doanh', 'Dòng tiền lớn', 8, 20, 5, '='], ['quy-qt', 'Quỹ quốc tế', 'Dòng tiền lớn', 8, 20, 5, '='],
    ['danh-muc', 'Danh mục', 'Khác', 8, 20, 5, '='], ['backtest', 'Backtest', 'Khác', 8, 20, 5, '='], ['insights', 'ATL Insights', 'Khác', 8, 20, 4, '=']
  ];
  var FX = { 'do-thi': 17, 'ho-so': 17, 'bo-loc': 15, 'quy-mo': 16, 'ngoai-td': 16, 'quy-qt': 16, 'danh-muc': 15, 'backtest': 15, 'so-sanh': 16, 'market-sense': 15, 'insights': 16 };
  var D = {}; F.forEach(function (f) { D[f[0]] = { id: f[0], ten: f[1], nhom: f[2], w: f[3], hm: f[4], mw: f[5], src: f[6] }; });
  var MAU = [
    ['All in one', [['chi-so', 0, 0, 12, 4], ['bang-dien', 0, 4, 6, 18], ['ban-do', 6, 4, 6, 26], ['thanh-khoan', 0, 22, 3, 9], ['trong-ngay', 3, 22, 3, 9], ['tang', 6, 30, 3, 9], ['giam', 9, 30, 3, 9], ['tac-dong', 0, 31, 6, 8],
      ['rs', 0, 39, 6, 18], ['do-thi', 6, 39, 6, 36], ['long-dau', 0, 57, 6, 18], ['nganh-vni', 0, 75, 6, 18], ['dinh-gia-ls', 6, 75, 6, 16], ['dinh-gia', 6, 91, 6, 10], ['rrg', 0, 93, 6, 17], ['vi-mo', 6, 101, 6, 20], ['theo-thang', 0, 110, 6, 11]]],
    ['Toàn cảnh', [['chi-so', 0, 0, 12, 4], ['vnindex', 0, 4, 6, 15], ['ban-do', 6, 4, 6, 15], ['tang', 0, 19, 4, 10], ['giam', 4, 19, 4, 10], ['ngoai', 8, 19, 4, 10]]],
    ['Soi mã', [['do-thi', 0, 0, 8, 18], ['tang', 8, 0, 4, 9], ['gtgd', 8, 9, 4, 9], ['ho-so', 0, 18, 12, 18]]],
    ['Ngành & dòng tiền', [['bang-dien', 0, 0, 12, 13], ['long-dau', 0, 13, 6, 15], ['rrg', 6, 13, 6, 15], ['nganh-phien', 0, 28, 6, 8], ['ngoai', 6, 28, 6, 8]]],
    ['Trong phiên', [['chi-so', 0, 0, 12, 5], ['bang-dien', 0, 5, 6, 18], ['the-gioi', 6, 5, 6, 4], ['ban-do', 6, 9, 6, 22], ['thanh-khoan', 0, 23, 3, 9], ['trong-ngay', 3, 23, 3, 9], ['tang', 0, 32, 3, 6], ['giam', 3, 32, 3, 6], ['tac-dong', 6, 31, 6, 7]]],
    ['Mã mạnh', [['rs', 0, 0, 4, 22], ['do-thi', 4, 0, 8, 40], ['long-dau', 0, 22, 4, 18]]],
    ['Ngành & định giá', [['nganh-vni', 0, 0, 6, 20], ['dinh-gia-ls', 6, 0, 6, 16], ['rrg', 6, 16, 6, 17], ['vi-mo', 0, 20, 6, 23], ['dinh-gia', 6, 33, 6, 10]]]
  ];
  var css = document.createElement('style');
  css.textContent = '.wb{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 12px;align-items:start}.wb-r{min-width:0}.wb-menu[hidden]+.wb-r{grid-column:1/-1}.wb-bar{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 0}.wb-bar button,.wb-e button{font:inherit;font-size:13px;border:1px solid var(--color-border-line);background:none;color:var(--color-fg);border-radius:8px;padding:5px 12px;cursor:pointer}.wb-bar button:hover,.wb-e button:hover{background:var(--color-panel)}.wb-bar button[aria-pressed="true"]{background:var(--color-fg);color:var(--color-bg);font-weight:600}.wb-bar .sp{flex:1}.wb button:focus-visible{outline:2px solid var(--color-fg);outline-offset:1px}'
    + '.wb-n{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;border:1px solid var(--color-border-line);border-left:3px solid #5a93cc;border-radius:8px;background:var(--color-panel);padding:7px 12px;font-size:13px;margin-top:8px}.wb-n span{color:var(--color-fg-muted)}.wb-n i{flex:1}.wb-n button{font:inherit;border:1px solid var(--color-border-line);background:none;color:var(--color-fg);border-radius:7px;padding:4px 11px;cursor:pointer}.wb-n .x{border:0;font-size:18px;line-height:1;color:var(--color-fg-muted);padding:4px 6px}'
    + '.wb-bar input{font:inherit;font-size:13px;width:9rem;border:1px solid var(--color-fg-muted);background:var(--color-bg);color:var(--color-fg);border-radius:8px;padding:4px 10px}'
    + '.wb-menu{width:228px;position:sticky;top:calc(var(--atl-tabs-h,0px) + 8px);max-height:calc(100vh - var(--atl-tabs-h,0px) - 24px);overflow:auto;scrollbar-width:thin;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-panel);padding:8px 8px 64px;box-sizing:border-box}.wb-menu[hidden]{display:none}.wb-menu input[type=search]{font:inherit;font-size:13px;width:100%;box-sizing:border-box;border:1px solid var(--color-border-line);border-radius:7px;background:var(--color-bg);color:var(--color-fg);padding:6px 9px}.wb-mh{display:flex;gap:6px;position:sticky;top:-8px;margin:-8px;padding:8px;background:var(--color-panel);z-index:1}.wb-mh button{flex:none;font:inherit;font-size:20px;line-height:1;border:0;border-radius:7px;background:none;color:var(--color-fg-muted);padding:4px 9px;cursor:pointer}.wb-mh button:hover{color:var(--color-fg);background:color-mix(in srgb,var(--color-fg) 8%,transparent)}.wb-menu h4{margin:12px 6px 3px;font-size:12px;font-weight:600;color:var(--color-fg-muted)}'
    + '.wb-mi{display:flex;align-items:center;gap:8px;padding:6px;border-radius:7px;font-size:13px;line-height:1.25;cursor:grab;user-select:none;color:var(--color-fg)}.wb-mi:hover{background:color-mix(in srgb,var(--color-fg) 8%,transparent)}.wb-mi i{flex:none;width:15px;height:15px;border:1px solid var(--color-fg-muted);border-radius:4px;font:700 11px/14px sans-serif;text-align:center;color:transparent}.wb-mi[aria-checked="true"] i{background:var(--sem-up);border-color:var(--sem-up);color:#fff}.wb-mi:focus-visible{outline:2px solid var(--color-fg);outline-offset:-2px}.wb-ma{position:fixed;left:0;top:0;z-index:99;pointer-events:none;background:var(--color-fg);color:var(--color-bg);font-size:13px;font-weight:600;padding:6px 12px;border-radius:8px}.wb-kh{position:absolute;z-index:5;pointer-events:none;box-sizing:border-box;border:2px dashed var(--color-fg-muted);border-radius:10px;background:color-mix(in srgb,var(--color-fg) 8%,transparent)}.wb-kh[hidden]{display:none}#dash-root.wb-rong{max-width:none}.wb-b>.tpb>h3,.wb-b>.bd>summary,.wb-b>[data-ws="tac-dong"]>h3,.wb-b>[data-ws="nganh-phien"]>h3{display:none}.wb-b>.atl-card{padding:14px}'
    + '.wb .grid-stack{min-height:60vh}.wb .grid-stack>.grid-stack-item>.grid-stack-item-content{display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-panel)}.wb-h{flex:none;display:flex;align-items:center;gap:4px;padding:3px 4px 3px 10px;border-bottom:1px solid var(--color-border-line);font-size:12px;color:var(--color-fg-muted);cursor:move;user-select:none;touch-action:none}.wb-h b{flex:1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wb-h button{font:inherit;font-size:15px;line-height:1;border:0;background:none;color:var(--color-fg-muted);cursor:pointer;padding:5px 8px;border-radius:6px}.wb-h button:hover{color:var(--color-fg);background:color-mix(in srgb,var(--color-fg) 10%,transparent)}'
    /* mũi tên gợi ý của ô nhập mã làm Chrome sập khi lưới đổi vị trí bảng → ẩn trong Workspace, gõ vẫn có gợi ý */
    + '.wb input::-webkit-calendar-picker-indicator{display:none!important}'
    + '.wb-b>[hidden]{display:none!important}.wb-b{--atl-tabs-h:0px;position:relative;flex:1;min-height:0;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}.wb-c{container-type:inline-size}.wb-b svg[aria-label="Thang giá"]{display:block;margin:0 auto;max-width:1400px}.wb-b>.atl-card,.wb-b>.lv-box{border:0;border-radius:0;margin:0!important;background:none}.wb-b>.lv-kpis,.wb-b>#lv-kv-slot,.wb-b>#lv-news-slot,.wb-b>.lv-tgw{margin:0;padding:8px}.wb-b>.bd{margin:0;border:0;border-radius:0}.wb-b>.atl-docked{padding:8px}.wb-b>.atl-docked .atl-jump{display:none}.wb-b .wb-k{padding:16px;font-size:13px;color:var(--color-fg-muted)}'
    + '@container (max-width:900px){.lv-tg{grid-template-columns:repeat(4,minmax(0,1fr))}.wb .bd-all{grid-template-columns:repeat(4,minmax(0,1fr))}}@container (max-width:640px){.wb .bd-w2{grid-column:1/-1;grid-row:auto;height:auto;min-height:0}.wb .bd-w2>.bd-sec{flex:none}.wb .bd-w2 .bd-g{max-height:320px}.lv-tg,.wb .bd-all{grid-template-columns:repeat(3,minmax(0,1fr))}.tpb-t{font-size:12px}}@container (max-width:420px){.lv-tg,.wb .bd-all{grid-template-columns:repeat(2,minmax(0,1fr))}.tpb-t td{padding:6px 3px}}'
    + '.wb .grid-stack-placeholder>.placeholder-content{border:2px dashed var(--color-fg-muted);border-radius:10px;background:color-mix(in srgb,var(--color-fg) 8%,transparent)}.wb-e{padding:12vh 16px;text-align:center;color:var(--color-fg-muted);font-size:14px}.wb-e div{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px}.wb-e[hidden]{display:none}'
    + '@media(max-width:900px){.wb{grid-template-columns:minmax(0,1fr)}.wb-menu{position:fixed;z-index:60;left:8px;top:auto;bottom:8px;width:min(300px,calc(100vw - 16px));max-height:70vh;box-shadow:0 8px 30px rgba(0,0,0,.45)}.wb-mi{padding:10px 8px;font-size:15px}.wb .grid-stack-item>.ui-resizable-handle{display:none!important}}';
  document.head.appendChild(css);
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var root = document.getElementById('workspace'), S = null, on = false, grid = null, host = null, muon = {}, busy = false, sua = false;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!S || !Array.isArray(S.ds) || !S.ds.length) S = { cur: 0, bd3: 1, menu: false, ds: [{ ten: MAU[0][0], o: MAU[0][1].map(function (a) { return { id: a[0], x: a[1], y: a[2], w: a[3], h: a[4] }; }) }] };
  S.ds.forEach(function (w) { w.ten = String(w.ten || 'Workspace').slice(0, 30); w.o = (Array.isArray(w.o) ? w.o : []).filter(function (q) { return q && D[q.id]; }); });
  if (!S.ds[S.cur]) S.cur = 0;
  /* v172: watchlist cao 3 ô, nới bảng điện ở bố cục đã lưu một lần cho vừa */
  if (!S.bd3) { S.bd3 = 1; S.ds.forEach(function (w) { var b = w.o.filter(function (q) { return q.id === 'bang-dien'; })[0]; if (!b || !(b.h < 18) || !(b.w >= 6)) return; var c = b.y + b.h, d = 18 - b.h; w.o.forEach(function (q) { if (q !== b && q.y >= c && q.x < b.x + b.w && q.x + q.w > b.x) q.y += d; }); b.h = 18; }); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function cur() { return S.ds[S.cur]; }
  function slug(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/^workspace-(\d+)$/, '$1'); }
  function gon(t) { return t.replace(/-/g, ''); }
  function tuMau(q) { cur().o = q[1].map(function (a) { return { id: a[0], x: a[1], y: a[2], w: a[3], h: a[4] }; }); if (/^Workspace \d+$/.test(cur().ten)) cur().ten = q[0]; }
  function tim(s) {   /* mở theo tên trên link: có sẵn thì chọn; là mẫu mà máy này chưa có thì tạo từ mẫu */
    s = gon(s || ''); if (!s) return false; for (var i = 0; i < S.ds.length; i++) if (gon(slug(S.ds[i].ten)) === s) { if (i === S.cur) return false; S.cur = i; luu(); return true; }
    var q = MAU.filter(function (m) { return gon(slug(m[0])) === s; })[0]; if (!q) return false;
    var tr = -1; S.ds.forEach(function (w, k) { if (tr < 0 && !w.o.length && /^Workspace \d+$/.test(w.ten)) tr = k; });
    if (tr < 0) { if (S.ds.length >= 8) return false; S.ds.push({ ten: 'Workspace ' + (S.ds.length + 1), o: [] }); tr = S.ds.length - 1; } S.cur = tr; tuMau(q); luu(); return true;
  }
  function luu() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function has(id) { return !!muon[id]; }
  window.atlWsHas = function (id) { return on && has(id); };

  /* ---- mượn / trả bảng ---- */
  function live(id) { var a = document.querySelectorAll('#trong-phien [data-ws="' + id + '"]'); return a[a.length - 1] || null; }
  function lay(id) {
    var d = D[id]; if (d.src === '@') return live(id); if (d.src === '=') return document.getElementById(id); return document.querySelector(d.src);
  }
  function tra(id) {
    var m = muon[id]; if (!m) return; delete muon[id];
    if (m.sec) { m.n.classList.remove('atl-docked'); m.n.classList.add('atl-sec'); m.n.hidden = true; }
    if (m.moc.isConnected) m.moc.replaceWith(m.n); else if (D[id].src !== '@') { var p = document.getElementById('trong-phien'); if (id === 'ban-do' || id === 'goc-nhin') p.appendChild(m.n); } else m.n.remove();
  }
  function gan(id, b) {
    var n = lay(id); if (!n || b.contains(n)) return !!n;
    if (muon[id]) tra(id);
    var moc = document.createComment('ws ' + id), sec = D[id].src === '='; n.replaceWith(moc); b.textContent = ''; b.appendChild(n); muon[id] = { n: n, moc: moc, sec: sec };
    if (sec) { n.classList.remove('atl-sec'); n.classList.add('atl-docked'); n.hidden = false; if (window.atlNap) window.atlNap(id); if (id === 'bo-loc' && window.atlBLload) window.atlBLload(); if (id === 'backtest' && window.atlBTload) window.atlBTload(); if (id === 'danh-muc' && window.atlDMload) window.atlDMload(); if (id === 'market-sense' && window.atlMSload) window.atlMSload(); }
    if (id === 'bang-dien') n.open = true;
    return true;
  }
  function trong(b) { var n = b.firstElementChild; if (!n || ((n.hidden || n.style.display === 'none' || !n.childElementCount) && !n.classList.contains('wb-k'))) { if (!b.querySelector(':scope>.wb-k')) b.appendChild(el('div', 'wb-k', 'Chưa có dữ liệu')); } else { var k = b.querySelector(':scope>.wb-k'); if (k && k !== n) k.remove(); } }
  function o(id) { return host ? host.querySelector('.grid-stack-item[data-id="' + id + '"]') : null; }
  function dien() { host.querySelectorAll('.grid-stack-item').forEach(function (it) { var b = it.querySelector('.wb-b'); gan(it.dataset.id, b); trong(b); }); }
  var rt = null; function ve(ms) { clearTimeout(rt); rt = setTimeout(function () { if (!on) return; try { window.atlRedraw && window.atlRedraw(); } catch (e) {} try { window.dispatchEvent(new Event('resize')); } catch (e) {} host.querySelectorAll('.wb-b').forEach(trong); }, ms || 60); }
  window.atlWsLive = function () { if (!on) return; Object.keys(D).forEach(function (id) { if (D[id].src !== '@') return; var it = o(id); if (it) { var b = it.querySelector('.wb-b'), y = b.scrollTop; gan(id, b); trong(b); b.scrollTop = y; } }); };

  /* ---- lưới ---- */
  function cao(id) {   /* chiều cao vừa nội dung ở đúng độ rộng đang có */
    if (FX[id]) return FX[id]; var it = o(id); if (!it) return 8; var b = it.querySelector('.wb-b'), n = b.firstElementChild; if (!n) return 5;
    var h = Math.max(n.scrollHeight, n.offsetHeight) + it.querySelector('.wb-h').offsetHeight + GAP * 2 + 6; return Math.max(3, Math.min(D[id].hm, Math.ceil(h / CELL)));
  }
  function them(q, tuCo) {
    if (o(q.id)) return null; var d = D[q.id], it = el('div', 'grid-stack-item'), c = el('div', 'grid-stack-item-content'), h = el('div', 'wb-h'), b = el('div', 'wb-b' + (d.src === '=' ? '' : ' wb-c')), x = el('button', null, '×');
    it.dataset.id = q.id; h.appendChild(el('b', null, d.ten)); x.type = 'button'; x.title = 'Bỏ ' + d.ten; x.setAttribute('aria-label', x.title); x.addEventListener('click', function () { bo(q.id); }); x.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); x.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    h.appendChild(x); c.appendChild(h); c.appendChild(b); it.appendChild(c); host.appendChild(it);
    var g = { w: Math.min(12, q.w || d.w), h: q.h || FX[q.id] || 8, minW: d.mw, minH: 3 }; if (q.x == null) g.autoPosition = true; else { g.x = q.x; g.y = q.y; }
    grid.makeWidget(it, g); gan(q.id, b); trong(b);
    if (tuCo) { ve(30); setTimeout(function () { if (!on || !o(q.id)) return; grid.update(it, { h: cao(q.id) }); ghi(); dongMa(); }, 420); }
    return it;
  }
  function bo(id) { var it = o(id); if (!it) return; tra(id); grid.removeWidget(it, true); ghi(); tick(); }
  function ghi() {
    if (busy || !on || !grid) return; var W = cur(), cu = {}; W.o.forEach(function (q) { cu[q.id] = q; });
    var rong = grid.getColumn() === 12;
    W.o = grid.engine.nodes.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; }).map(function (n) { var id = n.el.dataset.id, c = cu[id]; return rong ? { id: id, x: n.x, y: n.y, w: n.w, h: n.h } : (c ? c : { id: id, w: D[id].w, h: n.h }); });
    luu(); E.hidden = !!W.o.length;
  }
  /* xếp gọn: bảng nằm sát nhau, mỗi hàng luôn kín 12 cột và bằng chiều cao; hai bảng thấp thì chồng lên nhau */
  function xepGon() {
    if (grid.getColumn() !== 12) { grid.compact(); return; }
    var L = grid.engine.nodes.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; }).map(function (n) { var id = n.el.dataset.id; return { id: id, w: Math.max(D[id].mw, Math.min(n.w, 12)), h: n.h }; });
    var R = [], r = null;
    L.forEach(function (q) {
      if (r) { var c = r.c[r.c.length - 1]; if (r.c.length > 1 || r.c[0].h < r.h) { if (c.w === q.w && c.h + q.h <= r.h + 1 && r.c.length > 1) { c.q.push(q); c.h += q.h; return; } }
        if (r.w + q.w <= 12) { r.c.push({ w: q.w, h: q.h, q: [q] }); r.w += q.w; r.h = Math.max(r.h, q.h); return; } }
      r = { w: q.w, h: q.h, c: [{ w: q.w, h: q.h, q: [q] }] }; R.push(r);
    });
    var y = 0, out = [];
    R.forEach(function (r) {
      var con = 12 - r.w, i = 0; while (con > 0) { r.c[i % r.c.length].w++; con--; i++; }
      var x = 0; r.c.forEach(function (c) { var yy = y, k = r.h - c.h; c.q.forEach(function (q, j) { var h = q.h + (j === c.q.length - 1 ? k : 0); out.push({ id: q.id, x: x, y: yy, w: c.w, h: Math.max(3, h) }); yy += h; }); x += c.w; }); y += r.h; });
    cur().o = out; luu(); moi();
  }
  function moi() {   /* dựng lại lưới từ bản đã lưu */
    busy = true; Object.keys(muon).forEach(tra); grid.removeAll(true); grid.batchUpdate(); var P = cur().o.slice(), mot = grid.getColumn() === 1, yy = 0; P.forEach(function (q) { if (!mot) return them(q); them({ id: q.id, x: 0, y: yy, w: 1, h: q.h }); yy += q.h || 8; }); grid.batchUpdate(false); busy = false; E.hidden = !!P.length; tick(); thanh(); ve(60); setTimeout(function () { ve(1); dongMa(); }, 700);
  }

  function dongMa() { if (!on || !has('ho-so')) return; var a = document.getElementById('hs-ma'); var co = a && /^[A-Z0-9]{2,}/.test(a.textContent.trim()), m = has('do-thi') && window.atlCurSym && window.atlCurSym(); if (co && (!m || a.textContent.trim() === m)) return; giu = true; try { openP(m || 'VNINDEX'); } finally { giu = false; } }

  /* ---- thanh trên, danh sách chức năng ---- */
  var bar, menu, E;
  function thanh() {
    if (window.atlLink && window.atlWS && on) window.atlLink(true); bar.textContent = '';
    var m = el('button', null, '☰ Chức năng'); m.type = 'button'; m.setAttribute('aria-pressed', String(!menu.hidden)); m.addEventListener('click', function () { menu.hidden = !menu.hidden; if (innerWidth > 900) S.menu = !menu.hidden; luu(); thanh(); doCot(); }); bar.appendChild(m);
    S.ds.forEach(function (w, i) {
      if (sua && i === S.cur) { var ip = el('input'); ip.value = w.ten; ip.maxLength = 30; ip.setAttribute('aria-label', 'Tên workspace'); var xong = function () { if (!sua) return; sua = false; w.ten = ip.value.trim() || w.ten; luu(); thanh(); }; ip.addEventListener('blur', xong); ip.addEventListener('keydown', function (e) { if (e.key === 'Enter') xong(); else if (e.key === 'Escape') { sua = false; thanh(); } }); bar.appendChild(ip); setTimeout(function () { ip.focus(); ip.select(); }, 0); return; }
      var b = el('button', null, w.ten); b.type = 'button'; b.setAttribute('aria-pressed', String(i === S.cur)); if (i === S.cur) b.title = 'Bấm để đổi tên';
      b.addEventListener('click', function () { if (i === S.cur) { sua = true; thanh(); return; } S.cur = i; luu(); moi(); }); bar.appendChild(b);
    });
    var nut = function (t, tt, fn) { var b = el('button', null, t); b.type = 'button'; b.title = tt; b.setAttribute('aria-label', tt); b.addEventListener('click', fn); bar.appendChild(b); return b; };
    if (S.ds.length < 8) nut('+', 'Thêm workspace', function () { S.ds.push({ ten: 'Workspace ' + (S.ds.length + 1), o: [] }); S.cur = S.ds.length - 1; luu(); moi(); });
    bar.appendChild(el('span', 'sp'));
    if (cur().o.length) { nut('Xếp gọn', 'Xếp các bảng sát nhau, kín hàng', xepGon); }
    if (cur().o.length || S.ds.length > 1) { var x = nut(cur().o.length ? 'Xoá hết' : 'Xoá workspace', cur().o.length ? 'Bỏ hết bảng trong workspace này' : 'Xoá workspace này', function () {
      if (cur().o.length && !x.dataset.ok) { x.dataset.ok = '1'; x.textContent = 'Bấm lần nữa để xoá'; setTimeout(function () { if (x.isConnected) thanh(); }, 3000); return; }
      if (cur().o.length) cur().o = []; else { S.ds.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); } luu(); moi(); }); }
  }
  function tick() { menu.querySelectorAll('.wb-mi').forEach(function (m) { m.setAttribute('aria-checked', String(!!o(m.dataset.id))); }); }
  function doi(id) { if (o(id)) { bo(id); thanh(); return; } var it = them({ id: id }, true); ghi(); tick(); thanh(); if (it) setTimeout(function () { it.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 460); }
  /* kéo từ danh sách vào lưới (chuột); màn hình cảm ứng thì chạm để tick */
  function keoVao(e, m, id) {
    if (e.pointerType !== 'mouse' || e.button || o(id)) return; var x0 = e.clientX, y0 = e.clientY, ma = null, kh = null, cho = null, d = D[id];
    function o1(ev) { var r = host.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top - 60 || ev.clientY > Math.max(r.bottom, innerHeight)) return null; var c = grid.getColumn(), cw = r.width / c, w = Math.min(d.w, c), b = w === 8 ? 4 : w; return { x: Math.max(0, Math.min(c - w, Math.round(((ev.clientX - r.left) / cw - w / 2) / b) * b)), y: Math.max(0, Math.floor((ev.clientY - r.top) / CELL)), w: w, cw: cw }; }
    function di(ev) {
      if (!ma) { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return; ma = el('div', 'wb-ma', d.ten); kh = el('div', 'wb-kh'); root.appendChild(ma); host.appendChild(kh); m.dataset.keo = '1'; }
      ma.style.transform = 'translate(' + (ev.clientX + 12) + 'px,' + (ev.clientY + 8) + 'px)'; cho = o1(ev); kh.hidden = !cho; if (cho) kh.style.cssText = 'left:' + cho.x * cho.cw + 'px;top:' + cho.y * CELL + 'px;width:' + cho.w * cho.cw + 'px;height:' + (FX[id] || 8) * CELL + 'px';
    }
    function tha() { document.removeEventListener('pointermove', di); document.removeEventListener('pointerup', tha); document.removeEventListener('pointercancel', huy); if (!ma) return; ma.remove(); kh.remove(); setTimeout(function () { delete m.dataset.keo; }, 0); if (!cho || !on) return; them({ id: id, x: cho.x, y: cho.y, w: d.w }, true); ghi(); tick(); thanh(); }
    function huy() { cho = null; tha(); }
    document.addEventListener('pointermove', di); document.addEventListener('pointerup', tha); document.addEventListener('pointercancel', huy);
  }
  function dsMenu() {
    var s = el('input'); s.type = 'search'; s.placeholder = 'Tìm chức năng'; s.setAttribute('aria-label', 'Tìm chức năng'); var hd = el('div', 'wb-mh'), dg = el('button', null, '×'); dg.type = 'button'; dg.title = 'Ẩn danh sách'; dg.setAttribute('aria-label', dg.title); dg.addEventListener('click', function () { menu.hidden = true; if (innerWidth > 900) S.menu = false; luu(); thanh(); doCot(); }); hd.appendChild(s); hd.appendChild(dg); menu.appendChild(hd);
    var nh = '', bd = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); };
    F.forEach(function (f) {
      if (f[2] !== nh) { nh = f[2]; menu.appendChild(el('h4', null, nh)); }
      var m = el('div', 'wb-mi'); m.dataset.id = f[0]; m.tabIndex = 0; m.setAttribute('role', 'checkbox'); m.appendChild(el('i', null, '✓')); m.appendChild(el('span', null, f[1]));
      m.addEventListener('click', function () { if (m.dataset.keo) { delete m.dataset.keo; return; } doi(f[0]); }); m.addEventListener('pointerdown', function (e) { keoVao(e, m, f[0]); }); m.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doi(f[0]); } }); menu.appendChild(m);
    });
    s.addEventListener('input', function () { var q = bd(s.value.trim()), h = null, c = 0; Array.prototype.forEach.call(menu.children, function (e) { if (e.tagName === 'H4') { if (h) h.style.display = c ? '' : 'none'; h = e; c = 0; } else if (e.dataset.id) { var k = !q || bd(e.textContent).indexOf(q) >= 0; e.style.display = k ? '' : 'none'; if (k) c++; } }); if (h) h.style.display = c ? '' : 'none'; });
  }
  function doCot() { if (grid) setTimeout(function () { if (grid.onResize) grid.onResize(); ve(120); }, 30); }

  /* ghi chú nhỏ: tắt được, mỗi lần tải lại trang thì hiện lại */
  function ghiChu() {
    var q = el('div', 'wb-n'); q.appendChild(el('b', null, 'Giao diện này là của riêng bạn')); q.appendChild(el('span', null, innerWidth > 900 ? 'Kéo để di chuyển, kéo góc để đổi cỡ, bấm × để bỏ bảng. Tự lưu trên máy này.' : 'Thêm hoặc bỏ bảng tuỳ ý. Tự lưu trên máy này.')); q.appendChild(el('i'));
    var a = el('button', null, '☰ Thêm bảng'); a.type = 'button'; a.addEventListener('click', function () { menu.hidden = false; if (innerWidth > 900) S.menu = true; luu(); thanh(); doCot(); var i = menu.querySelector('input'); if (i && innerWidth > 900) i.focus({ preventScroll: true }); }); q.appendChild(a);
    var x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Tắt ghi chú'); x.addEventListener('click', function () { q.remove(); }); q.appendChild(x); return q; }
  function dung() {
    root.textContent = ''; var w = el('div', 'wb'); bar = el('div', 'wb-bar'); menu = el('div', 'wb-menu'); menu.hidden = innerWidth <= 900 || (S.menu === false && cur().o.length > 0);
    var r = el('div', 'wb-r'); host = el('div', 'grid-stack'); E = el('div', 'wb-e'); E.appendChild(el('span', null, 'Chọn hoặc kéo chức năng từ danh sách bên trái, hay bắt đầu bằng mẫu'));
    var mm = el('div'); MAU.forEach(function (q) { var b = el('button', null, q[0]); b.type = 'button'; b.addEventListener('click', function () { tuMau(q); luu(); moi(); }); mm.appendChild(b); }); E.appendChild(mm);
    r.appendChild(E); r.appendChild(host); w.appendChild(ghiChu()); w.appendChild(bar); w.appendChild(menu); w.appendChild(r); root.appendChild(w); dsMenu();
    grid = GridStack.init({ column: 12, cellHeight: CELL, margin: GAP, float: false, handle: '.wb-h', columnOpts: { breakpointForWindow: true, breakpoints: [{ w: 900, c: 1 }], layout: 'list' }, resizable: { handles: 'e,s,se,sw,w' } }, host);
    grid.on('change', function () { ghi(); }); grid.on('resizestop', function () { ve(80); }); grid.on('dragstop', function () { ghi(); });
  }
  /* bấm mã ở bảng này thì Đồ thị / Hồ sơ mã đang mở trong workspace đổi theo, không nhảy tab */
  var giu = false, openP = window.atlOpenProfile, openC = window.atlOpenChart, show0 = window.atlShow, vis0 = window.atlVis;
  function theo(m, goc) { var a = has('ho-so'), c = has('do-thi'); if (!on || giu || (!a && !c)) return goc(m); giu = true; try { if (a) openP(m); if (c) openC(m); } finally { giu = false; } }
  window.atlOpenProfile = function (m) { theo(m, openP); };
  window.atlOpenChart = function (m) { theo(m, openC); };
  window.atlShow = function (id) { if (giu) return; if (id !== 'workspace') roi(); return show0.apply(this, arguments); };
  if (show0.__jump) window.atlShow.__jump = 1;
  if (window.dash && dash.setLink) { var sl = dash.setLink; dash.setLink = function () { if (giu) return; return sl.apply(dash, arguments); }; }
  window.atlVis = function (v) { if (on) { if (v === 'tm') return has('ban-do'); return Object.keys(muon).some(function (k) { var c = muon[k].moc.parentNode; c = c && c.closest ? c.closest('.atl-dv') : null; return c && c.dataset.view === v; }); } return vis0(v); };
  function roi() { if (!on) return; ghi(); on = false; Object.keys(muon).forEach(tra); rong(false); }
  function rong(v) { var a = document.getElementById('dash-root'); if (a) a.classList.toggle('wb-rong', v); }
  function vao() { if (on) return; if (window.atlDocked && window.atlDockClose) window.atlDockClose(); on = true; rong(true); if (!grid) dung(); moi(); if (grid.onResize) grid.onResize(); }
  window.atlWS = { vao: vao, roi: roi, ten: function () { return gon(slug(cur().ten)); }, chon: function (s) { if (on) ghi(); if (tim(s) && on) moi(); } };
  if (window.atlWsMuon) tim(window.atlWsMuon);
  if (window.atlTab === 'workspace') { vao(); if (window.atlLink) window.atlLink(true); }
})();
