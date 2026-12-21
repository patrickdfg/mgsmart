/* 슬라이드(발표) 보기에서 강사가 화면 글자를 바로 고칠 수 있게 하는 편집 버튼 (저장하지 않음) */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var body = document.body;
    var slideBody = document.getElementById('slideBody');
    var btn = document.getElementById('slideEdit');
    var hint = document.querySelector('.slide-hint');
    if (!slideBody || !btn) return;
    var hintText = hint ? hint.textContent : '';
    var editing = false;

    function setEditing(on) {
      editing = on;
      slideBody.contentEditable = on ? 'true' : 'false';
      body.classList.toggle('is-editing', on);
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('.edit-label').textContent = on ? '편집 끝' : '편집';
      if (hint) hint.textContent = on ? '편집 중 · 글자를 눌러 고치세요 · Esc 편집 끝 · 새로고침하면 원래대로' : hintText;
      if (on) slideBody.focus();
    }

    btn.addEventListener('click', function () { setEditing(!editing); });

    // 편집 중 Esc는 발표 종료 대신 편집만 끝내고, 편집 중이 아닐 때 E로 편집 시작
    window.addEventListener('keydown', function (e) {
      if (!body.classList.contains('is-slides')) return;
      if (editing && e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setEditing(false);
        return;
      }
      var t = e.target;
      var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (!editing && !typing && (e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setEditing(true);
      }
    }, true);

    // 스크롤 보기로 돌아가면 편집을 끝냄
    new MutationObserver(function () {
      if (editing && !body.classList.contains('is-slides')) setEditing(false);
    }).observe(body, { attributes: true, attributeFilter: ['class'] });
  });
})();
