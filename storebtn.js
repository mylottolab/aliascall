/* 🍎▶ 앱 받기 단추 (2026-12-02 앱스토어 출시) — 휴대폰 브라우저 · 컴퓨터에서만 보이고, 앱 안에서는 숨김.
   쓰는 법: <script src="storebtn.js" data-ios="앱스토어 ID" data-play="패키지" data-after="CSS 선택자"></script> */
(function () {
  var me = document.currentScript; if (!me) return;
  var IOS = 'https://apps.apple.com/app/id' + me.getAttribute('data-ios');
  var PLAY = 'https://play.google.com/store/apps/details?id=' + me.getAttribute('data-play');
  var AFTER = me.getAttribute('data-after'), EXTRA = me.getAttribute('data-style') || '';
  function inApp() { try { return !!(window.AliasNative || (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform())); } catch (e) { return false; } }
  function go() {
    try {
      if (inApp() || document.getElementById('appStoreBtns')) return;
      var at = null, all = document.querySelectorAll(AFTER);   // 여러 자리 중 지금 보이는 첫 자리
      for (var i = 0; i < all.length; i++) if (all[i].offsetParent !== null) { at = all[i]; break; }
      if (!at) return;
      var en = (document.documentElement.lang || '').indexOf('en') === 0;
      var box = document.createElement('div'); box.id = 'appStoreBtns';
      box.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0;max-width:460px;' + EXTRA;
      function btn(href, icon, top, name) {
        return '<a href="' + href + '" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#111;border:1px solid rgba(255,255,255,.22);color:#fff;text-decoration:none;font-weight:800;min-width:0">' +
          '<span style="font-size:22px;line-height:1" aria-hidden="true">' + icon + '</span><span style="min-width:0;text-align:left"><small style="display:block;font-size:11px;opacity:.8;font-weight:600">' + top + '</small>' +
          '<span style="font-size:15px;white-space:nowrap">' + name + '</span></span></a>';
      }
      box.innerHTML = btn(IOS, '📱', en ? 'Download on the' : '아이폰 · 아이패드', 'App Store') + btn(PLAY, '▶', en ? 'Get it on' : '안드로이드', 'Google Play');
      at.parentNode.insertBefore(box, at.nextSibling);
    } catch (e) {}
  }
  function later() { setTimeout(go, 700); }   // 화면 그리기가 끝난 뒤
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
})();
