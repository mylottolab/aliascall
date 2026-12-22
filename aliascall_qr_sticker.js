/* 🔴 2026-12-23 — forReg(): 모든 등록물 스티커를 위브 QR 양식(QR + 8자리 접근코드)으로. 아래 예전 차량 스티커(make)는 car.html 용으로 남김.
   🔴 2026-11-11 — 차량 등록 QR 스티커(바로카와 같은 양식)
   「통화를 원하시면 QR코드를 스캔하세요」 + 보라 테두리 + 아래 안내 3줄.
   차량(vehicle) 등록의 QR 다운로드 · QR 인쇄에서만 씁니다. 다른 등록은 예전 그대로. */
(function(){
  /* 「통화를 원하시면 QR코드를 스캔하세요」 스티커 — 보라 테두리 · 아래 안내 3줄 */
  var ST_TOP = '통화를 원하시면 QR코드를 스캔하세요';
  var ST_BOT = ['QR인식이 안될 경우 앱스토어에서 가림콜을 다운받아', '설치후 차량번호로 검색하시면 바로 통화가 됩니다.', '(또는  garimcall.com에 접속 후 차번호를 입력하세요)'];
  function qrSticker(link){
    if (typeof QRCode === 'undefined') { alert('QR을 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return ''; }
    var tmp = document.createElement('div'); tmp.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(tmp);
    new QRCode(tmp, { text: link, width: 800, height: 800, correctLevel: QRCode.CorrectLevel.M });
    var qc = tmp.querySelector('canvas'); document.body.removeChild(tmp);
    if (!qc) return '';
    var W = 1200, H = 1200, P = '#6a3d9a', c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), F = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    function rr(x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function fit(t, size, max, w){ g.font = w + ' ' + size + 'px ' + F; while (g.measureText(t).width > max && size > 10) { size -= 1; g.font = w + ' ' + size + 'px ' + F; } }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    rr(20, 20, W - 40, H - 40, 40); g.fillStyle = '#ecebe7'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#d6d4cf'; g.stroke();
    g.fillStyle = P; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(ST_TOP, 66, W - 160, '900'); g.fillText(ST_TOP, W / 2, 100);
    // 보라 테두리: 위 · 양옆은 이어지고, 아래는 양 끝만(글자 자리 비움)
    var L = 120, R = W - 120, T = 160, B = 1072, gapL = 165, gapR = W - 165;
    g.lineWidth = 20; g.strokeStyle = P; g.lineJoin = 'miter'; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(gapL, B); g.lineTo(L, B); g.lineTo(L, T); g.lineTo(R, T); g.lineTo(R, B); g.lineTo(gapR, B); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(215, 195, W - 430, W - 430);
    g.imageSmoothingEnabled = false; g.drawImage(qc, 240, 220, W - 480, W - 480);
    g.fillStyle = P;
    for (var i = 0; i < ST_BOT.length; i++) { fit(ST_BOT[i], 44, W - 350, '800'); g.fillText(ST_BOT[i], W / 2, 1014 + i * 58); }
    return c.toDataURL('image/png');
  }
  function printSticker(url){
    var st = document.getElementById('stCss');
    if (!st) { st = document.createElement('style'); st.id = 'stCss';
      st.textContent = '#stArea{display:none}@media print{@page{size:A4;margin:12mm}body.st-printing>*,body.st-printing #printSheet{display:none!important}html body.st-printing>#stArea#stArea{display:block!important}#stArea .g{display:grid;grid-template-columns:60mm 60mm;gap:14mm;justify-content:center;margin-top:20mm}#stArea img{width:60mm;height:60mm;display:block;outline:0.2mm dashed #bbb;outline-offset:2mm}#stArea p{font:12px sans-serif;text-align:center;color:#666;margin-top:12mm}}';
      document.head.appendChild(st); }
    var area = document.getElementById('stArea');
    if (!area) { area = document.createElement('div'); area.id = 'stArea'; document.body.appendChild(area); }
    area.innerHTML = '<div class="g">' + new Array(5).join('<img src="' + url + '">') + '</div><p>6 × 6cm 스티커 4장입니다. 점선을 따라 잘라 차 앞유리 안쪽에 붙이세요.<br>※ 투명 보호필름(6.5 × 6.5cm, 네이버 스마트스토어 「lottopaper」에서 구매)을 덧붙이면 비에 젖지 않고 유리창에 붙이기 쉽습니다.</p>';
    /* 🔴 2026-11-12 — 휴대폰 브라우저(삼성 인터넷 · 크롬)는 인쇄 미리보기를 만들기 전에 afterprint 가 먼저 와서
       표시를 지우면 빈 PDF 가 나왔습니다. 이제는 인쇄 화면에서 돌아와 화면을 다시 누를 때만 지웁니다(@media print 에서만 쓰여 화면엔 영향 없음). */
    document.body.classList.remove('pl-printing');
    document.body.classList.add('st-printing');
    var done = function(){ document.body.classList.remove('st-printing'); };
    setTimeout(function(){ document.addEventListener('pointerdown', done, { once: true }); }, 4000);
    setTimeout(function(){
      try { window.ACTheme && ACTheme.printLight && ACTheme.printLight(); } catch (e) {}
      if (window.AliasNative && typeof AliasNative.printPage === 'function') AliasNative.printPage('Aliascall QR sticker');
      else window.print();
    }, 300);
  }  function save(url, name){ var a = document.createElement('a'); a.href = url; a.download = name || 'garimcall-qr-sticker.png'; a.click(); }

  /* ===================================================================
     🔴 2026-12-23 — 모든 등록물 스티커를 위브 QR 양식으로 (QR + 8자리 접근코드)
       QRSticker.forReg(sb, { id, category }, 'print' | 'save')
         → 서버 weveqr_ensure 로 그 등록물의 접근코드를 받아(처음이면 발급 · 위브는 꺼 둔 채)
           https://aliascall.com/q.html?c=<코드> QR + 「QR이 안 되면 2741-5830」 + garimcall.com/q 안내로 스티커를 만듭니다.
       인쇄는 크기를 고릅니다: 보통 6 × 9cm(A4 9장) · 작게 4 × 6cm(A4 16장 · 열쇠고리 · 작은 물건)
       예전 make()/print() 는 그대로 둡니다(car.html 등).
     =================================================================== */
  var TOPS = {
    vehicle: [['차 빼 드릴까요?', 'QR을 찍으면 차주에게 연결'], ['Need this car moved?', 'Scan to reach the owner']],
    pet: [['이 아이를 발견하셨나요?', 'QR을 찍으면 보호자에게 연결'], ['Found this pet?', 'Scan to reach the guardian']],
    lost_item: [['주우셨나요?', '찍으면 주인에게 연락'], ['Found this?', 'Scan to reach the owner']],
    vulnerable_person: [['도움이 필요해 보이시나요?', 'QR을 찍어 보호자에게 알려 주세요'], ['Need help?', 'Scan to tell the family']],
    misc_incident: [['제보하실 분은', 'QR을 찍어 주세요'], ['Have something to report?', 'Scan this QR']],
    door: [['문 앞에 오신 분은', 'QR을 찍어 주세요'], ['At the door?', 'Scan this QR']],
    shop: [['문의 · 예약은', 'QR을 찍어 주세요'], ['Questions or booking?', 'Scan this QR']],
    desk: [['담당자를 찾으시면', 'QR을 찍어 주세요'], ['Looking for someone?', 'Scan this QR']],
    event: [['행사 안내는', 'QR을 찍어 주세요'], ['Event info?', 'Scan this QR']],
    parking: [['주차 문제로 연락하실 분은', 'QR을 찍어 주세요'], ['Parking problem?', 'Scan to reach the owner']],
    missing: [['이 분을 보셨나요?', 'QR을 찍어 보호자에게 알려 주세요'], ['Have you seen this person?', 'Scan to tell the family']],
    away: [['지금 자리에 없어요', 'QR을 찍어 연락 주세요'], ['Not here right now', 'Scan to leave word']],
    left: [['잠시 두고 간 물건이에요', '문제가 있으면 QR을 찍어 주세요'], ['Left here for a moment', 'Problem? Scan this QR']],
    _: [['연락하실 분은', 'QR을 찍어 주세요'], ['To get in touch', 'scan this QR']]
  };
  var CAT_PRE = { vehicle: 'car', pet: 'pet', lost_item: 'lost', vulnerable_person: 'missing' };
  function isEn(){ try { return localStorage.getItem('aliascall_lang') === 'en'; } catch (e) { return false; } }
  function fmtCode(c){ return String(c || '').replace(/^(\d{4})(\d{4})$/, '$1-$2'); }
  function codeSticker(o){
    if (typeof QRCode === 'undefined') { alert('QR을 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return ''; }
    var en = isEn(), k = o.category;
    if (o.preset && TOPS[o.preset] && !(CAT_PRE[k] && o.preset === CAT_PRE[k])) k = o.preset;
    var top = (TOPS[k] || TOPS[o.preset] || TOPS._)[en ? 1 : 0];
    var tmp = document.createElement('div'); tmp.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(tmp);
    new QRCode(tmp, { text: 'https://aliascall.com/q.html?c=' + o.code, width: 720, height: 720, correctLevel: QRCode.CorrectLevel.M });
    var qc = tmp.querySelector('canvas'); document.body.removeChild(tmp); if (!qc) return '';
    var W = 1000, H = 1500, P = '#6a3d9a', cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), F = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    function rr(x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function fit(t, size, max, w){ g.font = w + ' ' + size + 'px ' + F; while (g.measureText(t).width > max && size > 12) { size -= 1; g.font = w + ' ' + size + 'px ' + F; } }
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    rr(14, 14, W - 28, H - 28, 46); g.lineWidth = 10; g.strokeStyle = P; g.stroke();
    rr(14, 14, W - 28, 250, 46); g.fillStyle = '#efe8f8'; g.fill(); g.fillRect(14, 200, W - 28, 64);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1846';
    fit(top[0], 78, W - 120, '900'); g.fillText(top[0], W / 2, 100);
    fit(top[1], 60, W - 120, '800'); g.fillText(top[1], W / 2, 192);
    if (o.place) { g.fillStyle = P; fit('📍 ' + o.place, 40, W - 140, '800'); g.fillText('📍 ' + o.place, W / 2, 306); }
    g.imageSmoothingEnabled = false; g.drawImage(qc, 180, 350, 640, 640);
    var t1 = en ? 'If the QR won\'t scan' : 'QR이 안 되면';
    g.fillStyle = '#5f5a6b'; fit(t1, 40, W - 120, '700'); g.fillText(t1, W / 2, 1050);
    rr(170, 1085, 660, 130, 26); g.lineWidth = 6; g.strokeStyle = '#2a1846'; g.stroke();
    g.fillStyle = '#2a1846'; g.font = '900 96px ' + F; g.fillText(fmtCode(o.code), W / 2, 1152);
    var t2 = en ? 'Enter it at garimcall.com/q' : 'garimcall.com/q 에서 코드 입력';
    fit(t2, 46, W - 120, '800'); g.fillText(t2, W / 2, 1270);
    var t3 = en ? 'Connects without showing anyone\'s phone number' : '각자의 전화번호 노출없이 연결됩니다';
    g.fillStyle = '#5f5a6b'; fit(t3, 38, W - 120, '700'); g.fillText(t3, W / 2, 1360);
    g.fillStyle = P; fit(en ? 'Garimcall' : '가림콜', 34, W, '900'); g.fillText(en ? 'Garimcall' : '가림콜', W / 2, 1430);
    return cv.toDataURL('image/png');
  }
  function printCode(url, size){
    var small = size === 'small', w = small ? 40 : 60, cols = small ? 4 : 3, n = small ? 16 : 9, en = isEn();
    var st = document.getElementById('stCss2');
    if (!st) { st = document.createElement('style'); st.id = 'stCss2'; document.head.appendChild(st); }
    st.textContent = '#stArea2{display:none}@media print{@page{size:A4;margin:6mm}body.st2-printing>*,body.st2-printing #printSheet{display:none!important}html body.st2-printing>#stArea2#stArea2{display:block!important}' +
      '#stArea2 .g{display:grid;grid-template-columns:repeat(' + cols + ',' + w + 'mm);gap:4mm;justify-content:center;margin-top:0}' +
      '#stArea2 img{width:' + w + 'mm;height:' + (w * 1.5) + 'mm;display:block;outline:0.2mm dashed #bbb;outline-offset:1.5mm}#stArea2 p{font:9px sans-serif;text-align:center;color:#666;margin-top:2mm}}';
    var area = document.getElementById('stArea2');
    if (!area) { area = document.createElement('div'); area.id = 'stArea2'; document.body.appendChild(area); }
    area.innerHTML = '<div class="g">' + new Array(n + 1).join('<img src="' + url + '">') + '</div><p>' +
      (en ? (small ? 'Sixteen 4 × 6 cm stickers.' : 'Nine 6 × 9 cm stickers.') + ' Cut along the dotted lines. Outdoors, cover with clear film.'
          : (small ? '4 × 6cm 스티커 16장입니다.' : '6 × 9cm 스티커 9장입니다.') + ' 점선을 따라 잘라 붙이세요. 밖에 붙일 때는 투명 보호필름을 덧붙이면 비에 젖지 않아요.') + '</p>';
    document.body.classList.remove('pl-printing'); document.body.classList.remove('st-printing');
    document.body.classList.add('st2-printing');
    setTimeout(function(){ document.addEventListener('pointerdown', function(){ document.body.classList.remove('st2-printing'); }, { once: true }); }, 4000);
    setTimeout(function(){
      try { window.ACTheme && ACTheme.printLight && ACTheme.printLight(); } catch (e) {}
      if (window.AliasNative && typeof AliasNative.printPage === 'function') AliasNative.printPage('Garimcall QR sticker');
      else window.print();
    }, 300);
  }
  function chooseSize(cb){
    var en = isEn(), ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(20,14,30,.55);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
    var bx = '<div style="background:#fff;color:#1d1b22;width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));font-family:system-ui,-apple-system,\'Noto Sans KR\',sans-serif">' +
      '<div style="font-size:18px;font-weight:900;margin-bottom:12px">' + (en ? '🖨 Sticker size' : '🖨 스티커 크기') + '</div>' +
      '<button type="button" data-s="normal" style="display:block;width:100%;margin:0 0 10px;padding:14px;border-radius:14px;border:2px solid #6a3d9a;background:#f6f1fc;color:#4e2a7a;font:inherit;font-size:16px;font-weight:800;text-align:left">' + (en ? 'Normal · 6 × 9 cm · 9 per A4 (doors, cars, shops)' : '보통 · 6 × 9cm · A4 9장 (현관 · 차 · 가게)') + '</button>' +
      '<button type="button" data-s="small" style="display:block;width:100%;margin:0 0 10px;padding:14px;border-radius:14px;border:2px solid #e3dcef;background:#fff;color:#1d1b22;font:inherit;font-size:16px;font-weight:800;text-align:left">' + (en ? 'Small · 4 × 6 cm · 16 per A4 (key rings, small items)' : '작게 · 4 × 6cm · A4 16장 (열쇠고리 · 작은 물건)') + '</button>' +
      '<button type="button" data-s="" style="display:block;width:100%;padding:12px;border:0;background:none;color:#5f5a6b;font:inherit;font-size:15px">' + (en ? 'Cancel' : '닫기') + '</button></div>';
    ov.innerHTML = bx; document.body.appendChild(ov);
    ov.addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (!b && e.target !== ov) return; document.body.removeChild(ov); if (b && b.dataset.s) cb(b.dataset.s); });
  }
  async function forReg(sb, reg, mode){
    var en = isEn();
    try {
      var r = await sb.rpc('weveqr_ensure', { p_reg: reg.id });
      var d = r && r.data;
      if (!d || !d.ok) throw new Error((r && r.error && r.error.message) || (d && d.error) || 'none');
      var url = codeSticker({ code: d.code, category: d.category || reg.category, preset: d.preset, place: d.place });
      if (!url) return false;
      var inApp = !!(window.AliasNative && typeof AliasNative.printPage === 'function');
      if (mode === 'print' || inApp) chooseSize(function(sz){ printCode(url, sz); });
      else save(url, 'garimcall-qr-' + d.code + '.png');
      return true;
    } catch (e) {
      console.error('[sticker] 접근코드', e);
      alert(en ? 'Could not make the sticker. Please try again shortly.' : '스티커를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.');
      return false;
    }
  }
  window.QRSticker = { make: qrSticker, print: printSticker, save: save, makeCode: codeSticker, printCode: printCode, forReg: forReg };
})();
