/* 流程圖板：放大檢視（與滿意寶寶 01 流程圖相同做法：複製寬版 SVG 到對話框，改掉重複的 id） */
(function () {
  document.querySelectorAll('.fb-board').forEach(function (fig) {
    var canvas = fig.querySelector('.fb-board-canvas');
    var src = canvas && canvas.querySelector('.fb-board-svg--wide');
    var btn = canvas && canvas.querySelector('.fb-board-open');
    var dlg = btn && document.getElementById(btn.getAttribute('aria-controls'));
    if (!src || !dlg || typeof dlg.showModal !== 'function') return;
    var stage = dlg.querySelector('.fb-zoom-stage'), closeBtn = dlg.querySelector('.fb-zoom-close');
    var last = null;
    function build() {
      if (stage.firstChild) return;
      var svg = src.cloneNode(true);
      svg.querySelectorAll('[id]').forEach(function (el) { el.id = el.id + 'Z'; });
      ['filter', 'clip-path', 'fill', 'marker-end', 'marker-start'].forEach(function (at) {
        svg.querySelectorAll('[' + at + '*="url(#"]').forEach(function (el) {
          el.setAttribute(at, el.getAttribute(at).replace(/url\(#([\w-]+)\)/, 'url(#$1Z)'));
        });
      });
      svg.setAttribute('aria-labelledby', (src.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).map(function (i) { return i + 'Z'; }).join(' '));
      svg.classList.remove('fb-board-svg--wide');
      stage.appendChild(svg);
    }
    function open(e) {
      last = e.currentTarget === canvas ? btn : e.currentTarget;
      build();
      document.documentElement.style.overflow = 'hidden';
      dlg.showModal();
      stage.scrollTop = 0; stage.scrollLeft = 0;
      closeBtn.focus();
    }
    function onClose() { document.documentElement.style.overflow = ''; if (last) last.focus({ preventScroll: true }); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); open(e); });
    canvas.addEventListener('click', open);
    closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', onClose);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  });
})();
