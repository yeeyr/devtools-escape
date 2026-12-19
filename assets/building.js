/* 여백빌딩 운영 프로그램
 * 방을 열고, 닫고, 불을 켜는 일. 방 하나하나의 내용은 rooms.js에 잠겨 있음.
 */
(function () {
  'use strict';

  var 자물쇠 = window.여백자물쇠;
  var 방목록 = window.여백방들 || [];
  var 봉인 = window.여백봉인 || {};
  var 진행키 = '여백빌딩/진행';
  var 동행키 = '여백빌딩/관리인';
  var 기본제목 = '여백빌딩';

  var $ = function (id) { return document.getElementById(id); };
  var 방칸 = $('방');
  var 문패널 = $('문패널');
  var 문안내 = $('문안내');
  var 문입력 = $('문입력');
  var 문반응 = $('문반응');
  var 힌트창 = $('힌트창');

  // ── 진행 상황 ──────────────────────────────
  function 진행읽기() {
    try {
      var p = JSON.parse(localStorage.getItem(진행키) || 'null');
      if (p && typeof p === 'object' && p.열쇠) return p;
    } catch (e) { /* 망가진 기록은 새로 */ }
    return { 열쇠: { 0: '' }, 현재: 0, 힌트: {}, 시작: Date.now(), 끝: null };
  }
  function 진행저장() {
    try { localStorage.setItem(진행키, JSON.stringify(진행)); } catch (e) { /* 사생활 보호 모드 등 */ }
  }
  var 진행 = 진행읽기();

  // ── 방 열기 ────────────────────────────────
  var 열린방 = {};
  function 방꺼내기(번호) {
    if (열린방[번호]) return 열린방[번호];
    var 봉투 = 방목록[번호];
    if (!봉투 || !(번호 in 진행.열쇠)) return null;
    var 글 = 자물쇠.open('room-' + 번호, 진행.열쇠[번호], 봉투);
    if (!글) return null;
    var 방 = JSON.parse(글);
    열린방[번호] = 방;
    return 방;
  }

  // ── 지금 방에서 쓰는 것들 정리 ─────────────────
  var 현재 = null; // { 번호, 방, 정리: [], 스타일, 전역: [] }

  function 방나가기() {
    if (!현재) return;
    현재.정리.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    현재.전역.forEach(function (이름) { try { delete window[이름]; } catch (e) { window[이름] = undefined; } });
    if (현재.스타일) 현재.스타일.remove();
    document.title = 기본제목;
    파비콘(null);
    현재 = null;
  }

  function 파비콘(svg) {
    var link = $('파비콘');
    link.href = svg ? 'data:image/svg+xml,' + encodeURIComponent(svg) : 'favicon.svg';
  }

  function 방이름(방) { return 방.층 + ' · ' + 방.이름; }

  function 방들어가기(번호, 처음) {
    var 방 = 방꺼내기(번호);
    if (!방) { 번호 = 0; 방 = 방꺼내기(0); }
    방나가기();
    진행.현재 = 번호;
    진행저장();

    현재 = { 번호: 번호, 방: 방, 정리: [], 전역: [], 스타일: null };
    document.body.dataset.room = 방.아이디;
    $('층표시').textContent = 방.층;
    document.title = 방.제목 || (방.이름 + ' · ' + 기본제목);
    파비콘(방.파비콘 || null);

    if (방.css) {
      var st = document.createElement('style');
      st.dataset.room = 방.아이디;
      st.textContent = 방.css + '\n/*# sourceURL=여백빌딩/' + 방.아이디 + '.css */';
      document.head.appendChild(st);
      현재.스타일 = st;
    }

    방칸.innerHTML = 방.html;
    방칸.classList.remove('enter');
    void 방칸.offsetWidth;
    방칸.classList.add('enter');

    문입력.value = '';
    문반응.textContent = '';
    문반응.className = 'door-reply';
    // 문 종류: '답'은 입력칸이 있는 문, '힌트만'은 입력칸 없이 힌트 버튼만
    var 종류 = (방.문 && 방.문.종류) || '없음';
    문패널.hidden = 종류 === '없음';
    문안내.textContent = (방.문 && 방.문.안내) || '';
    문입력.hidden = 종류 !== '답';
    문패널.querySelector('.btn-main').hidden = 종류 !== '답';
    문입력.placeholder = (방.문 && 방.문.자리) || '여기에 입력';
    문패널.classList.toggle('no-input', 종류 !== '답');

    console.log('%c── ' + 방이름(방) + ' ──', 'color:#e8c36a;background:#1b1a22;padding:2px 8px;border-radius:3px;font-weight:bold');
    if (localStorage.getItem(동행키) === '함께' && 번호 !== 8) {
      console.log('%c백: %c' + (방.동행말 || '나 여기 있어.'), 'color:#e8c36a;font-weight:bold', 'color:inherit');
    }

    안내판그리기();
    if (방.script) 방대본실행(방);
  }

  function 방대본실행(방) {
    var 손 = 방도구(방);
    window.__여백_방 = 손;
    var s = document.createElement('script');
    s.textContent = '(function (방) {\n"use strict";\n' + 방.script +
      '\n})(window.__여백_방);\n//# sourceURL=여백빌딩/' + 방.아이디 + '.js';
    document.body.appendChild(s);
    s.remove();
    delete window.__여백_방;
  }

  // 방 대본이 쓰는 도구
  function 방도구(방) {
    var 나 = 현재;
    return {
      루트: 방칸,
      찾기: function (sel) { return 방칸.querySelector(sel); },
      모두: function (sel) { return Array.prototype.slice.call(방칸.querySelectorAll(sel)); },
      주기: function (fn, ms) { var id = setInterval(fn, ms); 나.정리.push(function () { clearInterval(id); }); return id; },
      나중: function (fn, ms) { var id = setTimeout(fn, ms); 나.정리.push(function () { clearTimeout(id); }); return id; },
      떠날때: function (fn) { 나.정리.push(fn); },
      전역: function (이름, 값) { window[이름] = 값; 나.전역.push(이름); },
      제목: function (t) { if (현재 === 나) document.title = t; },
      말: 말하기,
      다음: function (답, 조용히) { return 시도(답, 조용히); },
      봉인열기: function (이름, 답) {
        if (!봉인[이름]) return null;
        var 글 = 자물쇠.open(이름, 답, 봉인[이름]);
        return 글 ? JSON.parse(글) : null;
      },
      진행: function () { return JSON.parse(JSON.stringify(진행)); },
      끝내기: function (종류) {
        if (!진행.끝) 진행.끝 = Date.now();
        진행.엔딩 = 진행.엔딩 || {};
        진행.엔딩[종류] = true;
        진행저장();
        return 통계();
      },
      동행: function () {
        try { localStorage.setItem(동행키, '함께'); } catch (e) { /* */ }
        $('관리인동행').hidden = false;
      },
      문닫기: function () { 문패널.hidden = true; },
      살아있나: function () { return 현재 === 나; }
    };
  }

  function 통계() {
    var 끝 = 진행.끝 || Date.now();
    var 초 = Math.max(0, Math.round((끝 - (진행.시작 || 끝)) / 1000));
    var 힌트수 = 0;
    Object.keys(진행.힌트 || {}).forEach(function (k) { 힌트수 += 진행.힌트[k] || 0; });
    var 시 = Math.floor(초 / 3600), 분 = Math.floor((초 % 3600) / 60);
    return {
      걸린시간: (시 ? 시 + '시간 ' : '') + 분 + '분',
      힌트수: 힌트수
    };
  }

  // ── 문 ─────────────────────────────────────
  function 시도(답, 조용히) {
    if (!현재) return false;
    var 다음번호 = 현재.번호 + 1;
    var 봉투 = 방목록[다음번호];
    if (!봉투) return false;
    var 글 = 자물쇠.open('room-' + 다음번호, 답, 봉투);
    if (글) {
      진행.열쇠[다음번호] = String(답);
      진행저장();
      열린방[다음번호] = JSON.parse(글);
      문반응.textContent = '철컥. 열렸다.';
      문반응.className = 'door-reply ok';
      방칸.classList.add('leave');
      setTimeout(function () {
        방칸.classList.remove('leave');
        방들어가기(다음번호);
      }, 700);
      return true;
    }
    if (!조용히) {
      var 근접 = 현재.방.근접 || {};
      var 지문 = 자물쇠.fingerprint('room-' + 현재.번호, 답);
      문반응.textContent = 근접[지문] || 틀림말();
      문반응.className = 'door-reply no';
      문패널.classList.remove('shake');
      void 문패널.offsetWidth;
      문패널.classList.add('shake');
    }
    return false;
  }

  var 틀린말들 = ['덜컥. 안 열린다.', '손잡이가 꿈쩍도 안 한다.', '아니래.', '문이 조용하다.', '틀렸다. 문이 그렇게 말하는 것 같다.'];
  var 틀린수 = 0;
  function 틀림말() { return 틀린말들[(틀린수++) % 틀린말들.length]; }

  $('문폼').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = 문입력.value;
    if (!자물쇠.normalize(v)) { 문반응.textContent = '아무것도 안 넣었어.'; return; }
    시도(v);
  });

  // ── 자막 ───────────────────────────────────
  var 자막타이머 = null;
  function 말하기(글, 오래) {
    var el = $('자막');
    if (!el) {
      el = document.createElement('div');
      el.id = '자막';
      el.className = 'caption';
      document.body.appendChild(el);
    }
    el.textContent = 글;
    el.classList.add('on');
    clearTimeout(자막타이머);
    자막타이머 = setTimeout(function () { el.classList.remove('on'); }, 오래 ? 6500 : 3800);
  }

  // ── 층별 안내판 ─────────────────────────────
  function 안내판그리기() {
    var ol = $('안내판');
    ol.innerHTML = '';
    for (var i = 0; i < 방목록.length; i++) {
      var li = document.createElement('li');
      var 방 = (i in 진행.열쇠) ? 방꺼내기(i) : null;
      if (방) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = 방.층 + ' ' + 방.이름;
        if (현재 && 현재.번호 === i) { b.className = 'here'; b.setAttribute('aria-current', 'page'); }
        (function (n) { b.addEventListener('click', function () { if (!현재 || 현재.번호 !== n) 방들어가기(n); }); })(i);
        li.appendChild(b);
      } else {
        li.className = 'locked';
        li.textContent = '???';
        li.setAttribute('aria-label', '아직 못 간 곳');
      }
      ol.appendChild(li);
    }
  }

  // ── 힌트 ───────────────────────────────────
  function 힌트그리기() {
    var 방 = 현재 && 현재.방;
    if (!방) return;
    var 본수 = (진행.힌트 && 진행.힌트[방.아이디]) || 0;
    $('힌트제목').textContent = 방이름(방) + ' 힌트';
    var ol = $('힌트목록');
    ol.innerHTML = '';
    (방.힌트 || []).forEach(function (h, i) {
      var li = document.createElement('li');
      if (i < 본수) {
        li.textContent = h;
        if (i === 2) li.className = 'answer';
      } else {
        li.className = 'veiled';
        li.textContent = i === 2 ? '(답)' : '(아직 안 봄)';
      }
      ol.appendChild(li);
    });
    var 다음 = $('다음힌트');
    다음.hidden = 본수 >= (방.힌트 || []).length;
    다음.textContent = 본수 === 2 ? '답 보기' : '다음 힌트 보기';
    $('조각힌트').hidden = !방.조각힌트;
  }

  $('힌트버튼').addEventListener('click', function () {
    힌트그리기();
    if (힌트창.showModal) 힌트창.showModal(); else 힌트창.setAttribute('open', '');
  });
  $('다음힌트').addEventListener('click', function () {
    var 방 = 현재.방;
    진행.힌트 = 진행.힌트 || {};
    var n = 진행.힌트[방.아이디] || 0;
    if (n === 2 && !confirm('정말 답을 볼래?')) return;
    진행.힌트[방.아이디] = Math.min(n + 1, (방.힌트 || []).length);
    진행저장();
    힌트그리기();
  });
  $('조각힌트').addEventListener('click', function () {
    var li = document.createElement('li');
    li.className = 'piece';
    li.textContent = 현재.방.조각힌트;
    $('힌트목록').appendChild(li);
    $('조각힌트').hidden = true;
  });
  $('힌트닫기').addEventListener('click', function () {
    if (힌트창.close) 힌트창.close(); else 힌트창.removeAttribute('open');
  });

  // ── 처음부터 ───────────────────────────────
  $('처음부터').addEventListener('click', function () {
    if (!confirm('처음부터 다시 할래? 연 방, 힌트 기록이 다 지워져.')) return;
    방나가기();
    var 지울것 = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('여백빌딩/') === 0 && k !== 동행키) 지울것.push(k);
    }
    지울것.forEach(function (k) { localStorage.removeItem(k); });
    try {
      for (i = sessionStorage.length - 1; i >= 0; i--) {
        k = sessionStorage.key(i);
        if (k && k.indexOf('여백빌딩/') === 0) sessionStorage.removeItem(k);
      }
    } catch (e) { /* */ }
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('yb_') === 0) document.cookie = name + '=; max-age=0; path=/';
    });
    history.replaceState(null, '', location.pathname + location.search);
    진행 = 진행읽기();
    열린방 = {};
    방들어가기(0);
  });

  // ── 서비스 종료 시계 ────────────────────────
  function 시계() {
    var now = new Date();
    var 끝 = new Date(now);
    끝.setHours(5, 0, 0, 0);
    if (끝 <= now) 끝.setDate(끝.getDate() + 1);
    var s = Math.floor((끝 - now) / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    $('남은시간').textContent = [h, m, sec].map(function (n) { return n < 10 ? '0' + n : n; }).join(':');
  }
  시계();
  setInterval(시계, 1000);

  // ── 휴대폰 ─────────────────────────────────
  var 작은화면 = window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1000;
  if (작은화면 && !sessionStorage.getItem('여백빌딩/휴대폰확인')) {
    $('휴대폰안내').hidden = false;
  }
  $('휴대폰안내닫기').addEventListener('click', function () {
    $('휴대폰안내').hidden = true;
    try { sessionStorage.setItem('여백빌딩/휴대폰확인', '1'); } catch (e) { /* */ }
  });

  // ── 시작 ───────────────────────────────────
  if (localStorage.getItem(동행키) === '함께') {
    $('관리인동행').hidden = false;
    console.log('%c백: %c왔네. 나 아직 여기 있어. 네 브라우저 한구석, 따뜻하고 좋아.',
      'color:#e8c36a;font-weight:bold;font-size:13px', 'font-size:13px');
  } else {
    console.log('%c여백빌딩 관리 통로%c\n여긴 손님이 올 데가 아닌데.\n…뭐, 왔으면 할 수 없지. 둘러봐.',
      'color:#e8c36a;font-size:15px;font-weight:bold', 'color:#aaa');
  }

  if (!방목록.length) {
    방칸.innerHTML = '<p class="broken">방 목록(assets/rooms.js)을 못 읽었어.</p>';
    return;
  }
  방들어가기(진행.현재 in 진행.열쇠 ? 진행.현재 : 0, true);
})();
