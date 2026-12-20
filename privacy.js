/* 개인정보 변환기 — 100% 브라우저 전용 비식별·가명 치환 (서버 전송 없음) */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE_TEXT = [
    '[민원 접수 내용]',
    '접수일: 2026. 12. 18.',
    '민원인: 홍길동 (연락처 010-1234-5678, 이메일 hong@example.com)',
    '주민등록번호: 900101-1234567',
    '주소: 경상북도 문경시 점촌로 123, 101동 202호',
    '',
    '문경시 점촌로 123 앞 인도가 파여 있어 보행자가 다치기 쉽습니다. 지난달에도 같은 곳을 신고했는데 아직 보수가 안 됐습니다. 빠른 조치 부탁드립니다.',
    '환불 계좌: 110-123-456789 (예금주 홍길동)',
    '',
    '[회의 메모]',
    '일시: 2026. 12. 19. 14:00',
    '참석: 김영희 주무관, 이철수 팀장',
    '- 홍길동 민원인에게 12/22까지 처리 결과 회신',
    '- 현장 확인은 이철수 팀장이 12/21 오전 방문',
    '연락처: 054-550-1234 / kim@example.com'
  ].join('\n');

  var CAT_LABEL = {
    name: '이름',
    phone: '연락처',
    rrn: '주민번호',
    email: '이메일',
    account: '계좌·카드',
    addr: '주소'
  };
  var CAT_ORDER = ['name', 'phone', 'rrn', 'email', 'account', 'addr'];

  var SURNAMES = '김이박최정강조윤장임한오서신권황안송류유홍전고문양손배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예경봉사부귀태'.split('');
  var COMPOUND_SURNAMES = ['남궁', '황보', '제갈', '선우', '독고', '사공', '서문'];
  var NAME_STOP = {};
  ('문경시청 시청 군청 구청 주민센터 행정복지센터 정보화교육장 교육장 센터 담당자 담당부서 담당 부서 주민 공무원 민원인 신청인 예금주 관계자 참석자 내방객 확인 안내 문의 처리 접수 신청 회신 방문 현장 통화 요청 보고 제출 검토 협조 결과 일시 장소 내용 기한 일정 회의 자료 공문 문서 사업 예산 운영 관리 교육 행사 프로그램 성명 이름 연락처 주소 이메일 전화 번호 제목 본문 붙임 수신 발신 경유 참석 공지 알림 에게 께서 께 님 씨 분 측 등 및 또는 그 이 저 해당 관내 우리 부서께서').split(/\s+/).forEach(function (w) { NAME_STOP[w] = true; });

  var PROVINCES = '(?:경상북도|경상남도|경기도|강원특별자치도|강원도|충청북도|충청남도|전북특별자치도|전라북도|전라남도|제주특별자치도|제주도|서울특별시|부산광역시|대구광역시|인천광역시|광주광역시|대전광역시|울산광역시|세종특별자치시)';
  var ADDR_ROAD_RE = new RegExp(
    '(?:' + PROVINCES + '\\s*)?[가-힣]{2,6}(?:시|군|구)\\s+[가-힣]{1,8}(?:로|길)\\s*\\d+(?:-\\d+)?(?:\\s*\\([^)]{1,20}\\))?(?:,\\s*[가-힣]{0,3}\\d+(?:동|호)(?:\\s+[가-힣]{0,3}\\d+(?:동|호))*)?',
    'g'
  );
  var ADDR_JIBEON_RE = new RegExp(
    '(?:' + PROVINCES + '\\s*)?[가-힣]{2,6}(?:시|군|구)\\s+[가-힣]{1,6}(?:읍|면|동|리)\\s*(?:산\\s*)?\\d+(?:-\\d+)?(?:번지)?(?:\\s+[가-힣]{0,3}\\d+(?:통|반|호))*',
    'g'
  );
  var TOKEN_RE = /\[\s*(주민번호|연락처|이메일|계좌|카드|민원인|성명|주소)\s*_\s*(\d+)\s*\]/g;

  var lastState = { items: [], mode: null, converted: false };

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function isLikelyName(word) {
    if (!/^[가-힣]{2,4}$/.test(word)) return false;
    if (NAME_STOP[word]) return false;
    return true;
  }
  function startsWithSurname(word) {
    if (COMPOUND_SURNAMES.indexOf(word.slice(0, 2)) !== -1) return true;
    return SURNAMES.indexOf(word.charAt(0)) !== -1;
  }
  function maskName(name) {
    if (name.length <= 2) return name.charAt(0) + '*';
    return name.charAt(0) + '*'.repeat(name.length - 2) + name.charAt(name.length - 1);
  }
  function maskAddress(addr) {
    var m = addr.match(/^(.*?(?:시|군|구))/);
    return (m ? m[1] : '****') + ' ***';
  }
  function maskKeepLast4(value) {
    var digits = value.replace(/\D/g, '');
    var keepFrom = digits.length - 4;
    var seen = 0;
    return value.replace(/\d/g, function (d) {
      var idx = seen++;
      return idx < keepFrom ? '*' : d;
    });
  }
  function isPhoneLike(m) {
    var d = m.replace(/\D/g, '');
    if (/^01[016789]\d{7,8}$/.test(d)) return true;
    if (/^0(2|[3-6]\d|70|80)\d{7,8}$/.test(d)) return true;
    return false;
  }
  function maskValue(cat, original) {
    if (cat === 'rrn') {
      var rd = original.replace(/\D/g, '');
      return rd.slice(0, 6) + '-' + rd.charAt(6) + '******';
    }
    if (cat === 'phone') {
      var p = original.match(/^(0\d{1,2})[-.\s]?(\d{3,4})[-.\s]?(\d{4})$/);
      if (p) return p[1] + '-' + '*'.repeat(p[2].length) + '-' + p[3];
      return original;
    }
    if (cat === 'email') {
      var at = original.indexOf('@');
      return original.charAt(0) + '***' + original.slice(at);
    }
    if (cat === 'account') {
      if (/^(?:\d{4}[-\s]?){3}\d{4}$/.test(original)) {
        var cd = original.replace(/\D/g, '');
        return cd.slice(0, 4) + '-****-****-' + cd.slice(-4);
      }
      return maskKeepLast4(original);
    }
    if (cat === 'name') return maskName(original);
    if (cat === 'addr') return maskAddress(original);
    return original;
  }

  function getOptions() {
    return {
      rrn: $('optRrn').checked,
      phone: $('optPhone').checked,
      email: $('optEmail').checked,
      account: $('optAccount').checked,
      name: $('optName').checked,
      addr: $('optAddr').checked
    };
  }
  function getMode() {
    var checked = document.querySelector('input[name="convertMode"]:checked');
    return checked ? checked.value : 'pseudonym';
  }

  function transform(text, opts, mode) {
    var counters = {};
    var items = [];
    var seen = {};
    var out = text;

    function register(cat, prefix, original) {
      var key = cat + '\u0001' + original;
      var entry = seen[key];
      if (!entry) {
        entry = { cat: cat, prefix: prefix, original: original, token: null };
        seen[key] = entry;
        items.push(entry);
      }
      if (mode === 'pseudonym') {
        if (!entry.token) {
          counters[prefix] = (counters[prefix] || 0) + 1;
          entry.token = '[' + prefix + '_' + counters[prefix] + ']';
        }
        return entry.token;
      }
      return maskValue(cat, original);
    }

    // 1) 주민등록번호
    if (opts.rrn) {
      out = out.replace(/\b(\d{6})\s*[-–—]\s*([1-8]\d{6})\b/g, function (m) {
        return register('rrn', '주민번호', m);
      });
    }

    // 2) 이메일
    if (opts.email) {
      out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, function (m) {
        return register('email', '이메일', m);
      });
    }

    // 3) 휴대전화 · 일반전화
    if (opts.phone) {
      out = out.replace(/(^|[^0-9])(0\d{1,2})[-.\s]?(\d{3,4})[-.\s]?(\d{4})(?![0-9])/g, function (m, pre) {
        var original = m.slice(pre.length);
        return pre + register('phone', '연락처', original);
      });
    }

    // 4) 카드번호 (16자리)
    if (opts.account) {
      out = out.replace(/\b(?:\d{4}[-\s]?){3}\d{4}\b/g, function (m) {
        return register('account', '카드', m);
      });
      // 4-1) 계좌번호 (하이픈 구분)
      out = out.replace(/\b\d{2,4}(?:-\d{2,6}){1,4}\b/g, function (m) {
        var digits = m.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 16) return m;
        if (/^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(m)) return m;
        if (isPhoneLike(m)) return m;
        return register('account', '계좌', m);
      });
      // 4-2) 계좌번호 (숫자만 이어진 형태 10~15자리)
      out = out.replace(/\b\d{10,15}\b/g, function (m) {
        if (isPhoneLike(m)) return m;
        return register('account', '계좌', m);
      });
    }

    // 5) 주소 (도로명 · 지번)
    if (opts.addr) {
      out = out.replace(ADDR_ROAD_RE, function (m) {
        return register('addr', '주소', m);
      });
      out = out.replace(ADDR_JIBEON_RE, function (m) {
        if (/^\[[가-힣]+_\d+\]$/.test(m)) return m;
        return register('addr', '주소', m);
      });
    }

    // 6) 성명 — 문맥 패턴 + 직접 입력 목록
    if (opts.name) {
      // 6-1) "성명: 홍길동", "민원인: 홍길동", "참석: 김영희" 형태 (라벨 뒤에 콜론이나 공백이 있는 경우만)
      out = out.replace(
        /((?:성명|이름|민원인|신청인|담당자|담당|주무관|사무관|팀장|과장|계장|주사|서기|대리|예금주|대표자|책임자|수신자|발신자|참석자|참석|내방객)\s*(?:[:：]\s*|\s+))([가-힣]{2,4})(?![가-힣])/g,
        function (m, pre, cand) {
          if (!isLikelyName(cand) || !startsWithSurname(cand)) return m;
          var prefix = /(민원인|신청인|예금주|내방객)/.test(pre) ? '민원인' : '성명';
          return pre + register('name', prefix, cand);
        }
      );
      // 6-2) "김영희 주무관", "이철수 팀장", "홍길동 민원인에게" 형태
      out = out.replace(
        /(^|[^가-힣])([가-힣]{2,4})(\s*)(주무관|사무관|팀장|과장|계장|주사|서기|대리|민원인|신청인|예금주|님|씨)/g,
        function (m, pre, cand, ws, suffix) {
          if (!isLikelyName(cand) || !startsWithSurname(cand)) return m;
          var prefix = /(민원인|신청인|예금주)/.test(suffix) ? '민원인' : '성명';
          return pre + register('name', prefix, cand) + ws + suffix;
        }
      );
      // 6-3) 직접 입력한 이름 목록
      var names = ($('nameList').value || '')
        .split(/[,\n、]/)
        .map(function (s) { return s.trim(); })
        .filter(function (s) { return /^[가-힣]{2,4}$/.test(s); });
      names.sort(function (a, b) { return b.length - a.length; });
      names.forEach(function (name) {
        var re = new RegExp('(^|[^가-힣])' + escapeRegExp(name) + '(?=$|[^가-힣]|님|씨|은|는|이|가|을|를|의|와|과|도|만|에게|께|부터|까지|야|아)', 'g');
        out = out.replace(re, function (m, pre) {
          return pre + register('name', '성명', name);
        });
      });
    }

    return { text: out, items: items, mode: mode };
  }

  function restore(text, items) {
    var byToken = {};
    items.forEach(function (it) {
      if (it.token) byToken[it.token] = it.original;
    });
    var count = 0;
    var result = text.replace(TOKEN_RE, function (m, prefix, num) {
      var key = '[' + prefix + '_' + num + ']';
      if (Object.prototype.hasOwnProperty.call(byToken, key)) {
        count += 1;
        return byToken[key];
      }
      return m;
    });
    return { text: result, count: count };
  }

  function renderBadges(items) {
    var counts = {};
    items.forEach(function (it) { counts[it.cat] = (counts[it.cat] || 0) + 1; });
    var html = '';
    if (!items.length) {
      html = '<span class="count-badge is-zero">탐지된 개인정보 없음</span>';
    } else {
      html = '<span class="count-badge is-summary">탐지 ' + items.length + '개 항목</span>';
      CAT_ORDER.forEach(function (cat) {
        if (counts[cat]) {
          html += '<span class="count-badge">' + CAT_LABEL[cat] + ' ' + counts[cat] + '</span>';
        }
      });
    }
    $('detectSummary').innerHTML = html;
  }

  function renderMapping(state) {
    var body = $('mapBody');
    if (!state.converted || !state.items.length) {
      body.innerHTML = '<p class="map-empty">아직 변환한 내용이 없습니다. 위에서 [변환하기]를 누르면 이곳에 치환표가 표시됩니다.</p>';
      return;
    }
    if (state.mode !== 'pseudonym') {
      body.innerHTML = '<p class="map-empty">마스킹 모드에서는 원복용 치환표를 만들지 않습니다. AI에 넣었다가 되돌리려면 [가명 치환 모드]를 사용하세요.</p>';
      return;
    }
    var rows = state.items.filter(function (it) { return it.token; }).map(function (it) {
      return '<tr><td class="token">' + escapeHtml(it.token) + '</td><td>' + CAT_LABEL[it.cat] + '</td><td>' + escapeHtml(it.original) + '</td></tr>';
    }).join('');
    body.innerHTML = '<div class="table-wrap"><table class="map-table"><thead><tr><th>치환 표시</th><th>구분</th><th>원래 값</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function setMsg(text, warn) {
    var el = $('detectMsg');
    el.textContent = text || '';
    el.classList.toggle('is-warn', !!warn);
  }

  function runTransform() {
    var input = $('inputText').value;
    setMsg('');
    if (!input.trim()) {
      setMsg('변환할 텍스트를 먼저 입력하거나 [샘플 민원문 넣기]를 눌러 주세요.', true);
      return;
    }
    var opts = getOptions();
    var mode = getMode();
    var state = transform(input, opts, mode);
    state.converted = true;
    lastState = state;

    $('resultText').value = state.text;
    renderBadges(state.items);
    renderMapping(state);
    $('mapSummaryText').textContent = '치환표 (' + state.items.filter(function (it) { return it.token; }).length + '개 항목) — 이 탭을 닫으면 사라집니다';

    if (state.items.length === 0) {
      setMsg('선택한 항목 기준으로 탐지된 개인정보가 없습니다. 항목 체크를 확인해 주세요.', true);
    } else if (mode === 'pseudonym') {
      setMsg('가명 치환 완료 — [변환 결과 복사]로 복사해 ChatGPT에 붙여넣고, 답변을 받으면 아래 [AI 결과 원복하기]로 되돌리세요.');
    } else {
      setMsg('마스킹 완료 — 일부 글자만 가려졌습니다. AI에 넣기 전에 결과를 꼭 눈으로 확인하세요.');
    }
  }

  function runRestore() {
    var aiText = $('aiText').value;
    var el = $('restoreMeta');
    if (!aiText.trim()) {
      el.innerHTML = 'AI가 준 답변을 위 칸에 붙여넣은 뒤 [AI 결과 원복하기]를 눌러 주세요.';
      return;
    }
    if (!lastState.converted) {
      el.innerHTML = '먼저 위에서 원문을 가명 치환 모드로 [변환하기]한 뒤 사용하세요.';
      return;
    }
    if (lastState.mode !== 'pseudonym') {
      el.innerHTML = '마스킹 모드에서는 원복할 수 없습니다. [가명 치환 모드]로 변환한 뒤 사용하세요.';
      return;
    }
    var res = restore(aiText, lastState.items);
    $('restoredText').value = res.text;
    if (res.count > 0) {
      el.innerHTML = '치환 표시 <strong>' + res.count + '개</strong>를 원래 값으로 되돌렸습니다.';
    } else {
      el.innerHTML = '원복할 치환 표시([민원인_1] 등)를 찾지 못했습니다. AI 답변에 표시가 그대로 남아 있는지 확인하세요.';
    }
  }

  function resetAll() {
    $('inputText').value = '';
    $('resultText').value = '';
    $('aiText').value = '';
    $('restoredText').value = '';
    $('detectSummary').innerHTML = '';
    $('mapBody').innerHTML = '<p class="map-empty">아직 변환한 내용이 없습니다. 위에서 [변환하기]를 누르면 이곳에 치환표가 표시됩니다.</p>';
    $('restoreMeta').textContent = 'AI가 준 답변을 위 칸에 붙여넣은 뒤 [AI 결과 원복하기]를 눌러 주세요.';
    lastState = { items: [], mode: null, converted: false };
    setMsg('');
  }

  function flashCopy(btn, ok) {
    var label = btn.querySelector('.copy-label') || btn;
    if (!btn.dataset.originalLabel) btn.dataset.originalLabel = label.textContent;
    btn.classList.remove('is-copied', 'is-failed');
    btn.classList.add(ok ? 'is-copied' : 'is-failed');
    label.textContent = ok ? '복사됨' : '복사 실패';
    clearTimeout(btn._timer);
    btn._timer = setTimeout(function () {
      btn.classList.remove('is-copied', 'is-failed');
      label.textContent = btn.dataset.originalLabel;
    }, 1800);
  }

  function copyFromBox(boxId, btn) {
    var box = $(boxId);
    if (!box || !box.value.trim()) {
      flashCopy(btn, false);
      return;
    }
    var done = window.mgsmartCopy ? window.mgsmartCopy(box.value) : Promise.resolve(false);
    done.then(function (ok) { flashCopy(btn, ok); });
  }

  function syncOptionStyles() {
    document.querySelectorAll('.opt input[type="checkbox"]').forEach(function (cb) {
      cb.closest('.opt').classList.toggle('is-on', cb.checked);
    });
    document.querySelectorAll('.mode-opt input[type="radio"]').forEach(function (rb) {
      rb.closest('.mode-opt').classList.toggle('is-on', rb.checked);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncOptionStyles();
    renderMapping(lastState);

    document.querySelectorAll('.opt input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener('change', syncOptionStyles);
    });
    document.querySelectorAll('.mode-opt input[type="radio"]').forEach(function (rb) {
      rb.addEventListener('change', syncOptionStyles);
    });

    $('sampleBtn').addEventListener('click', function () {
      $('inputText').value = SAMPLE_TEXT;
      runTransform();
    });
    $('convertBtn').addEventListener('click', runTransform);
    $('resetBtn').addEventListener('click', resetAll);
    $('copyResultBtn').addEventListener('click', function () { copyFromBox('resultText', this); });
    $('restoreBtn').addEventListener('click', runRestore);
    $('copyRestoredBtn').addEventListener('click', function () { copyFromBox('restoredText', this); });

    $('inputText').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runTransform();
      }
    });
    $('aiText').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runRestore();
      }
    });
  });
})();
