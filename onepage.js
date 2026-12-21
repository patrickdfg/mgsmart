/* 문경시청 공무원 AI·디지털 교육 — 한 페이지 통합(index.html) 전용 스크립트
   섹션 내비게이션 스크롤스파이 · 슬라이드(발표) 보기 · 맨 위로 · 교안 접기/펼치기 도우미
   ※ 개인정보 변환기(privacy.js)·복사 버튼(app.js)은 건드리지 않고 그대로 함께 동작합니다. */
(function () {
  'use strict';

  var SECTION_IDS = ['overview', 'aicmp', 'privacy', 'terms', 'connect', 'crawler', 'lesson'];

  /* 슬라이드 구성 — 회전 순서 = 수업 흐름 그대로(17장).
     각 항목은 기존 한 페이지의 최상위 블록(요소 자체)을 통째로 옮겨 보여 주므로
     내용이 100% 유지되고, 개인정보 변환기 같은 실제 동작 요소도 이벤트가 그대로 살아 있습니다. */
  var SLIDE_DEFS = [
    { section: 'overview', kicker: '개요', title: '수업 개요 · 바로 여는 도구', selectors: ['.hero', '#tools'] },
    { section: 'overview', kicker: '개요', title: '2시간 진행 타임라인', selectors: ['#timeline'] },
    { section: 'overview', kicker: '개요', title: '좋은 프롬프트의 3요소, R-C-T', selectors: ['#rct'] },
    { section: 'overview', kicker: '개요', title: '실전 프롬프트 카드 · 연계 자료', selectors: ['#prompts', '#resources'] },
    { section: 'aicmp', kicker: 'AI 비교', title: 'AI 비교 ① — ChatGPT · Gemini · Claude', selectors: ['#aicmp-ai'] },
    { section: 'aicmp', kicker: 'AI 비교', title: 'AI 비교 ② — 비서형 AI 앱 (피클 · 뮤즈)', selectors: ['#aicmp-assistant'] },
    { section: 'privacy', kicker: '개인정보 변환기', title: '개인정보 변환기 — 비식별·가명 치환', selectors: ['.privacy-hero', '#converter'] },
    { section: 'privacy', kicker: '개인정보 변환기', title: '개인정보 변환기를 내 손으로 만들기', selectors: ['#privacy-build'] },
    { section: 'terms', kicker: '용어', title: '바이브코딩 용어', selectors: ['#terms-what', '#terms-ai', '#terms-web', '#terms-git', '#terms-sec'] },
    { section: 'connect', kicker: '배포·연결', title: 'GitHub에 올리기 · Codex', selectors: ['#connect-github', '#connect-codex'] },
    { section: 'connect', kicker: '배포·연결', title: 'ChatGPT 플러그인 · 보안 수칙', selectors: ['#connect-plugin', '#connect-rules'] },
    { section: 'crawler', kicker: '광고글 감시(심화)', title: '유해 광고글 감시 웹앱 ① 개요·감시 프로그램·자동 실행', selectors: ['#crawler-overview', '#crawler-files', '#crawler-program', '#crawler-actions'] },
    { section: 'crawler', kicker: '광고글 감시(심화)', title: '유해 광고글 감시 웹앱 ② 웹앱·QR·점검표', selectors: ['#crawler-app', '#crawler-qr', '#crawler-check'] },
    { section: 'lesson', kicker: '상세 교안', title: '상세 교안 ① 개념과 도구 세팅', selectors: ['.lesson-hero', '#lesson-overview', '#lesson-concept', '#lesson-setup'] },
    { section: 'lesson', kicker: '상세 교안', title: '상세 교안 ② R-C-T · 실전 워크북', selectors: ['#lesson-prompt', '#lesson-workbook'] },
    { section: 'lesson', kicker: '상세 교안', title: '상세 교안 ③ 검수·보안 · 자주 묻는 질문', selectors: ['#lesson-safety', '#lesson-faq'] },
    { section: 'lesson', kicker: '상세 교안', title: '상세 교안 ④ 체크리스트 · 8주 커리큘럼 · 강사 메모', selectors: ['#lesson-checklist', '#lesson-curriculum', '#lesson-teacher'] }
  ];

  var REVEAL_SEL = '.lesson-hero-card, .hero-grid, .privacy-hero-card, .lesson-details, .section-head, .tool-panel, .build-step, .rct-card, .tool-card, .prompt-card, .tl-item, .table-wrap, .privacy-banner, .doc-callout, .notice';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function prefersReduce() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  ready(function () {
    var body = document.body;
    if (!body.classList.contains('onepage')) return;
    var htmlEl = document.documentElement;
    var nav = document.getElementById('sectionNav');
    if (!nav) return;
    var navLinksWrap = document.getElementById('sectionNavLinks') || nav;
    var navLinks = Array.prototype.slice.call(nav.querySelectorAll('a[data-nav]'));

    /* ---------- 상단 고정 내비 높이 → 스크롤 여백 ---------- */
    function setStickyOffset() {
      var h = nav.offsetHeight || 52;
      body.style.setProperty('--sticky-offset', h + 'px');
    }
    setStickyOffset();
    window.addEventListener('resize', setStickyOffset);

    function navOffset() {
      return (nav.offsetHeight || 52) + 12;
    }

    /* ---------- 접힌 <details> 펼치기 도우미 ---------- */
    function openAncestors(el) {
      var node = el;
      while (node && node !== document.body) {
        if (node.tagName === 'DETAILS' && !node.open) node.open = true;
        node = node.parentElement;
      }
    }

    /* ---------- 스크롤스파이 ---------- */
    var sectionTargets = SECTION_IDS.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var activeSection = '';

    function setActiveNav(id) {
      if (!id || id === activeSection) return;
      activeSection = id;
      navLinks.forEach(function (a) {
        var on = a.getAttribute('data-nav') === id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      var activeLink = navLinks.filter(function (a) { return a.getAttribute('data-nav') === id; })[0];
      if (activeLink && navLinksWrap.scrollWidth > navLinksWrap.clientWidth + 1) {
        var ar = activeLink.getBoundingClientRect();
        var nr = navLinksWrap.getBoundingClientRect();
        if (ar.left < nr.left + 8) navLinksWrap.scrollLeft += ar.left - nr.left - 12;
        else if (ar.right > nr.right - 8) navLinksWrap.scrollLeft += ar.right - nr.right + 12;
      }
    }

    var spyTicking = false;
    function updateSpy() {
      spyTicking = false;
      if (body.classList.contains('is-slides')) return;
      var y = window.pageYOffset || htmlEl.scrollTop;
      var atBottom = y + window.innerHeight >= htmlEl.scrollHeight - 4;
      var current = sectionTargets.length ? sectionTargets[0].id : '';
      if (atBottom && sectionTargets.length) {
        current = sectionTargets[sectionTargets.length - 1].id;
      } else {
        var threshold = navOffset() + 24;
        for (var i = 0; i < sectionTargets.length; i++) {
          if (sectionTargets[i].getBoundingClientRect().top <= threshold) current = sectionTargets[i].id;
        }
      }
      setActiveNav(current);
    }
    function requestSpy() {
      if (!spyTicking) { spyTicking = true; window.requestAnimationFrame(updateSpy); }
    }
    window.addEventListener('scroll', requestSpy, { passive: true });
    window.addEventListener('resize', requestSpy);

    /* ---------- 맨 위로 버튼 ---------- */
    var toTop = document.getElementById('toTop');
    function toggleToTop() {
      if (!toTop) return;
      var y = window.pageYOffset || htmlEl.scrollTop;
      toTop.classList.toggle('is-visible', y > 600);
    }
    if (toTop) {
      toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: prefersReduce() ? 'auto' : 'smooth' });
        if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      });
      window.addEventListener('scroll', toggleToTop, { passive: true });
      toggleToTop();
    }

    /* ---------- 교안 details 접기/펼치기 (모두 펼치기·모두 접기·인쇄) ---------- */
    function allLessonDetails() {
      return Array.prototype.slice.call(document.querySelectorAll('details.lesson-details'));
    }
    var expandAll = document.getElementById('lessonExpandAll');
    var collapseAll = document.getElementById('lessonCollapseAll');
    if (expandAll) expandAll.addEventListener('click', function () {
      allLessonDetails().forEach(function (d) { d.open = true; });
    });
    if (collapseAll) collapseAll.addEventListener('click', function () {
      allLessonDetails().forEach(function (d) { d.open = false; });
    });
    var printOpened = null;
    window.addEventListener('beforeprint', function () {
      if (printOpened) return;
      printOpened = allLessonDetails().map(function (d) { return d.open; });
      allLessonDetails().forEach(function (d) { d.open = true; });
    });
    window.addEventListener('afterprint', function () {
      if (!printOpened) return;
      allLessonDetails().forEach(function (d, i) { d.open = printOpened[i]; });
      printOpened = null;
    });

    /* ---------- 슬라이드(발표) 보기 ---------- */
    var stage = document.getElementById('slideStage');
    var slideBody = document.getElementById('slideBody');
    var slideKicker = document.getElementById('slideKicker');
    var slideTitle = document.getElementById('slideTitle');
    var slideHeadChip = document.getElementById('slideHeadChip');
    var slideDots = document.getElementById('slideDots');
    var slideTopFill = document.getElementById('slideTopFill');
    var slideBar = document.getElementById('slideBar');
    var slidePrev = document.getElementById('slidePrev');
    var slideNext = document.getElementById('slideNext');
    var slideCounter = document.getElementById('slideCounter');
    var slideFill = document.getElementById('slideProgressFill');
    var slideToggle = document.getElementById('slideToggle');
    var slideFullscreen = document.getElementById('slideFullscreen');
    var mainEl = document.getElementById('main');

    var slides = [];
    var slots = [];
    var dots = [];
    var revealEls = [];
    var animTimer = null;
    var slideIndex = 0;
    var isSlides = false;
    var sectionFirstSlide = {};
    var idToSlide = {};

    if (stage && slideBody) {
      SLIDE_DEFS.forEach(function (def, idx) {
        var els = [];
        def.selectors.forEach(function (sel) {
          var el = document.querySelector(sel);
          if (el) els.push(el);
        });
        slides.push({ def: def, els: els });
        if (!(def.section in sectionFirstSlide)) sectionFirstSlide[def.section] = idx;
        els.forEach(function (el) {
          if (el.id && !(el.id in idToSlide)) idToSlide[el.id] = idx;
          el.setAttribute('data-slide-index', String(idx));
        });
      });
      slides.forEach(function (s) {
        s.els.forEach(function (el) {
          var ph = document.createComment('slide-slot');
          el.parentNode.insertBefore(ph, el);
          slots.push({ el: el, ph: ph });
        });
      });

      // 섹션 목차 점/칩
      if (slideDots) {
        slides.forEach(function (s, i) {
          if (i > 0 && slides[i - 1].def.section !== s.def.section) {
            var sep = document.createElement('span');
            sep.className = 'slide-dot-sep';
            sep.setAttribute('aria-hidden', 'true');
            slideDots.appendChild(sep);
          }
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'slide-dot';
          b.setAttribute('data-section', s.def.section);
          b.setAttribute('title', (i + 1) + '. ' + s.def.title);
          b.setAttribute('aria-label', (i + 1) + '번 슬라이드: ' + s.def.title);
          b.addEventListener('click', function () {
            renderSlide(i, i >= slideIndex ? 1 : -1);
          });
          slideDots.appendChild(b);
          dots.push(b);
        });
      }
    }

    function restoreAllSlots() {
      slots.forEach(function (slot) {
        if (slot.ph.parentNode && slot.el.parentNode !== slot.ph.parentNode) {
          slot.ph.parentNode.insertBefore(slot.el, slot.ph);
        }
      });
    }

    function clearReveal() {
      revealEls.forEach(function (el) {
        el.classList.remove('reveal-item');
        el.style.removeProperty('--reveal-i');
      });
      revealEls = [];
    }

    function pickRevealTargets() {
      var all = Array.prototype.slice.call(slideBody.querySelectorAll(REVEAL_SEL));
      var picked = [];
      all.forEach(function (el) {
        if (picked.length >= 10) return;
        var nested = picked.some(function (p) { return p !== el && p.contains(el); });
        if (nested) return;
        picked.push(el);
      });
      revealEls = picked;
      return picked;
    }

    function updateDots(idx) {
      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === idx);
        dot.classList.toggle('is-done', i < idx);
        if (i === idx) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
      });
      var active = dots[idx];
      if (active && slideDots && slideDots.scrollWidth > slideDots.clientWidth + 1) {
        var ar = active.getBoundingClientRect();
        var dr = slideDots.getBoundingClientRect();
        if (ar.left < dr.left + 8) slideDots.scrollLeft += ar.left - dr.left - 12;
        else if (ar.right > dr.right - 8) slideDots.scrollLeft += ar.right - dr.right + 12;
      }
    }

    function applySlide(idx) {
      var s = slides[idx];
      if (!s) return;
      restoreAllSlots();
      clearReveal();
      slideIndex = idx;
      s.els.forEach(function (el) {
        if (el.tagName === 'DETAILS' && el.classList.contains('lesson-details')) el.open = true;
        slideBody.appendChild(el);
      });
      slideBody.scrollTop = 0;

      if (slideKicker) slideKicker.textContent = s.def.kicker;
      if (slideTitle) slideTitle.textContent = s.def.title;
      var counterText = (idx + 1) + ' / ' + slides.length;
      if (slideCounter) slideCounter.textContent = counterText;
      if (slideHeadChip) slideHeadChip.textContent = counterText;
      var pct = ((idx + 1) / slides.length) * 100;
      if (slideFill) slideFill.style.width = pct + '%';
      if (slideTopFill) slideTopFill.style.width = pct + '%';
      if (slidePrev) slidePrev.disabled = idx === 0;
      if (slideNext) slideNext.disabled = idx === slides.length - 1;
      updateDots(idx);
      setActiveNav(s.def.section);
      stage.setAttribute('data-slide-index', String(idx));

      if (!prefersReduce()) {
        var picked = pickRevealTargets();
        picked.forEach(function (el, i) {
          el.style.setProperty('--reveal-i', String(Math.min(i, 10)));
          el.classList.add('reveal-item');
        });
      }
    }

    /* 방향감 있는 slide + fade 전환: 나가는 동작(130ms) → 내용 교체 → 들어오는 동작(≈260ms) */
    function renderSlide(idx, direction) {
      if (!slides.length) return;
      if (idx < 0) idx = 0;
      if (idx > slides.length - 1) idx = slides.length - 1;
      var reduce = prefersReduce();
      var prevIdx = slideIndex;
      if (direction === undefined) direction = idx >= prevIdx ? 1 : -1;
      if (animTimer) { window.clearTimeout(animTimer); animTimer = null; }
      slideBody.classList.remove('is-leaving-next', 'is-leaving-prev', 'is-entering-next', 'is-entering-prev');
      void slideBody.offsetWidth;

      // 들어오자마자/같은 장/모션 최소화/내용 없음 → 즉시 교체
      if (!isSlides || reduce || !slideBody.children.length || idx === prevIdx || direction === 0) {
        applySlide(idx);
        return;
      }

      slideBody.classList.add(direction > 0 ? 'is-leaving-next' : 'is-leaving-prev');
      animTimer = window.setTimeout(function () {
        animTimer = null;
        slideBody.classList.remove('is-leaving-next', 'is-leaving-prev');
        applySlide(idx);
        void slideBody.offsetWidth;
        slideBody.classList.add(direction > 0 ? 'is-entering-next' : 'is-entering-prev');
        animTimer = window.setTimeout(function () {
          animTimer = null;
          slideBody.classList.remove('is-entering-next', 'is-entering-prev');
        }, 420);
      }, 130);
    }

    function stepSlide(delta) {
      if (!isSlides) return;
      var next = slideIndex + delta;
      if (next < 0 || next > slides.length - 1) return;
      renderSlide(next, delta);
    }

    function currentSlideFromScroll() {
      var threshold = navOffset() + 60;
      var best = 0;
      slides.forEach(function (s, idx) {
        s.els.forEach(function (el) {
          if (!el.isConnected) return;
          var r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          if (r.top <= threshold) best = idx;
        });
      });
      return best;
    }

    /* 전체화면(F) */
    function isFullscreen() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    function syncFullscreenBtn() {
      if (!slideFullscreen) return;
      var on = isFullscreen();
      slideFullscreen.setAttribute('aria-pressed', on ? 'true' : 'false');
      slideFullscreen.classList.toggle('is-on', on);
      var label = slideFullscreen.querySelector('.fs-label');
      if (label) label.textContent = on ? '전체화면 종료' : '전체화면';
      slideFullscreen.setAttribute('aria-label', on ? '전체화면 종료' : '전체화면으로 보기');
    }
    function toggleFullscreen() {
      try {
        if (!isFullscreen()) {
          var req = htmlEl.requestFullscreen || htmlEl.webkitRequestFullscreen;
          if (req) {
            var p = req.call(htmlEl);
            if (p && p.catch) p.catch(function () {});
          }
        } else {
          var ex = document.exitFullscreen || document.webkitExitFullscreen;
          if (ex) {
            var p2 = ex.call(document);
            if (p2 && p2.catch) p2.catch(function () {});
          }
        }
      } catch (err) { /* 전체화면을 막은 환경은 조용히 무시 */ }
    }
    document.addEventListener('fullscreenchange', syncFullscreenBtn);
    document.addEventListener('webkitfullscreenchange', syncFullscreenBtn);
    if (slideFullscreen) slideFullscreen.addEventListener('click', function () {
      toggleFullscreen();
    });

    function enterSlides() {
      if (isSlides || !stage) return;
      isSlides = true;
      body.classList.add('is-slides');
      stage.hidden = false;
      stage.removeAttribute('aria-hidden');
      if (slideBar) slideBar.hidden = false;
      if (mainEl) mainEl.setAttribute('aria-hidden', 'true');
      if (slideToggle) {
        slideToggle.textContent = '스크롤 보기';
        slideToggle.setAttribute('aria-pressed', 'true');
        slideToggle.setAttribute('title', '스크롤 보기로 되돌아가기 (Esc)');
      }
      stage.classList.remove('is-entering');
      void stage.offsetWidth;
      stage.classList.add('is-entering');
      renderSlide(currentSlideFromScroll(), 0);
      syncFullscreenBtn();
    }

    function exitSlides() {
      if (!isSlides) return;
      if (animTimer) { window.clearTimeout(animTimer); animTimer = null; }
      slideBody.classList.remove('is-leaving-next', 'is-leaving-prev', 'is-entering-next', 'is-entering-prev');
      stage.classList.remove('is-entering');
      var s = slides[slideIndex];
      var anchorEl = s && s.els.length ? s.els[0] : null;
      isSlides = false;
      clearReveal();
      restoreAllSlots();
      body.classList.remove('is-slides');
      stage.hidden = true;
      stage.setAttribute('aria-hidden', 'true');
      if (slideBar) slideBar.hidden = true;
      if (mainEl) mainEl.removeAttribute('aria-hidden');
      if (slideToggle) {
        slideToggle.textContent = '슬라이드 보기';
        slideToggle.setAttribute('aria-pressed', 'false');
        slideToggle.setAttribute('title', '발표용 슬라이드 보기로 전환');
      }
      if (isFullscreen()) {
        try {
          var ex = document.exitFullscreen || document.webkitExitFullscreen;
          if (ex) {
            var p = ex.call(document);
            if (p && p.catch) p.catch(function () {});
          }
        } catch (err) {}
      }
      if (anchorEl && anchorEl.isConnected) {
        var y = anchorEl.getBoundingClientRect().top + (window.pageYOffset || htmlEl.scrollTop) - navOffset();
        window.scrollTo({ top: Math.max(0, y), behavior: prefersReduce() ? 'auto' : 'smooth' });
        requestAnimationFrame(updateSpy);
      }
    }

    if (slideToggle) slideToggle.addEventListener('click', function () {
      if (isSlides) exitSlides(); else enterSlides();
    });
    if (slidePrev) slidePrev.addEventListener('click', function () { stepSlide(-1); });
    if (slideNext) slideNext.addEventListener('click', function () { stepSlide(1); });

    /* ---------- 페이지 안 앵커 클릭: 접힌 details 펼치기 · 슬라이드 보기에서는 해당 슬라이드로 점프 ---------- */
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href');
      if (!href || href === '#') return;

      // 상단 섹션 내비 링크
      var navLink = a.closest ? a.closest('#sectionNav a[data-nav]') : null;
      if (navLink && isSlides) {
        e.preventDefault();
        var sec = navLink.getAttribute('data-nav');
        if (sec in sectionFirstSlide) renderSlide(sectionFirstSlide[sec]);
        return;
      }

      var id;
      try { id = decodeURIComponent(href.slice(1)); } catch (err) { return; }
      var el = document.getElementById(id);
      if (!el) return;
      openAncestors(el);

      if (isSlides) {
        var targetIdx = null;
        if (id in idToSlide) {
          targetIdx = idToSlide[id];
        } else if (id in sectionFirstSlide) {
          targetIdx = sectionFirstSlide[id];
        } else {
          var host = el.closest ? el.closest('[data-slide-index]') : null;
          if (host) targetIdx = parseInt(host.getAttribute('data-slide-index'), 10);
        }
        if (targetIdx !== null && !isNaN(targetIdx)) {
          e.preventDefault();
          renderSlide(targetIdx);
        }
      }
    });

    function revealHash(hash) {
      if (!hash || hash.length < 2) return;
      var id;
      try { id = decodeURIComponent(hash.slice(1)); } catch (err) { return; }
      var el = document.getElementById(id);
      if (el) openAncestors(el);
    }
    window.addEventListener('hashchange', function () { revealHash(location.hash); });
    revealHash(location.hash);

    /* ---------- 키보드: ←/→ 이동, F 전체화면, Esc 스크롤 보기 복귀 ---------- */
    document.addEventListener('keydown', function (e) {
      if (!isSlides) return;
      var t = e.target || document.activeElement;
      var tag = t && t.tagName ? t.tagName.toUpperCase() : '';
      var editing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable);

      if (e.key === 'Escape') {
        e.preventDefault();
        exitSlides();
        return;
      }
      if (editing) return; // input·textarea·select 안에서는 ←/→·F 가 작동하지 않음

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        stepSlide(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        stepSlide(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        renderSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        renderSlide(slides.length - 1);
      } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
      }
    });

    updateSpy();
  });
})();
