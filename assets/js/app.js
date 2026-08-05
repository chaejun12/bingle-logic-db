/* 빙글 회복 활동 DB — 익스플로러
   저장소 루트의 JSON 파일이 단일 원본. 빌드 단계도, 의존성도 없다. */
(function () {
  'use strict';

  var FILES = ['config', 'groups', 'activities', 'ema', 'references'];

  Promise.all(FILES.map(function (n) {
    return fetch(n + '.json').then(function (r) {
      if (!r.ok) throw new Error(n + '.json — HTTP ' + r.status);
      return r.json();
    });
  })).then(function (loaded) {
    var D = {};
    FILES.forEach(function (n, i) { D[n] = loaded[i]; });
    boot(D);
  }).catch(function (err) {
    var local = location.protocol === 'file:';
    document.getElementById('main').innerHTML =
      '<div class="wrap" style="padding:60px 20px">' +
      '<div class="notice notice--critical"><span class="notice__icon">⚠</span><div class="notice__body">' +
      '<strong>데이터를 불러오지 못했습니다.</strong> ' + String(err.message || err) +
      (local
        ? '<br><br>브라우저가 <code>file://</code>에서의 파일 읽기를 막고 있습니다. 저장소 폴더에서 <code>python -m http.server 8000</code> 을 실행한 뒤 <code>http://localhost:8000</code> 으로 여세요.'
        : '<br><br>저장소 루트에 config.json · groups.json · activities.json · ema.json · references.json 이 모두 있는지 확인하세요.') +
      '</div></div></div>';
  });

  function boot(D) {

  var CFG = D.config, GROUPS = D.groups, ACTS = D.activities.activities, EMA = D.ema, REFS = D.references;

  // ── 도메인 메타 (categorical slots 1–7, 고정 순서) ────────────────
  var DOMAIN = {
    MT: { ko: '자기점검', en: 'Monitoring', desc: '상태를 관찰하고 예방적으로 살피는 활동' },
    EN: { ko: '에너지·수면', en: 'Energy', desc: '신체 피로·수면·업무 분리로 에너지를 되찾는 활동' },
    CN: { ko: '연결·의미', en: 'Connection', desc: '사람과의 연결감과 일의 의미를 다시 잇는 활동' },
    MS: { ko: '성취·통제', en: 'Mastery', desc: '작은 성취와 통제감으로 효능감을 회복하는 활동' },
    CG: { ko: '인지 부하', en: 'Cognitive', desc: '머릿속 부하를 덜고 주의를 보호하는 활동' },
    EM: { ko: '정서 조절', en: 'Emotion', desc: '감정을 명명하고 긴장을 낮추는 활동' },
    SF: { ko: '안전', en: 'Safety', desc: '위기 신호 시 일반 활동 대신 노출되는 안내(정책)' },
    EX: { ko: '운동', en: 'Exercise', desc: 'P1(에너지)·P3(효능감) 회복 및 OFF 스케줄링에 쓰는 보조 활동' }
  };
  var DOMAIN_ORDER = ['MT', 'EN', 'CN', 'MS', 'CG', 'EM', 'SF', 'EX'];

  var SHIFTS = {
    ANY: '무관 / 아무 때나',
    OFF: 'OFF (쉬는 날)',
    BEFORE_SHIFT: '근무 시작 전',
    AFTER_SHIFT: '근무 종료 후',
    AFTER_N: '야간 근무 직후',
    CONSECUTIVE: '연속 근무 중',
    OFF_FIRST: '연속 근무 후 첫 OFF',
    AFTER_EVENT: '힘든 사건 직후'
  };

  // sequential blue ramp — 히트맵의 연속 크기 인코딩
  var SEQ = ['#cde2fb', '#86b6ef', '#3987e5', '#1c5cab', '#0d366b'];
  var SEQ_INK = ['#0b0b0b', '#0b0b0b', '#0b0b0b', '#ffffff', '#ffffff'];
  // S0→S3 ordinal ramp — site.css의 .cell--s0…s3 과 동일한 값 (검증됨)
  var S_RAMP = ['#86b6ef', '#5598e7', '#2a78d6', '#184f95'];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var el = function (tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  // ── 테마 ─────────────────────────────────────────────────────────
  (function theme() {
    var btn = $('#themeBtn');
    var saved = null;
    try { saved = localStorage.getItem('bingle-theme'); } catch (e) { /* private mode */ }
    if (saved === 'light' || saved === 'dark') document.documentElement.setAttribute('data-theme', saved);
    btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var isDark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      var next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('bingle-theme', next); } catch (e) { /* ignore */ }
    });
  })();

  // ── 툴팁 ─────────────────────────────────────────────────────────
  var tip = $('#tip');
  function showTip(html, x, y) {
    tip.innerHTML = html;
    tip.classList.add('on');
    var r = tip.getBoundingClientRect();
    var left = Math.min(Math.max(8, x + 14), innerWidth - r.width - 8);
    var top = y - r.height - 12;
    if (top < 8) top = y + 20;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function hideTip() { tip.classList.remove('on'); }
  document.addEventListener('scroll', hideTip, true);

  function bindTip(node, html) {
    node.addEventListener('mouseenter', function (e) { showTip(html, e.clientX, e.clientY); });
    node.addEventListener('mousemove', function (e) { showTip(html, e.clientX, e.clientY); });
    node.addEventListener('mouseleave', hideTip);
    node.addEventListener('focus', function () {
      var r = node.getBoundingClientRect();
      showTip(html, r.left + r.width / 2, r.top);
    });
    node.addEventListener('blur', hideTip);
  }

  // ── 헤더 / KPI ───────────────────────────────────────────────────
  function initHero() {
    $('#heroTag').textContent = 'v' + CFG.version + ' · 검토용';
    $('#verBadge').textContent = 'v' + CFG.version;
    $('#heroSub').textContent = CFG.positioning +
      '. 정도·증상·부담 3축을 조합해 그 순간에 감당 가능한 회복 활동을 고르는 로직과, 그 근거를 함께 공개합니다.';
    $('#disclaimerLine').textContent = CFG.disclaimer;
    $('#privacyLine').textContent = CFG.privacy;
    $('#refNote').textContent = REFS.note;
    $('#notCopied').textContent = REFS.not_copied;
    $('#footVer').textContent = '빙글 회복 활동 DB v' + CFG.version;

    var avg = ACTS.filter(function (a) { return a.duration_min > 0; });
    var mean = avg.reduce(function (s, a) { return s + a.duration_min; }, 0) / avg.length;

    var kpis = [
      { v: ACTS.length, l: '회복 활동 모듈', n: DOMAIN_ORDER.length + '개 도메인' },
      { v: GROUPS.grid.length, l: 'S×P 조합 그룹', n: '4 정도 × 7 증상' },
      { v: REFS.references.length, l: '검증된 근거', n: 'DOI 웹검증 완료' },
      { v: EMA.ema_types.length, l: 'EMA 측정 유형', n: '전 구간·전 도메인 공통' },
      { v: mean.toFixed(1) + '분', l: '평균 소요 시간', n: '최소 1분 ~ 최대 20분' }
    ];
    var box = $('#kpis');
    kpis.forEach(function (k) {
      box.appendChild(el('div', 'kpi',
        '<div class="kpi__v">' + esc(k.v) + '</div>' +
        '<div class="kpi__l">' + esc(k.l) + '</div>' +
        '<div class="kpi__n">' + esc(k.n) + '</div>'));
    });
  }

  // ── 3축 카드 ─────────────────────────────────────────────────────
  function initAxes() {
    var box = $('#axes');

    var sRows = Object.keys(CFG.S_dose).map(function (k) {
      var d = CFG.S_dose[k];
      return '<div><dt>' + esc(k) + '</dt><dd><b>' + esc(GROUPS.S[k]) + '</b> · ' +
        esc(d.minutes) + '분 · ' + esc(d.structure) + '<br>' + esc(d.framing) + '</dd></div>';
    }).join('');

    var pRows = Object.keys(GROUPS.P).map(function (k) {
      var dom = CFG.P_to_domain[k];
      var label = dom === 'COMPOSITE' ? '상위 2개 도메인 결합' :
        dom + ' · ' + DOMAIN[dom].ko;
      return '<div><dt>' + esc(k) + '</dt><dd><b>' + esc(GROUPS.P[k]) + '</b><br>→ ' + esc(label) + '</dd></div>';
    }).join('');

    var cRows = Object.keys(CFG.C_method).map(function (k) {
      var m = (CFG.C_measure_map[k] || []).join(' · ');
      return '<div><dt>' + esc(k) + '</dt><dd><b>' + esc(CFG.C_method[k]) + '</b><br>' + esc(m) + '</dd></div>';
    }).join('');

    [
      { k: 'S', t: '정도 · Severity', s: '개입 강도와 용량을 정한다', rows: sRows },
      { k: 'P', t: '증상 · Problem', s: '회복 목표 도메인을 정한다', rows: pRows },
      { k: 'C', t: '부담 · Cause', s: '방법과 프레이밍을 정한다', rows: cRows }
    ].forEach(function (a) {
      box.appendChild(el('div', 'card axis',
        '<div class="axis__h"><span class="axis__k">' + a.k + '</span>' +
        '<span class="axis__t">' + esc(a.t) + '<span>' + esc(a.s) + '</span></span></div>' +
        '<dl>' + a.rows + '</dl>'));
    });
  }

  // ── 활동 카드 / 칩 ───────────────────────────────────────────────
  function chips(a, opts) {
    opts = opts || {};
    var out = [];
    out.push('<span class="chip" style="--dom:var(--d-' + a.domain + ')"><span class="chip__dot"></span>' +
      esc(a.domain) + ' · ' + esc(DOMAIN[a.domain].ko) + '</span>');
    out.push('<span class="chip chip--dur">' + (a.duration_min === 0 ? '즉시' : esc(a.duration_min) + '분') + '</span>');
    out.push('<span class="chip">' + esc(a.severity_bands.join(' ')) + '</span>');
    if (opts.burden !== false) out.push('<span class="chip">' + esc(a.burden_affinity.join(' ')) + '</span>');
    if (a.moral_load) out.push('<span class="chip chip--moral">도덕적 부담</span>');
    if (a.safety_note && a.safety_note !== '-') out.push('<span class="chip chip--safety">안전 노트</span>');
    return out.join('');
  }

  function actCard(a, rank) {
    var b = el('button', 'act');
    b.type = 'button';
    b.style.setProperty('--dom', 'var(--d-' + a.domain + ')');
    b.setAttribute('aria-label', a.name + ' 상세 보기');
    b.innerHTML =
      (rank ? '<span class="chip chip--rank">' + rank + '순위</span>' : '') +
      '<div class="act__top"><span class="act__id">' + esc(a.id) + '</span></div>' +
      '<div class="act__n">' + esc(a.user_facing_label || a.name) + '</div>' +
      '<div class="act__m">' + esc(a.method) + '</div>' +
      '<div class="act__f">' + chips(a) + '</div>';
    b.addEventListener('click', function () { openModal(a); });
    return b;
  }

  function renderCards(container, list, ranked) {
    container.innerHTML = '';
    if (!list.length) {
      container.appendChild(el('div', 'empty', '조건에 맞는 활동이 없습니다. 가용 시간을 늘리거나 부담(C)·근무 상황을 바꿔 보세요.'));
      return;
    }
    list.forEach(function (a, i) { container.appendChild(actCard(a, ranked ? i + 1 : 0)); });
  }

  // ── 상세 모달 ────────────────────────────────────────────────────
  var modal = $('#modal');
  var lastFocus = null;

  function refLink(r) {
    var doi = String(r.doi || '');
    if (/^PMID:/i.test(doi)) {
      var pmid = doi.replace(/^PMID:/i, '').trim();
      return '<a href="https://pubmed.ncbi.nlm.nih.gov/' + esc(pmid) + '/" target="_blank" rel="noopener">PubMed ' + esc(pmid) + '</a>';
    }
    return '<a href="https://doi.org/' + esc(doi) + '" target="_blank" rel="noopener">doi:' + esc(doi) + '</a>';
  }

  function block(title, html) {
    return '<div><div class="blk__t">' + esc(title) + '</div><div class="blk__c">' + html + '</div></div>';
  }

  function openModal(a) {
    lastFocus = document.activeElement;
    $('#modalId').textContent = a.id;
    $('#modalTitle').textContent = a.user_facing_label || a.name;
    $('#modalChips').innerHTML = chips(a);

    var ev = a.evidence || {};
    var refsHtml = (ev.references || []).map(function (r) {
      return '<div class="ref"><b>' + esc(r.key) + '</b> · ' + esc(r.cite) + '<br>' + refLink(r) + '</div>';
    }).join('') || '<span class="blk__c">연결된 근거 없음</span>';

    var body =
      block('방법', esc(a.method)) +
      block('완료 기준', esc(a.completion_criteria)) +
      '<div class="kv">' +
        '<div class="kv__i"><div class="blk__t">EMA 전</div><div class="blk__c">' + esc(a.ema_pre) + '</div></div>' +
        '<div class="kv__i"><div class="blk__t">EMA 후</div><div class="blk__c">' + esc(a.ema_post) + '</div></div>' +
        '<div class="kv__i"><div class="blk__t">근무 조건</div><div class="blk__c">' +
          a.shift_conditions.map(function (s) { return esc(SHIFTS[s] || s); }).join('<br>') + '</div></div>' +
        '<div class="kv__i"><div class="blk__t">근거 수준</div><div class="blk__c">' + esc(a.evidence_level) + '</div></div>' +
      '</div>' +
      block('기대 효과', esc(ev.expected_effect || '—')) +
      block('앱 적용', esc(ev.app_application || '—')) +
      block('근거 논문', refsHtml) +
      (a.not_recommended && a.not_recommended !== '-' && a.not_recommended !== '없음'
        ? '<div class="callout"><b>비추천 조건</b> — ' + esc(a.not_recommended) + '</div>' : '') +
      (a.safety_note && a.safety_note !== '-'
        ? '<div class="callout callout--crit"><b>안전 노트</b> — ' + esc(a.safety_note) + '</div>' : '') +
      '<div class="callout callout--info">근거 수준은 <b>원리의 근거 수준</b>이며, 이 마이크로 활동 자체의 효과가 입증되었다는 뜻이 아닙니다.</div>';

    $('#modalBody').innerHTML = body;
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    $('#modalClose').focus();
  }

  function closeModal() {
    if (typeof modal.close === 'function') modal.close(); else modal.removeAttribute('open');
    if (lastFocus) lastFocus.focus();
  }
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  // ── 시뮬레이터 ───────────────────────────────────────────────────
  var state = { S: 'S1', P: 'P1', C: 'C3', shift: 'ANY', time: 5, risk: false, p6a: 'EN', p6b: 'EM' };

  function initSimControls() {
    var segS = $('#segS');
    Object.keys(GROUPS.S).forEach(function (k) {
      var b = el('button', null, k);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(k === state.S));
      b.title = GROUPS.S[k];
      b.addEventListener('click', function () {
        state.S = k;
        $$('button', segS).forEach(function (x) { x.setAttribute('aria-pressed', String(x.textContent === k)); });
        runSim();
      });
      segS.appendChild(b);
    });

    var selP = $('#selP');
    Object.keys(GROUPS.P).forEach(function (k) {
      var dom = CFG.P_to_domain[k];
      var suffix = dom === 'COMPOSITE' ? '복합' : dom;
      selP.appendChild(new Option(k + ' · ' + GROUPS.P[k] + ' (' + suffix + ')', k, false, k === state.P));
    });
    selP.addEventListener('change', function () { state.P = selP.value; runSim(); });

    ['selP6a', 'selP6b'].forEach(function (id, i) {
      var s = $('#' + id);
      DOMAIN_ORDER.filter(function (d) { return d !== 'SF'; }).forEach(function (d) {
        s.appendChild(new Option(d + ' · ' + DOMAIN[d].ko, d, false, d === (i ? state.p6b : state.p6a)));
      });
      s.addEventListener('change', function () { state[i ? 'p6b' : 'p6a'] = s.value; runSim(); });
    });

    var selC = $('#selC');
    ['C0', 'C1', 'C2', 'C3', 'C4'].forEach(function (k) {
      selC.appendChild(new Option(k + ' · ' + CFG.C_method[k], k, false, k === state.C));
    });
    selC.addEventListener('change', function () { state.C = selC.value; runSim(); });

    var selShift = $('#selShift');
    Object.keys(SHIFTS).forEach(function (k) {
      selShift.appendChild(new Option(SHIFTS[k], k, false, k === state.shift));
    });
    selShift.addEventListener('change', function () { state.shift = selShift.value; runSim(); });

    var selTime = $('#selTime');
    selTime.addEventListener('input', function () {
      state.time = +selTime.value;
      $('#timeVal').textContent = selTime.value;
      runSim();
    });

    $('#riskFlag').addEventListener('change', function (e) { state.risk = e.target.checked; runSim(); });

    $('#simForm').addEventListener('reset', function () {
      setTimeout(function () {
        state = { S: 'S1', P: 'P1', C: 'C3', shift: 'ANY', time: 5, risk: false, p6a: 'EN', p6b: 'EM' };
        syncControls();
        runSim();
      }, 0);
    });
  }

  function syncControls() {
    $$('#segS button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === state.S)); });
    $('#selP').value = state.P;
    $('#selC').value = state.C;
    $('#selShift').value = state.shift;
    $('#selTime').value = state.time;
    $('#timeVal').textContent = state.time;
    $('#riskFlag').checked = state.risk;
    $('#selP6a').value = state.p6a;
    $('#selP6b').value = state.p6b;
  }

  function shiftOk(a) {
    if (state.shift === 'ANY') return true;
    return a.shift_conditions.indexOf('ANY') >= 0 || a.shift_conditions.indexOf(state.shift) >= 0;
  }
  function burdenOk(a) {
    return a.burden_affinity.indexOf('ALL') >= 0 || a.burden_affinity.indexOf(state.C) >= 0;
  }

  /* rank(pool, prefs, completion, recency) — 온보딩에서 고른 선호 운동(EX)이 있으면 최우선,
     그 다음은 결정적 대체 규칙: 부담(C) 정확 일치 → S 구간이 좁을수록(전용일수록)
     → 소요 시간이 짧을수록 → ID 순. 실제 앱에서는 완료율·최근성도 들어갑니다. */
  function rank(pool) {
    var prefs = getExPrefs();
    return pool.slice().sort(function (x, y) {
      var px = prefs.indexOf(x.id) >= 0 ? 0 : 1;
      var py = prefs.indexOf(y.id) >= 0 ? 0 : 1;
      if (px !== py) return px - py;
      var cx = x.burden_affinity[0] === state.C ? 0 : 1;
      var cy = y.burden_affinity[0] === state.C ? 0 : 1;
      if (cx !== cy) return cx - cy;
      if (x.severity_bands.length !== y.severity_bands.length) return x.severity_bands.length - y.severity_bands.length;
      if (x.duration_min !== y.duration_min) return x.duration_min - y.duration_min;
      return x.id.localeCompare(y.id);
    });
  }

  function traceRow(label, note, count) {
    return '<li><span>' + label + (note ? ' <code>' + esc(note) + '</code>' : '') + '</span><b>' + count + '</b></li>';
  }

  function runSim() {
    var isP6 = state.P === 'P6';
    $('#p6Field').classList.toggle('hidden', !isP6);
    $('#sDose').textContent = CFG.S_dose[state.S].minutes + '분 · ' + CFG.S_dose[state.S].structure + ' · ' + CFG.S_dose[state.S].framing;
    $('#cMeasure').textContent = (CFG.C_measure_map[state.C] || []).join(' · ');

    // 그룹 매칭
    var g = GROUPS.grid.filter(function (x) { return x.code === state.S + '-' + state.P; })[0];
    $('#simGroup').innerHTML = g
      ? '<div class="code">' + esc(g.code) + ' · ' + esc(g.internal_name) + '</div>' +
        '<div class="msg">' + esc(g.user_message) + '</div>' +
        '<div class="meta">' + esc(GROUPS.S[state.S]) + ' × ' + esc(GROUPS.P[state.P]) +
        (g.route ? ' · 라우팅 <b>' + esc(g.route) + '</b>' : '') + '</div>'
      : '';

    var trace = [];
    var results;

    if (state.risk) {
      results = ACTS.filter(function (a) { return a.domain === 'SF'; });
      trace.push(traceRow('<b>risk_flag = true</b> → 일반 활동 중단, 안전 모듈만 노출', CFG.risk_priority.slice(0, 28) + '…', results.length));
      renderTrace(trace);
      renderCards($('#simResults'), results, false);
      return;
    }

    var domains = isP6 ? [state.p6a, state.p6b] : [CFG.P_to_domain[state.P]];
    trace.push(traceRow('전체 활동 풀', 'activities.json', ACTS.length));
    trace.push(traceRow('도메인 필터 (P→도메인)', domains.join(' + '),
      ACTS.filter(function (a) { return domains.indexOf(a.domain) >= 0; }).length));

    var pool = ACTS.filter(function (a) { return domains.indexOf(a.domain) >= 0; });

    if (!isP6 && (domains.indexOf('EN') >= 0 || domains.indexOf('MS') >= 0)) {
      pool = pool.concat(ACTS.filter(function (a) { return a.domain === 'EX'; }));
      trace.push(traceRow('EX 보조 도메인 후보 추가', 'P1/P3 → 운동 도메인 포함(config.exercise_domain)', pool.length));
    }

    pool = pool.filter(function (a) { return a.severity_bands.indexOf(state.S) >= 0; });
    trace.push(traceRow('정도 필터', 'severity_bands ∋ ' + state.S, pool.length));

    pool = pool.filter(burdenOk);
    trace.push(traceRow('부담 필터', 'burden_affinity ∋ ' + state.C, pool.length));

    pool = pool.filter(shiftOk);
    trace.push(traceRow('근무 상황 필터', state.shift === 'ANY' ? '제약 없음' : state.shift, pool.length));

    pool = pool.filter(function (a) { return a.duration_min <= state.time; });
    trace.push(traceRow('가용 시간 필터', 'duration_min ≤ ' + state.time + '분', pool.length));

    if (isP6) {
      // 상위 2도메인에서 각 1개, 총 소요 시간 상한 적용
      var picked = [], budget = state.time;
      domains.forEach(function (d) {
        var top = rank(pool.filter(function (a) { return a.domain === d; }))[0];
        if (top && top.duration_min <= budget) { picked.push(top); budget -= top.duration_min; }
      });
      results = picked;
      trace.push(traceRow('P6 복합 — 도메인별 1개, 총 시간 상한', state.time + '분 예산 → 잔여 ' + budget + '분', results.length));
    } else {
      results = rank(pool);
      trace.push(traceRow('랭킹 적용', 'C 정확일치 → 전용 구간 → 짧은 순', results.length));
    }

    renderTrace(trace);
    renderCards($('#simResults'), results, true);
  }

  function renderTrace(rows) {
    $('#traceList').innerHTML = rows.join('');
  }

  // ── 28그룹 지도 ──────────────────────────────────────────────────
  function initGrid() {
    var sKeys = Object.keys(GROUPS.S), pKeys = Object.keys(GROUPS.P);
    var t = el('table');
    var thead = '<thead><tr><th scope="col" class="rowh">정도 \\ 증상</th>' +
      pKeys.map(function (p) {
        return '<th scope="col">' + esc(p) + '<br><span style="font-weight:600;color:var(--ink-muted)">' + esc(GROUPS.P[p]) + '</span></th>';
      }).join('') + '</tr></thead>';

    var tbody = document.createElement('tbody');
    sKeys.forEach(function (s, si) {
      var tr = el('tr');
      tr.appendChild(el('th', 'rowh', esc(s) + '<br><span style="font-weight:600;color:var(--ink-muted)">' + esc(GROUPS.S[s]) + '</span>'))
        .setAttribute('scope', 'row');
      pKeys.forEach(function (p) {
        var g = GROUPS.grid.filter(function (x) { return x.code === s + '-' + p; })[0];
        var td = el('td');
        if (g) {
          var b = el('button', 'cell cell--s' + si);
          b.type = 'button';
          b.innerHTML = '<span class="cell__c">' + esc(g.code) + '</span>' +
            '<span class="cell__n">' + esc(g.internal_name) + '</span>' +
            (g.route ? '<span class="cell__r">' + esc(g.route) + '</span>' : '');
          b.setAttribute('aria-label', g.code + ' ' + g.internal_name + '. ' + g.user_message + '. 시뮬레이터에 적용');
          bindTip(b, '<b>' + esc(g.code) + ' · ' + esc(g.internal_name) + '</b>' + esc(g.user_message) +
            (g.route ? '<br><span style="color:var(--ink-muted)">라우팅: ' + esc(g.route) + '</span>' : ''));
          b.addEventListener('click', function () {
            state.S = s; state.P = p;
            syncControls();
            runSim();
            document.getElementById('simulator').scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          td.appendChild(b);
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    t.innerHTML = thead;
    t.appendChild(tbody);
    t.setAttribute('aria-label', '정도 × 증상 28그룹 지도');
    $('#gridmap').appendChild(t);

    $('#gridLegend').innerHTML = Object.keys(GROUPS.S).map(function (s, i) {
      return '<span class="legend__i"><span class="legend__sw" style="background:' + S_RAMP[i] + '"></span>' +
        esc(s) + ' · ' + esc(GROUPS.S[s]) + '</span>';
    }).join('') + '<span class="legend__i" style="color:var(--ink-muted)">COMPOSITE = 상위 2도메인 결합 라우팅</span>';
  }

  // ── 라이브러리 ───────────────────────────────────────────────────
  function initLibrary() {
    var fd = $('#fDomain'), fb = $('#fBand'), fc = $('#fBurden');
    fd.appendChild(new Option('모든 도메인', ''));
    DOMAIN_ORDER.forEach(function (d) { fd.appendChild(new Option(d + ' · ' + DOMAIN[d].ko, d)); });
    fb.appendChild(new Option('모든 정도', ''));
    ['S0', 'S1', 'S2', 'S3', 'RISK'].forEach(function (s) { fb.appendChild(new Option(s + (GROUPS.S[s] ? ' · ' + GROUPS.S[s] : ' · 위험'), s)); });
    fc.appendChild(new Option('모든 부담', ''));
    ['C0', 'C1', 'C2', 'C3', 'C4'].forEach(function (c) { fc.appendChild(new Option(c, c)); });

    function apply() {
      var q = $('#q').value.trim().toLowerCase();
      var list = ACTS.filter(function (a) {
        if (fd.value && a.domain !== fd.value) return false;
        if (fb.value && a.severity_bands.indexOf(fb.value) < 0) return false;
        if (fc.value && a.burden_affinity.indexOf(fc.value) < 0 && a.burden_affinity.indexOf('ALL') < 0) return false;
        if (q) {
          var hay = [a.id, a.name, a.method, a.completion_criteria,
            (a.evidence || {}).expected_effect, (a.evidence || {}).app_application].join(' ').toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });

      renderCards($('#libCards'), list, false);
      $('#libCount').textContent = list.length + ' / ' + ACTS.length + '개';

      var tb = $('#libTable tbody');
      tb.innerHTML = list.map(function (a) {
        return '<tr><td class="num">' + esc(a.id) + '</td><td>' + esc(a.user_facing_label || a.name) + '</td>' +
          '<td>' + esc(a.domain) + ' · ' + esc(DOMAIN[a.domain].ko) + '</td>' +
          '<td>' + esc(a.target_symptom) + '</td><td>' + esc(a.burden_affinity.join(' ')) + '</td>' +
          '<td>' + esc(a.severity_bands.join(' ')) + '</td><td class="num">' + esc(a.duration_min) + '</td>' +
          '<td>' + esc(a.shift_conditions.join(', ')) + '</td><td>' + esc(a.evidence_level) + '</td></tr>';
      }).join('') || '<tr><td colspan="9">조건에 맞는 활동이 없습니다.</td></tr>';
    }

    [$('#q'), fd, fb, fc].forEach(function (n) { n.addEventListener('input', apply); n.addEventListener('change', apply); });

    var bc = $('#viewCards'), bt = $('#viewTable');
    function setView(cards) {
      bc.setAttribute('aria-pressed', String(cards));
      bt.setAttribute('aria-pressed', String(!cards));
      $('#libCards').classList.toggle('hidden', !cards);
      $('#libTableWrap').classList.toggle('hidden', cards);
    }
    bc.addEventListener('click', function () { setView(true); });
    bt.addEventListener('click', function () { setView(false); });

    apply();
  }

  // ── 커버리지 ─────────────────────────────────────────────────────
  function initCoverage() {
    var bands = ['S0', 'S1', 'S2', 'S3'];
    var counts = {}, max = 0;
    DOMAIN_ORDER.forEach(function (d) {
      counts[d] = {};
      bands.forEach(function (s) {
        var n = ACTS.filter(function (a) { return a.domain === d && a.severity_bands.indexOf(s) >= 0; }).length;
        counts[d][s] = n;
        if (n > max) max = n;
      });
    });

    function step(v) { return v === 0 ? -1 : Math.min(SEQ.length - 1, Math.ceil(v / max * (SEQ.length - 1))); }

    var html = '<table><thead><tr><th scope="col"></th>' +
      bands.map(function (s) { return '<th scope="col">' + s + '</th>'; }).join('') + '</tr></thead><tbody>' +
      DOMAIN_ORDER.map(function (d) {
        return '<tr><th scope="row" style="text-align:right;white-space:nowrap">' + d + ' · ' + DOMAIN[d].ko + '</th>' +
          bands.map(function (s) {
            var v = counts[d][s], i = step(v);
            var style = v === 0 ? '' : 'background:' + SEQ[i] + ';color:' + SEQ_INK[i];
            return '<td><div class="hc" data-v="' + v + '" style="' + style + '" tabindex="0" role="img" ' +
              'aria-label="' + d + ' ' + s + ' 활동 ' + v + '개" data-d="' + d + '" data-s="' + s + '">' + v + '</div></td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
    $('#heat').innerHTML = html;

    $$('#heat .hc').forEach(function (c) {
      var d = c.getAttribute('data-d'), s = c.getAttribute('data-s'), v = c.getAttribute('data-v');
      var names = ACTS.filter(function (a) { return a.domain === d && a.severity_bands.indexOf(s) >= 0; })
        .map(function (a) { return a.id + ' ' + a.name; }).join('<br>') || '해당 조합의 활동 없음';
      bindTip(c, '<b>' + d + ' · ' + DOMAIN[d].ko + ' × ' + s + ' — ' + v + '개</b>' + names);
    });

    $('#heatLegend').innerHTML = '<span class="legend__i" style="color:var(--ink-muted)">활동 수</span>' +
      '<span class="legend__i"><span class="legend__sw" style="background:var(--surface-sunk)"></span>0</span>' +
      SEQ.map(function (c, i) {
        return '<span class="legend__i"><span class="legend__sw" style="background:' + c + '"></span>' +
          (i === SEQ.length - 1 ? max : Math.ceil(max / (SEQ.length - 1) * i) || 1) + '</span>';
      }).join('');

    // 근거 수준 분포 — 접두 기준으로 4개 버킷
    var buckets = {};
    ACTS.forEach(function (a) {
      var lv = a.evidence_level;
      var key = lv.indexOf('논문기반원리') === 0 ? '논문기반원리'
        : lv.indexOf('가설단계') === 0 ? '가설단계'
        : lv.indexOf('안전정책') === 0 ? '안전정책' : lv;
      var needsExpert = lv.indexOf('전문가자문필요') >= 0;
      buckets[key] = buckets[key] || { n: 0, expert: 0 };
      buckets[key].n++;
      if (needsExpert) buckets[key].expert++;
    });
    var order = ['논문기반원리', '가설단계', '안전정책'].filter(function (k) { return buckets[k]; });
    var bmax = Math.max.apply(null, order.map(function (k) { return buckets[k].n; }));
    $('#evBars').innerHTML = order.map(function (k) {
      var b = buckets[k], w = (b.n / bmax * 100).toFixed(1) + '%';
      return '<div class="bar"><div class="bar__l">' + esc(k) +
        (b.expert ? '<br><span style="font-size:11.5px;color:var(--ink-muted)">전문가 자문 필요 ' + b.expert + '</span>' : '') +
        '</div><div class="bar__t" style="--w:' + w + '"><div class="bar__f" style="width:' + w + '"></div>' +
        '<span class="bar__v">' + b.n + '</span></div></div>';
    }).join('');

    // 커버리지 표
    $('#coverTable tbody').innerHTML = DOMAIN_ORDER.map(function (d) {
      var list = ACTS.filter(function (a) { return a.domain === d; });
      var dur = list.filter(function (a) { return a.duration_min > 0; });
      var mean = dur.length ? (dur.reduce(function (s, a) { return s + a.duration_min; }, 0) / dur.length).toFixed(1) : '—';
      return '<tr><td>' + d + '</td><td>' + esc(DOMAIN[d].ko) + '</td>' +
        bands.map(function (s) { return '<td class="num">' + counts[d][s] + '</td>'; }).join('') +
        '<td class="num"><b>' + list.length + '</b></td><td class="num">' + mean + '</td></tr>';
    }).join('');
  }

  // ── EMA ──────────────────────────────────────────────────────────
  function initEma() {
    $('#emaPrinciple').textContent = EMA.principle;
    $('#emaNotDomain').textContent = EMA.not_a_domain;
    $('#emaRisk').textContent = EMA.high_risk_handling;
    $('#emaScoring').textContent = EMA.scoring_separation.principle;
    $('#emaSmoothing').textContent = EMA.scoring_separation.smoothing;

    $('#emaTypes').innerHTML = EMA.ema_types.map(function (t) {
      return '<div class="card"><div class="mini__k">' + esc(t.type) + '</div>' +
        '<div class="mini__t" style="margin-top:4px">' + esc(t.desc) + '</div>' +
        '<div class="mini__d"><b>시점</b> · ' + esc(t.when) + '</div>' +
        (t.example ? '<div class="mini__w">예: ' + esc(t.example) + '</div>' : '') + '</div>';
    }).join('');

    var labels = {
      items_per_prompt: '문항 수', during_shift: '근무 중', missing_data: '결측 처리',
      no_repeat: '반복 방지', reactivity_note: 'Reactivity'
    };
    $('#emaRules').innerHTML = Object.keys(EMA.design_rules).map(function (k) {
      return '<div><dt>' + esc(labels[k] || k) + '</dt><dd>' + esc(EMA.design_rules[k]) + '</dd></div>';
    }).join('');

    $('#emaLayers').innerHTML = EMA.scoring_separation.layers.map(function (l) {
      return '<span class="layer">' + esc(l) + '</span>';
    }).join('<span class="arw" aria-hidden="true">→</span>');
  }

  // ── 안전 ─────────────────────────────────────────────────────────
  function initSafety() {
    $('#safetyCards').innerHTML = ACTS.filter(function (a) { return a.domain === 'SF'; }).map(function (a) {
      return '<div class="card"><div class="mini__k">' + esc(a.id) + '</div>' +
        '<div class="mini__t" style="margin-top:4px">' + esc(a.user_facing_label) + '</div>' +
        '<div class="mini__d">' + esc(a.method) + '</div>' +
        '<div class="mini__w"><b>정책</b> · ' + esc(a.safety_note) + '</div>' +
        '<div class="mini__w" style="border:0;padding-top:4px"><b>노출 조건</b> · ' + esc((a.evidence || {}).app_application || '') + '</div></div>';
    }).join('');
  }

  // ── 근거 표 ──────────────────────────────────────────────────────
  function initRefs() {
    $('#refTable tbody').innerHTML = REFS.references.map(function (r) {
      return '<tr><td><b>' + esc(r.key) + '</b></td>' +
        '<td>' + esc(r.authors) + ' (' + esc(r.year) + ')</td>' +
        '<td>' + esc(r.title) + '</td><td>' + esc(r.source) + '</td>' +
        '<td>' + refLink(r) + '</td><td>' + esc(r.used_for) + '</td></tr>';
    }).join('');
  }

  // ── 데이터 파일 ──────────────────────────────────────────────────
  function initFiles() {
    var desc = {
      'config.json': '해석 설정 — P→도메인, S→용량, C→방법, 라우팅 의사코드',
      'groups.json': '정도 × 증상 28그룹 지도와 표시 문구',
      'activities.json': '회복 활동 ' + ACTS.length + '종 + 활동별 evidence 블록',
      'activities.csv': '활동 모듈 표 버전 (스프레드시트용)',
      'ema.json': 'EMA 독립 측정 계층 정의',
      'references.json': 'DOI 검증 완료된 근거 ' + REFS.references.length + '종',
      'CHANGELOG.md': '버전별 변경 이력',
      'README.md': '데이터 구성과 사용 규칙'
    };
    $('#files').innerHTML = (CFG.files.concat(['activities.csv', 'README.md']))
      .filter(function (f, i, arr) { return arr.indexOf(f) === i; })
      .map(function (f) {
        return '<a class="file" href="' + esc(f) + '" download><div><div class="file__n">' + esc(f) + '</div>' +
          '<div class="file__d">' + esc(desc[f] || '') + '</div></div></a>';
      }).join('');
  }

  // ── EX(운동) 선호 온보딩 ─────────────────────────────────────────
  var EX_PREF_KEY = 'bingle-ex-prefs';
  var EX_PREF_SEEN_KEY = 'bingle-ex-prefs-seen';

  function getExPrefs() {
    try {
      var raw = localStorage.getItem(EX_PREF_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }
  function setExPrefs(ids) {
    try { localStorage.setItem(EX_PREF_KEY, JSON.stringify(ids)); } catch (e) { /* private mode */ }
  }

  var exOnboard = $('#exOnboard');
  function renderExOnboardList() {
    var prefs = getExPrefs();
    var exActs = ACTS.filter(function (a) { return a.domain === 'EX'; });
    $('#exOnboardList').innerHTML = exActs.map(function (a) {
      var checked = prefs.indexOf(a.id) >= 0 ? ' checked' : '';
      return '<label class="check"><input type="checkbox" value="' + esc(a.id) + '"' + checked + '> ' +
        esc(a.user_facing_label) + '</label>';
    }).join('');
  }
  function openExOnboard() {
    renderExOnboardList();
    if (typeof exOnboard.showModal === 'function') exOnboard.showModal(); else exOnboard.setAttribute('open', '');
  }
  function closeExOnboard() {
    if (typeof exOnboard.close === 'function') exOnboard.close(); else exOnboard.removeAttribute('open');
  }
  function markExOnboardSeen() {
    try { localStorage.setItem(EX_PREF_SEEN_KEY, '1'); } catch (e) { /* private mode */ }
  }

  $('#exOnboardSave').addEventListener('click', function () {
    var ids = $$('input', $('#exOnboardList')).filter(function (i) { return i.checked; })
      .map(function (i) { return i.value; });
    setExPrefs(ids);
    markExOnboardSeen();
    closeExOnboard();
    runSim();
  });
  $('#exOnboardSkip').addEventListener('click', function () { markExOnboardSeen(); closeExOnboard(); });
  $('#exOnboardClose').addEventListener('click', closeExOnboard);
  exOnboard.addEventListener('click', function (e) { if (e.target === exOnboard) closeExOnboard(); });
  $('#exPrefBtn').addEventListener('click', openExOnboard);

  function maybeShowExOnboard() {
    var seen = null;
    try { seen = localStorage.getItem(EX_PREF_SEEN_KEY); } catch (e) { /* private mode */ }
    if (!seen) openExOnboard();
  }

  // ── 스크롤 스파이 ────────────────────────────────────────────────
  function initSpy() {
    var links = $$('.nav__links a');
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-active'); });
        if (map[e.target.id]) map[e.target.id].classList.add('is-active');
      });
    }, { rootMargin: '-64px 0px -70% 0px', threshold: 0 });
    Object.keys(map).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) obs.observe(s);
    });
  }

  // ── init ─────────────────────────────────────────────────────────
  initHero();
  initAxes();
  initSimControls();
  syncControls();
  runSim();
  initGrid();
  initLibrary();
  initCoverage();
  initEma();
  initSafety();
  initRefs();
  initFiles();
  initSpy();
  maybeShowExOnboard();

  } // boot
})();
