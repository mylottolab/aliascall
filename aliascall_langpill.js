/* 🌐 2026-11-22 첫 화면 한영 단추 — ⚙(설정) 바로 왼쪽에 작은 [EN] / [한] 하나만
   · 10월 애플 심사("머리글이 복잡함") 때 한영 단추를 ⚙ 안으로 넣었는데, 첫 화면에서는 바로 바꿀 수 있게 하나만 다시 꺼냅니다.
   · 실제 바꾸기는 숨겨 둔 원래 [KR][EN] 단추를 대신 눌러 줍니다(번역 코드가 그 단추에 붙어 있음). */
(function(){
  'use strict';
  var tries = 0;
  function en(){ try { return (localStorage.getItem('aliascall_lang') || 'ko') === 'en'; } catch (e) { return false; } }
  function add(){
    var g = document.querySelector('#viewHome ~ .ac-gear, .hero .ac-gear, .ac-gear');
    if (!g) { if (++tries < 30) setTimeout(add, 200); return; }
    if (document.getElementById('acLangPill')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'acLangPill'; b.className = g.className.replace('ac-gear', '').trim();
    var top = g.style.top || '16px', right = parseInt(g.style.right || '16', 10);
    b.style.cssText = (g.style.position ? 'position:' + g.style.position + ';top:' + top + ';right:' + (right + 42) + 'px;z-index:5;' : 'margin-right:6px;') +
      'min-width:38px;height:34px;padding:0 10px;border-radius:17px;font-size:13px;font-weight:800;cursor:pointer;background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.25)';
    function paint(){ var E = en(); b.textContent = E ? '한' : 'EN'; b.title = b.ariaLabel = E ? '한국어로' : 'English'; }
    b.onclick = function(e){
      e.preventDefault(); e.stopPropagation();
      var want = en() ? 'ko' : 'en', t = document.querySelector('.lang-toggle [data-lang="' + want + '"]');
      if (t) t.click(); try { localStorage.setItem('aliascall_lang', want); } catch (x) {}
      var h = document.getElementById('acHelpLink'); if (h) { h.href = 'aliascall_help.html?lang=' + want; h.textContent = want === 'en' ? '❓ Guide' : '❓ 사용법'; }
      paint();
      if (document.getElementById('acDial')) setTimeout(function(){ location.reload(); }, 150);   // 다이얼 글도 새 언어로
    };
    paint(); g.parentNode.insertBefore(b, g);
    extra(g, b, top, right);
  }
  /* 🔴 2026-12-08 첫 화면 위쪽에 늘 — [🌙/☀️ 주간 · 야간] (EN 왼쪽) · [로그인/로그아웃] (대화방 왼쪽)
     처음 온 분이 ⚙ 안을 찾지 않아도 바로 바꾸게. 같은 모양 · 같은 크기로 두 개만 더합니다. */
  function extra(g, langBtn, top, right){
    if (!g.style.position) return;   // 첫 화면 머리글(떠 있는 ⚙)에서만
    var pill = 'min-width:38px;height:34px;padding:0 10px;border-radius:17px;font-size:13px;font-weight:800;cursor:pointer;background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.25);';
    var th = document.createElement('button'); th.type = 'button'; th.id = 'acThemePill'; th.className = 'ac-th-mode';
    th.style.cssText = 'position:absolute;top:54px;right:' + (right + 42 + 46) + 'px;z-index:5;' + pill.replace('height:34px', 'height:29px').replace('min-width:38px', 'min-width:34px') + 'font-size:14px;padding:0 7px';
    th.textContent = '🌙';
    th.onclick = function(e){ e.preventDefault(); e.stopPropagation(); if (window.ACTheme) ACTheme.toggle(); paintTh(); };
    function paintTh(){
      var d = false; try { d = getComputedStyle(document.documentElement).colorScheme === 'dark' || document.documentElement.getAttribute('data-ac-mode') === 'dark'; } catch (x) {}
      if (window.ACTheme) { var c = ACTheme.get(); d = c.mode === 'dark' || (c.mode === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
      th.textContent = d ? '☀️' : '🌙'; th.title = th.ariaLabel = d ? (en() ? 'Day mode' : '주간으로') : (en() ? 'Night mode' : '야간으로');
    }
    paintTh();
    /* 머리글 가운데 큰 이름(가림콜 · Aliascall)과 겹치지 않게 둘째 줄 [🌙][로그인][💬 대화방] 으로 */
    var chats = document.getElementById('chatsBtn');
    if (!chats) { th.style.top = top; langBtn.parentNode.insertBefore(th, langBtn); return; }
    chats.parentNode.insertBefore(th, chats);
    function place(){ var r = 16 + chats.offsetWidth + 6; if (!ac.hidden) { ac.style.right = r + 'px'; r += ac.offsetWidth + 6; } th.style.right = r + 'px'; }
    if (typeof sb === 'undefined') { var ac = { hidden: true }; place(); return; }
    var ac = document.createElement('button'); ac.type = 'button'; ac.id = 'acAcctPill'; ac.hidden = true; place();
    ac.style.cssText = 'position:absolute;top:54px;right:' + (16 + chats.offsetWidth + 6) + 'px;z-index:5;' + pill.replace('height:34px', 'height:29px').replace('font-size:13px', 'font-size:11.5px');
    chats.parentNode.insertBefore(ac, chats);
    var session = null;
    function paintAc(){ ac.textContent = session ? (en() ? 'Log out' : '로그아웃') : (en() ? 'Log in' : '로그인'); }
    ac.onclick = async function(e){
      e.preventDefault(); e.stopPropagation();
      if (!session) { location.href = 'aliascall_my_account.html'; return; }
      if (!confirm(en() ? 'Are you sure you want to log out?' : '로그아웃 하시겠어요?')) return;
      try { await sb.auth.signOut(); } catch (x) {}
      location.reload();
    };
    langBtn.addEventListener('click', function(){ setTimeout(function(){ paintAc(); paintTh(); place(); }, 60); });
    sb.auth.getSession().then(function(r){ session = r && r.data && r.data.session; paintAc(); ac.hidden = false; place(); }).catch(function(){ paintAc(); ac.hidden = false; place(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
