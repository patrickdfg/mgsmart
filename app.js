/* 문경시청 공무원 AI·디지털 교육 — 공통 스크립트 (복사 버튼 · 교안 체크리스트 · 전체화면 도우미) */
(function () {
  'use strict';

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return fallbackCopy(text); }
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  // 페이지 어디서나 쓸 수 있게 노출 (privacy.js 등에서 재사용)
  window.mgsmartCopy = copyText;

  function flashButton(btn, ok) {
    var label = btn.querySelector('.copy-label') || btn;
    if (!btn.dataset.originalLabel) {
      btn.dataset.originalLabel = label.textContent;
    }
    btn.classList.remove('is-copied', 'is-failed');
    btn.classList.add(ok ? 'is-copied' : 'is-failed');
    label.textContent = ok ? '복사됨' : '복사 실패';
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(function () {
      btn.classList.remove('is-copied', 'is-failed');
      label.textContent = btn.dataset.originalLabel;
    }, 1800);
  }

  function initCopyButtons() {
    document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-copy-target'));
        if (!target) return;
        var text = target.innerText || target.textContent || '';
        copyText(text).then(function (ok) { flashButton(btn, ok); });
      });
    });
  }

  function initChecklist() {
    var boxes = document.querySelectorAll('.checklist input[type="checkbox"][data-check-id]');
    if (!boxes.length) return;
    var key = 'mgsmart-lesson-checks-v1';
    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch (e) {
      saved = {};
    }
    boxes.forEach(function (box) {
      var id = box.getAttribute('data-check-id');
      if (saved[id]) box.checked = true;
      var label = box.closest('label');
      if (label) label.classList.toggle('is-done', box.checked);
      box.addEventListener('change', function () {
        if (label) label.classList.toggle('is-done', box.checked);
        saved[id] = box.checked;
        try {
          localStorage.setItem(key, JSON.stringify(saved));
        } catch (e) { /* 저장이 막힌 브라우저는 무시 */ }
      });
    });
  }

  function initDegitalFrame() {
    var frame = document.getElementById('degitalFrame');
    if (frame) {
      var hideLoading = function () {
        var loading = document.getElementById('frameLoading');
        if (loading) loading.style.display = 'none';
      };
      frame.addEventListener('load', hideLoading);
      // 이미 로드가 끝난 뒤 스크립트가 실행된 경우를 위한 안전장치
      setTimeout(hideLoading, 4000);
    }
    var fsBtn = document.getElementById('fullscreenBtn');
    if (fsBtn) {
      fsBtn.addEventListener('click', function () {
        var el = document.documentElement;
        if (!document.fullscreenElement) {
          if (el.requestFullscreen) el.requestFullscreen();
        } else if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      });
    }
  }

  function initPrintButtons() {
    document.querySelectorAll('[data-print]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.print(); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCopyButtons();
    initChecklist();
    initDegitalFrame();
    initPrintButtons();
  });
})();
