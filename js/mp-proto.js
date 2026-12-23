/* 滿意寶寶｜門市兌換流程互動展示
   依原專案設計稿與流程圖重建：選擇通路 → 確認提示 → 兌換中（30 分鐘倒數、條碼）→ 兌換完成／已過期；電商通路顯示折價序號。
   通路、商品、條碼、序號與日期皆為示範資料，不連接任何系統。
   原設計未確認的行為（倒數中關閉視窗、結果視窗關閉後的分頁歸類）不模擬，改以提示說明。 */
(function () {
  'use strict';

  var MINUTES = 30;
  var CHANNELS = [
    { id: 'a', name: '示範藥局 A', type: 'store', color: '#2A57A8' },
    { id: 'b', name: '示範藥局 B', type: 'store', color: '#B8362F' },
    { id: 'c', name: '示範嬰兒用品店', type: 'store', color: '#2F7A4C' },
    { id: 'ec', name: '線上商城', type: 'ec', color: '#8A5A12', tag: '電商' }
  ];
  var STATUS = {
    list: '<b>我的折價券</b>　點「立即兌換」開始。',
    channel: '<b>選擇兌換通路</b>　三個門市與一個電商平台（示範資料）。選好後按「下一步」。',
    confirm: '<b>開始倒數前的確認</b>　按「確認兌換」開始 30 分鐘倒數；按「取消」回到列表。',
    redeem: '<b>兌換中</b>　消費者出示畫面，門市人員核對後按「確認兌換」。也可以快轉，看倒數結束的結果。',
    done: '<b>兌換完成</b>　按「重新開始」可以再操作一次。',
    expired: '<b>倒數結束</b>　顯示已過期。按「重新開始」可以再操作一次。',
    ec: '<b>電商通路</b>　顯示折價序號，複製後到平台使用。'
  };
  var NOTE = {
    redeemClose: '示範中不模擬倒數途中關閉視窗。',
    end: '示範到此結束。按「重新開始」可以再操作一次。',
    copy: '已複製示範序號（無法實際使用）。',
    copyFail: '無法自動複製，請手動選取序號。',
    login: '原設計會前往電商平台登入；示範中不開啟外部網站。'
  };

  var uid = 0;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function today() { var d = new Date(); return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()); }

  // 示範條碼：固定的線條寬度序列，僅為視覺示意
  function barcode() {
    var w = [2,1,1,2,3,1,1,3,2,1,2,2,1,1,3,1,2,3,1,1,1,2,2,1,3,2,1,1,2,1,1,3,1,2,2,1,1,2,3,1,2,1,1,1,3,2,1,2,1,3,1,1,2,2,1,3,1,1,2,1];
    var x = 0, rects = '';
    for (var i = 0; i < w.length; i++) {
      if (i % 2 === 0) rects += '<rect x="' + x + '" y="0" width="' + w[i] + '" height="40"/>';
      x += w[i];
    }
    return '<svg viewBox="0 0 ' + x + ' 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g fill="#111">' + rects + '</g></svg>';
  }

  var GIFT = '<svg class="mpp-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g fill="#EE6E6E"><rect x="6" y="16" width="36" height="9" rx="1.5"/><rect x="9" y="27" width="30" height="17" rx="1.5"/></g><g fill="#fff"><rect x="22" y="16" width="4" height="28"/></g><path d="M24 15c-3-6-9-9-11-6s3 6 11 6zm0 0c3-6 9-9 11-6s-3 6-11 6z" fill="none" stroke="#EE6E6E" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  var ALERT = '<svg class="mpp-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M38.5 31A17 17 0 1 1 41 24" fill="none" stroke="#EE6E6E" stroke-width="3.4" stroke-linecap="round"/><rect x="22.2" y="12" width="3.6" height="15" rx="1.8" fill="#EE6E6E"/><circle cx="24" cy="33" r="2.3" fill="#EE6E6E"/></svg>';

  function mount(root) {
    var id = 'mpp' + (++uid);
    var standalone = root.getAttribute('data-standalone');
    root.classList.add('mpp');
    root.innerHTML =
      '<div class="mpp-device">' +
        '<div class="mpp-screen" role="region" aria-label="手機畫面：LINE 優惠券兌換流程（互動展示）">' +
          '<div class="mpp-app" data-el="list">' +
            '<div class="mpp-bar">我的折價券</div>' +
            '<div class="mpp-tabs"><span class="is-on">可使用</span><span>已使用</span><span>已失效</span></div>' +
            '<article class="mpp-card" aria-label="折價券">' +
              '<div class="mpp-ticket">' +
                '<div class="mpp-pack"><span><i></i>示範商品</span></div>' +
                '<div class="mpp-face"><p class="mpp-amt"><small>$</small>100<span>折價券</span></p>' +
                '<button type="button" class="mpp-redeem" data-act="open">立即兌換</button></div>' +
              '</div>' +
              '<h3 class="mpp-ct">示範商品（S 號）$100 元折價券</h3>' +
              '<p class="mpp-time"><i aria-hidden="true"></i>2026-12-01 10:00～2027-02-28 10:00</p>' +
              '<p class="mpp-desc">限所選通路使用一次；開始兌換後 30 分鐘內有效。</p>' +
            '</article>' +
          '</div>' +
          '<div class="mpp-dim" data-el="dim" hidden></div>' +

          '<section class="mpp-modal" data-view="channel" hidden aria-labelledby="' + id + '-ch">' +
            '<div class="mpp-mhead"><button type="button" class="mpp-x" data-act="close" aria-label="關閉"></button></div>' +
            '<div class="mpp-mbody">' +
              '<h3 class="mpp-ttl" id="' + id + '-ch" tabindex="-1">請選擇兌換通路</h3>' +
              '<fieldset class="mpp-ch"><legend class="mpp-sr">兌換通路</legend>' +
              CHANNELS.map(function (c, i) {
                return '<label><input type="radio" name="' + id + '-c" value="' + c.id + '"' + (i === 0 ? ' checked' : '') + '>' +
                  '<span style="color:' + c.color + '">' + c.name + (c.tag ? '<em>' + c.tag + '</em>' : '') + '</span></label>';
              }).join('') +
              '</fieldset>' +
              '<div class="mpp-btnrow"><button type="button" class="mpp-gold" data-act="next">下一步</button></div>' +
            '</div>' +
          '</section>' +

          '<section class="mpp-modal" data-view="confirm" hidden aria-labelledby="' + id + '-cf">' +
            '<div class="mpp-mhead"><button type="button" class="mpp-x" data-act="cancel" aria-label="關閉"></button></div>' +
            '<div class="mpp-mbody">' +
              '<h3 class="mpp-h" id="' + id + '-cf" tabindex="-1">折價券只能於<b data-el="cfname"></b>實體通路收銀處使用一次</h3>' +
              '<p class="mpp-warn">按確認兌換後會立即開始倒數，<br>有效時間為 30 分鐘</p>' +
              '<p class="mpp-q">確認現在使用折價券？</p>' +
              '<div class="mpp-btnrow"><button type="button" class="mpp-gold" data-act="start">確認兌換</button><button type="button" class="mpp-gold" data-act="cancel">取　消</button></div>' +
            '</div>' +
          '</section>' +

          '<section class="mpp-modal" data-view="redeem" hidden aria-labelledby="' + id + '-rd">' +
            '<div class="mpp-mhead"><button type="button" class="mpp-x" data-act="redeemClose" aria-label="關閉"></button></div>' +
            '<div class="mpp-mbody" style="padding-top:4cqw">' +
              '<div class="mpp-frame">' +
                '<h3 class="mpp-store" id="' + id + '-rd" tabindex="-1" data-el="rdname"></h3>' +
                '<p class="mpp-prod">示範商品（S 號）<br>$100 元折價券</p>' +
                '<p class="mpp-valid">使用期限：2026/12/01～2027/02/28</p>' +
                '<p class="mpp-cd-l"><i aria-hidden="true"></i>倒數 30 分鐘</p>' +
                '<p class="mpp-cd" role="timer" aria-label="剩餘時間" data-el="cd">30:00</p>' +
                '<div class="mpp-code">' + barcode() + '<p>0 000000 000000</p><span class="mpp-sr">示範條碼，無法掃描兌換</span></div>' +
                '<button type="button" class="mpp-gold mpp-gold--lg mpp-redeem-btn" data-act="staff">確認兌換<small>由門市人員點選</small></button>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<section class="mpp-modal" data-view="done" hidden aria-labelledby="' + id + '-dn">' +
            '<div class="mpp-mhead"><button type="button" class="mpp-x" data-act="end" aria-label="關閉"></button></div>' +
            '<div class="mpp-res">' + GIFT +
              '<h3 id="' + id + '-dn" tabindex="-1">兌換完成</h3>' +
              '<p>您已於 <span data-el="date"></span> 兌換完成！<br>感謝您對滿意寶寶的支持！</p>' +
              '<p class="mpp-svc">客服時間：週一至週五 09:00–17:30<br>（示範資料）</p>' +
            '</div>' +
          '</section>' +

          '<section class="mpp-modal" data-view="expired" hidden aria-labelledby="' + id + '-ex">' +
            '<div class="mpp-mhead"><button type="button" class="mpp-x" data-act="end" aria-label="關閉"></button></div>' +
            '<div class="mpp-res">' + ALERT +
              '<h3 id="' + id + '-ex" tabindex="-1">兌換已過期</h3>' +
              '<p>本電子兌換券已過期！</p>' +
              '<p class="mpp-svc">客服時間：週一至週五 09:00–17:30<br>（示範資料）</p>' +
            '</div>' +
          '</section>' +

          '<section class="mpp-modal" data-view="ec" hidden aria-labelledby="' + id + '-ec">' +
            '<div class="mpp-mhead"><button type="button" class="mpp-x" data-act="end" aria-label="關閉"></button></div>' +
            '<div class="mpp-mbody" style="padding-top:4cqw">' +
              '<div class="mpp-frame">' +
                '<h3 class="mpp-ec-h" id="' + id + '-ec" tabindex="-1"><i aria-hidden="true"></i>線上商城</h3>' +
                '<p class="mpp-prod">示範商品（S 號）<br>$100 元折價券</p>' +
                '<div class="mpp-serial"><output aria-label="折價序號">DEMO-EC-0000</output><button type="button" class="mpp-copy" data-act="copy">複製</button></div>' +
                '<p class="mpp-valid">使用期限：2026/12/01～2027/02/28</p>' +
                '<p class="mpp-note-in">請登入商城，<br>輸入折價序號即可使用</p>' +
                '<div class="mpp-btnrow"><button type="button" class="mpp-gold" data-act="login">立即登入</button></div>' +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>' +
      '<div class="mpp-ctrl">' +
        '<p class="mpp-status" data-el="status" aria-live="polite"></p>' +
        '<div class="mpp-btns">' +
          '<button type="button" class="mpp-c" data-act="ff" disabled>快轉到剩 10 秒</button>' +
          '<button type="button" class="mpp-c" data-act="reset">重新開始</button>' +
          (standalone ? '<a class="mpp-c" href="' + standalone + '" target="_blank" rel="noopener">開新頁面操作<span aria-hidden="true"> ↗</span><span class="mpp-sr">（另開分頁）</span></a>' : '') +
        '</div>' +
        '<p class="mpp-toast" data-el="toast" role="status" aria-live="polite"></p>' +
      '</div>';

    var el = {};
    root.querySelectorAll('[data-el]').forEach(function (n) { el[n.getAttribute('data-el')] = n; });
    var views = {};
    root.querySelectorAll('.mpp-modal').forEach(function (n) { views[n.getAttribute('data-view')] = n; });
    var ffBtn = root.querySelector('[data-act="ff"]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var state = 'list', channel = CHANNELS[0], endAt = 0, timer = 0, toastT = 0;

    function setInert(node, on) { if (on) node.setAttribute('inert', ''); else node.removeAttribute('inert'); }

    function show(next, focus) {
      state = next;
      clearTimeout(toastT); el.toast.textContent = '';
      Object.keys(views).forEach(function (k) {
        var v = views[k], on = k === next;
        if (on) {
          v.hidden = false;
          if (reduce) v.classList.add('is-on'); else requestAnimationFrame(function () { requestAnimationFrame(function () { v.classList.add('is-on'); }); });
        } else { v.classList.remove('is-on'); v.hidden = true; }
      });
      var modal = next !== 'list';
      el.dim.hidden = !modal;
      el.dim.classList.toggle('is-on', modal);
      setInert(el.list, modal);
      ffBtn.disabled = next !== 'redeem';
      el.status.innerHTML = STATUS[next];
      if (focus) {
        var target = next === 'list' ? el.list.querySelector('[data-act="open"]') : views[next].querySelector('[tabindex="-1"]');
        if (target) target.focus({ preventScroll: true });
      }
    }

    function tick() {
      var left = endAt - Date.now();
      el.cd.textContent = fmt(left);
      el.cd.classList.toggle('is-low', left <= 60000);
      if (left <= 0) { stop(); var inside = root.contains(document.activeElement); show('expired', inside); }
    }
    function stop() { if (timer) { clearInterval(timer); timer = 0; } }
    function toast(msg) {
      clearTimeout(toastT);
      el.toast.textContent = msg;
      toastT = setTimeout(function () { el.toast.textContent = ''; }, 5000);
    }

    var act = {
      open: function () { show('channel', true); },
      close: function () { show('list', true); },
      next: function () {
        var v = root.querySelector('input[name="' + id + '-c"]:checked').value;
        channel = CHANNELS.filter(function (c) { return c.id === v; })[0];
        if (channel.type === 'ec') { show('ec', true); return; }
        el.cfname.textContent = channel.name + (/[A-Za-z0-9]$/.test(channel.name) ? ' ' : '');
        el.cfname.style.color = channel.color;
        show('confirm', true);
      },
      cancel: function () { show('list', true); },
      start: function () {
        el.rdname.textContent = channel.name;
        el.rdname.style.color = channel.color;
        endAt = Date.now() + MINUTES * 60000;
        tick(); stop(); timer = setInterval(tick, 250);
        show('redeem', true);
      },
      staff: function () { stop(); el.date.textContent = today(); show('done', true); },
      redeemClose: function () { toast(NOTE.redeemClose); },
      end: function () { toast(NOTE.end); },
      copy: function () {
        var done = function () { toast(NOTE.copy); }, fail = function () { toast(NOTE.copyFail); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('DEMO-EC-0000').then(done, fail); else fail();
      },
      login: function () { toast(NOTE.login); },
      ff: function () { if (state === 'redeem' && endAt - Date.now() > 10000) { endAt = Date.now() + 10000; tick(); toast('已快轉：剩 10 秒。'); } },
      reset: function () {
        stop(); clearTimeout(toastT); el.toast.textContent = '';
        var first = root.querySelector('input[name="' + id + '-c"]'); if (first) first.checked = true;
        channel = CHANNELS[0];
        show('list', false);
        toast('已重新開始。');
      }
    };

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b || !root.contains(b) || b.disabled) return;
      var f = act[b.getAttribute('data-act')];
      if (f) { e.preventDefault(); f(); }
    });
    // 方便鍵盤操作：在視窗內按 Esc 等同按右上角的關閉
    root.querySelector('.mpp-screen').addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || state === 'list') return;
      var x = views[state] && views[state].querySelector('.mpp-x');
      if (x) { e.preventDefault(); x.click(); }
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && state === 'redeem') tick(); });

    show('list', false);
  }

  function init() { document.querySelectorAll('[data-mpp]').forEach(mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
