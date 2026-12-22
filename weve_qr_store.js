/* =====================================================================
   위브 QR 이용권 앱 결제 (weve_qr_store.js · 2026-12-22 · 가림콜)
     weave_interp.js 의 통역 결제(WI.store)와 같은 방식 — 상품만 다릅니다.
     상품 번호: aliascall_weveqr30 · aliascall_weveqr60 (소모성 · 스토어 등록 필요)
     WQS.init({ sb, fnBase, app })  ·  WQS.buy('weveqr30' | 'weveqr60')  ·  WQS.onDone = function(r){ r.ok · r.added · r.seconds_left · r.canceled · r.error }
     영수증은 서버 weveqr-verify 가 스토어에 직접 물어보고 시간을 넣습니다.
     위브 QR 상품 신호만 가로채고, 나머지(통역 등)는 원래 받던 곳으로 넘깁니다.
   ===================================================================== */
(function () {
  var cfg = null, busy = {};
  var mine = function (ev) { return !!(ev && /_weveqr(30|60)$/.test(String(ev.sku || ''))); };
  var nat = function () { return window.AliasNative || null; };
  var S = window.WQS = { onDone: null };
  S.inApp = function () { var n = nat(); return !!(n && typeof n.storeBuy === 'function'); };
  function done(r) { try { if (typeof S.onDone === 'function') S.onDone(r);  } catch (e) { console.error(e); } }

  async function verify(ev) {
    var token = ev.a; if (!token || busy[token] || !cfg) return;
    busy[token] = true;
    try {
      var s = (await cfg.sb.auth.getSession()).data.session;
      if (!s) { done({ ok: false, error: 'login' }); return; }
      var res = await fetch(cfg.fnBase + '/weveqr-verify', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token },
        body: JSON.stringify({ productId: ev.sku, purchaseToken: token }) });
      var out = {}; try { out = await res.json(); } catch (e) {}
      if (out && out.consume) { try { nat() && nat().storeConsume && nat().storeConsume(token); } catch (e) {} }
      if (!res.ok || !out.ok) { done({ ok: false, canceled: !!out.canceled, pending: !!out.pending, error: (out && out.error) || ('HTTP ' + res.status) }); return; }
      done({ ok: true, sku: ev.sku, added: out.added || 0, already: !!out.already, seconds_left: out.seconds_left });
    } catch (e) { done({ ok: false, error: String(e && e.message || e) }); }
    finally { delete busy[token]; }
  }
  function handle(ev) {
    if (ev.kind === 'storePurchase') return verify(ev);
    if (ev.kind === 'storeCanceled') return done({ ok: false, canceled: true });
    if (ev.kind === 'storePending') return done({ ok: false, pending: true });
    if (ev.kind === 'storeOwned') { try { nat().storeRecover && nat().storeRecover(); } catch (e) {} return done({ ok: false, error: 'owned' }); }
    if (ev.kind === 'storeError') return done({ ok: false, error: ev.a || ev.code || '' });
  }
  /* 다른 화면 코드가 나중에 같은 자리에 함수를 넣어도(예: wafa.js 의 AL.onStoreEvent) 통역 상품만은 먼저 가로챕니다 */
  function guard(obj, key, fallback) {
    var d = Object.getOwnPropertyDescriptor(obj, key);
    if (d && d.get && d.get._wq) return;
    var cur = obj[key];
    var wrap = function (ev) {
      if (mine(ev)) return handle(ev);
      if (typeof cur === 'function') return cur.apply(this, arguments);
      if (fallback) return fallback(ev);
    };
    var g = function () { return wrap; }; g._wq = true;
    try { Object.defineProperty(obj, key, { configurable: true, enumerable: true, get: g, set: function (f) { cur = f; } }); } catch (e) {}
  }
  function hook() {
    if (window.AL) { guard(window.AL, 'onStoreEvent'); if (!window.AL.sb && cfg) window.AL.sb = cfg.sb; }
    guard(window, 'acStoreEvent', function (ev) {
      if (window.AL) { var d = Object.getOwnPropertyDescriptor(window.AL, 'onStoreEvent'); if (d && d.get && d.get._wq) return window.AL.onStoreEvent(ev); }
    });
  }
  S.init = function (o) {
    cfg = o; hook();
    window.addEventListener('load', hook);
    var n = nat();
    setTimeout(function () { try { n && n.storeFlush && n.storeFlush(); } catch (e) {} try { n && n.storeRecover && n.storeRecover(); } catch (e) {} }, 800);
  };
  S.buy = async function (code) {
    if (!cfg) return false;
    var n = nat(); if (!(n && typeof n.storeBuy === 'function')) return false;
    var s = (await cfg.sb.auth.getSession()).data.session;
    if (!s) { done({ ok: false, error: 'login' }); return false; }
    hook(); n.storeBuy(cfg.app + '_' + code); return true;
  };
})();
