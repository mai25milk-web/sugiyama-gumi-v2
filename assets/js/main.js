/* 有限会社 杉山組 — 全ページ共通のJS（外部ライブラリなし）
   ・<head> の中で documentElement に .js を付けている。JS が動かないときは .js が付かず、文字は最初から見える
   ・「動きを減らす」設定では、登場・視差・帯の流れをすべて止める（CSS 側でも animation/transition を止めている） */
(function () {
  var d = document, html = d.documentElement;
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 下書きの帯（<html data-stage="draft"> のときだけ。公開前の確認用） ---------- */
  if (html.getAttribute('data-stage') === 'draft') {
    var kari = d.querySelectorAll('.kari, .karif').length;
    var tbc = d.querySelectorAll('.tbc, .tbcf').length;
    var bar = d.createElement('div');
    bar.className = 'draftbar';
    bar.textContent = '下書き：「仮」の情報 ' + kari + ' か所（本物の値に差し替えるまで公開しない）' + (tbc ? '／要確認 ' + tbc + ' か所' : '');
    d.body.insertBefore(bar, d.body.firstChild);
  }

  /* ---------- ドロワー（ハンバーガーメニュー） ---------- */
  var mb = d.querySelector('.js-menu'), dr = d.getElementById('drawer');
  if (mb && dr) {
    var closeBtn = dr.querySelector('.js-drawer-close');
    var openDrawer = function () {
      dr.classList.add('is-open'); dr.removeAttribute('aria-hidden'); html.classList.add('is-locked');
      mb.setAttribute('aria-expanded', 'true');
      if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 30);
    };
    var closeDrawer = function () {
      dr.classList.remove('is-open'); dr.setAttribute('aria-hidden', 'true'); html.classList.remove('is-locked');
      mb.setAttribute('aria-expanded', 'false'); mb.focus();
    };
    mb.addEventListener('click', openDrawer);
    dr.addEventListener('click', function (e) {
      if (e.target.closest('.js-drawer-close') || e.target.classList.contains('drawer__bg')) closeDrawer();
      else if (e.target.closest('a')) { dr.classList.remove('is-open'); dr.setAttribute('aria-hidden', 'true'); html.classList.remove('is-locked'); mb.setAttribute('aria-expanded', 'false'); }
    });
    d.addEventListener('keydown', function (e) {
      if (!dr.classList.contains('is-open')) return;
      if (e.key === 'Escape') { closeDrawer(); return; }
      if (e.key === 'Tab') { // ドロワーの中だけをフォーカスが回る
        var f = dr.querySelectorAll('a[href], button'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180 && dr.classList.contains('is-open')) closeDrawer(); });
  }

  /* ---------- 登場（/a/ と同じ：画面に入ったら1回だけ出す。浮かぶ部材はポンと出てから浮かぶ） ---------- */
  d.querySelectorAll('[data-stagger]').forEach(function (g) {
    var step = parseFloat(g.getAttribute('data-stagger')) || 0.08, i = 0;
    Array.prototype.forEach.call(g.children, function (c) {
      if (!c.classList.contains('reveal')) return;
      c.style.setProperty('--d', (Math.min(i, 3) * step) + 's'); i++; // 5枚目以降は同時
    });
  });
  d.querySelectorAll('.orn').forEach(function (el) { if (!el.closest('.fv')) el.classList.add('rv-pop'); });
  var els = d.querySelectorAll('.reveal, .rv, .rv-lines, .orn.rv-pop');
  if (rm || !('IntersectionObserver' in window)) {
    els.forEach(function (e) { e.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; e.target.classList.add('is-in'); io.unobserve(e.target); });
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }
  // 読み込み時：額 → 雲・部材 → キャッチの順に出す（/a/）
  var loaded = function () { d.body.classList.add('is-loaded'); };
  requestAnimationFrame(loaded); setTimeout(loaded, 60); // タブが裏にあって描画が止まっていても、文字が隠れたままにならないように
  window.SGM_READY = true; // <head> の保険（3秒後に .js を外す）を止める合図

  /* ---------- フォーム（見た目と入力チェックまで。送信先はまだ無い） ---------- */
  try { // フォームで何か起きても、ほかの処理（本文の表示）は止めない
  var entry = d.querySelector('.js-entry');
  if (entry) {
    initEntryType(entry);
    initForm(entry, entryRules(entry), {
      label: 'この内容で杉山組に送る', sending: '送信しています。そのままお待ちください。', requiredMark: '要入力',
      summary: function () { return '入力内容に確認が必要な項目があります。「要入力」と出ている項目を確かめてください。'; }
      // 送信できなかったときの文（送信先が決まったら使う）：
      // 送信できませんでした。もう一度お試しください。続くときは、電話（0547-35-0477）でご連絡ください。
    });
  }
  // 完了ページ：ご用件（?type=）で文を切り替える
  var byType = d.querySelectorAll('.js-by-type');
  if (byType.length) {
    var t = (location.search.match(/[?&]type=(apply|visit|question)/) || [])[1] || 'apply';
    byType.forEach(function (el) { el.hidden = el.getAttribute('data-type') !== t; });
  }
  var contact = d.querySelector('.js-contact');
  if (contact) initContactType(contact);
  if (contact) initForm(contact, contactRules(contact), {
    label: 'この内容で送信する', sending: '送信しています。そのままお待ちください。', requiredMark: '要入力',
    summary: function () { return '入力内容に確認が必要な項目があります。「要入力」と出ている項目をご確認ください。'; }
    // 送信できなかったときの文（送信先が決まったら使う）：
    // 送信できませんでした。通信の状態をご確認のうえ、もう一度お試しください。続く場合は、お電話（0547-35-0477）でご連絡ください。
  });
  } catch (err) { if (window.console) console.error(err); }

  /* ---------- ヘッダーの背景・FV の額がスクロールで外へはける（/a/） ---------- */
  var hd = d.querySelector('.hd'), stage = d.querySelector('.fv__stage'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    if (hd) hd.classList.toggle('is-scrolled', y > 40);
    if (!rm && stage) {
      var p = Math.min(1, Math.max(0, y / (stage.offsetHeight * 0.7)));
      stage.style.setProperty('--p', p.toFixed(3));
      d.body.classList.toggle('is-p', p > 0);
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- SAFETY FIRST. の帯は画面の外では止める（/a/） ---------- */
  if ('IntersectionObserver' in window) {
    d.querySelectorAll('.mq').forEach(function (mq) {
      new IntersectionObserver(function (es) { mq.classList.toggle('is-off', !es[0].isIntersecting); }).observe(mq);
    });
  }

  /* ================================================================
     入力チェックのルール。各ルールは { msg: 表示する文, empty: 空欄のエラーか } を返す（問題なければ msg は ''）
     ================================================================ */
  function val(f, name) { var i = f.querySelector('[name="' + name + '"]'); return i ? i.value : ''; }
  function checked(f, name) { return !!f.querySelector('[name="' + name + '"]:checked'); }
  function ok() { return { msg: '' }; }
  function empty(m) { return { msg: m, empty: true }; }
  function bad(m) { return { msg: m }; }
  function telRule(f, emptyMsg, badMsg) {
    var v = toHalf(val(f, 'tel')).replace(/[\s\-‐－―ー()（）]/g, '');
    if (!v) return empty(emptyMsg);
    return /^0\d{9,10}$/.test(v) ? ok() : bad(badMsg);
  }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

// 採用エントリー：必須5項目（ご用件・お名前・年齢・電話番号・連絡の方法）＋同意。文言は 04b E2 のとおり
function entryRules(f) {
  return {
    type: function () { return checked(f, 'type') ? ok() : empty('ご用件を1つ選んでください。'); },
    name: function () { return val(f, 'name').trim() ? ok() : empty('お名前を入力してください。'); },
    age: function () {
      var v = toHalf(val(f, 'age')).trim();
      if (!v) return empty('年齢を数字で入力してください。');
      return /^\d{1,2}$/.test(v) ? ok() : bad('年齢を数字で入力してください。');
    },
    tel: function () { return telRule(f, '電話番号を入力してください。', '電話番号は数字で入力してください。ハイフンはあってもなくても大丈夫です。'); },
    contact: function () { return checked(f, 'contact') ? ok() : empty('連絡の方法を1つ選んでください。'); },
    email: function () {
      var v = val(f, 'email').trim();
      if (!v) return ok(); // 任意
      return emailOk(v) ? ok() : bad('メールアドレスの形が正しくありません。「@」の前後をご確認ください。');
    },
    consent: function () { return checked(f, 'consent') ? ok() : empty('個人情報の取り扱いをご確認のうえ、チェックを入れてください。'); }
  };
}

  // 工事のご依頼フォーム：必須4項目（お名前・電話番号・ご依頼の種類・現場の所在地）＋同意。文言は 04-copy Q2 のとおり
  function contactRules(f) {
    var isWork = function () { var c = f.querySelector('[name="type"]:checked'); return !c || c.value === 'work'; };
    return {
      type: function () { return checked(f, 'type') ? ok() : empty('ご用件を1つ選んでください。'); },
      name: function () { return val(f, 'name').trim() ? ok() : empty('お名前を入力してください。'); },
      tel: function () { return telRule(f, '電話番号を入力してください。', '電話番号は数字で入力してください。ハイフンはあってもなくても大丈夫です。'); },
      email: function () {
        var v = val(f, 'email').trim(), wantMail = (f.querySelector('[name="contact"]:checked') || {}).value === 'メール';
        if (!v) return wantMail ? empty('メールでの連絡をご希望の場合は、メールアドレスを入力してください。') : ok();
        return emailOk(v) ? ok() : bad('メールアドレスの形が正しくありません。「@」の前後をご確認ください。');
      },
      kind: function () { if (!isWork()) return ok(); return checked(f, 'kind') ? ok() : empty('ご依頼の種類を1つ以上選んでください。'); },
      site: function () { if (!isWork()) return ok(); return val(f, 'site').trim() ? ok() : empty('現場の市町名を入力してください。決まっていない場合は「未定」と入力してください。'); },
      consent: function () { return checked(f, 'consent') ? ok() : empty('個人情報の取り扱いをご確認のうえ、チェックを入れてください。'); }
    };
  }

  function initForm(f, rules, opt) {
    f.noValidate = true; // JS が動くときは自前のエラー表示を使う（動かないときはブラウザの required が効く）
    var btn = f.querySelector('.js-submit'), label = btn.querySelector('.js-submit-label');
    var consent = f.querySelector('[name="consent"]'), summary = f.querySelector('.form__summary');
    var sending = false;

    // 同意するまでは送信ボタンを「無効」の見た目にする（押すとエラーで理由を出す）
    function syncBtn() { btn.setAttribute('aria-disabled', consent.checked ? 'false' : 'true'); }
    consent.addEventListener('change', syncBtn); syncBtn();

    function fieldOf(name) { return f.querySelector('[data-field="' + name + '"]'); }
    function check(name) {
      var field = fieldOf(name); if (!field) return true;
      var r = rules[name](), err = field.querySelector('.err');
      field.classList.toggle('is-error', !!r.msg);
      if (err) {
        err.textContent = '';
        if (r.msg && r.empty && opt.requiredMark) {
          var b = d.createElement('span'); b.className = 'err__tag'; b.textContent = opt.requiredMark; err.appendChild(b);
        }
        err.appendChild(d.createTextNode(r.msg));
      }
      f.querySelectorAll('[name="' + name + '"]').forEach(function (i) {
        if (r.msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
      });
      return !r.msg;
    }

    // 入力を終えた欄から順に確かめる（打っている途中では出さない）
    Object.keys(rules).forEach(function (name) {
      f.querySelectorAll('[name="' + name + '"]').forEach(function (i) {
        var isChoice = (i.type === 'radio' || i.type === 'checkbox');
        i.addEventListener(isChoice ? 'change' : 'blur', function () {
          if (isChoice || i.value || fieldOf(name).classList.contains('is-error')) check(name);
        });
        if (!isChoice) i.addEventListener('input', function () { if (fieldOf(name).classList.contains('is-error')) check(name); });
      });
    });
    // 連絡方法を変えたら、メール欄の必須の状態も確かめ直す
    f.querySelectorAll('[name="contact"]').forEach(function (i) {
      i.addEventListener('change', function () { if (rules.email && fieldOf('email') && fieldOf('email').classList.contains('is-error')) check('email'); });
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return; // 二重送信防止
      var firstBad = null;
      Object.keys(rules).forEach(function (name) {
        if (!check(name) && !firstBad) firstBad = fieldOf(name);
      });
      if (firstBad) {
        summary.textContent = opt.summary(f.querySelectorAll('.field.is-error').length);
        summary.classList.add('is-shown');
        var target = firstBad.querySelector('input, textarea, select');
        firstBad.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' });
        if (target) setTimeout(function () { target.focus({ preventScroll: true }); }, rm ? 0 : 350);
        return;
      }
      summary.classList.remove('is-shown');
      sending = true;
      btn.disabled = true;
      label.textContent = opt.sending;
      // [要確認: フォームの送信先（メール送信の仕組み）]
      // 送信先が決まるまでは、どこにも送らずに完了ページへ移動する（仮の動き）。
      // 送信先が決まったら、ここで fetch などで送り、成功したときだけ完了ページへ移動する。
      var tp = f.querySelector('[name="type"]:checked');
      setTimeout(function () { window.location.href = f.getAttribute('data-thanks') + (tp ? '?type=' + tp.value : ''); }, 400);
    });

    // 戻るボタンで戻ってきたときに、送信中のまま固まらないようにする
    window.addEventListener('pageshow', function () {
      sending = false; btn.disabled = false; label.textContent = opt.label; syncBtn();
    });
  }

// ご用件：?type=visit / ?type=question で選んだ状態にする。見学の希望日は「職場見学をしたい」のときだけ出す。送信ボタンの上の1行を切り替える
function initEntryType(f) {
  var lines = {
    apply: '送ると、杉山組から面接の日を決める連絡が届きます。',
    visit: '送ると、杉山組から見学の日を決める連絡が届きます。'
  };
  var m = location.search.match(/[?&]type=(visit|question|apply)/);
  if (m) { var r = f.querySelector('[name="type"][value="' + m[1] + '"]'); if (r) r.checked = true; }
  var visitOnly = f.querySelectorAll('.js-visit-only'), line = f.querySelector('.js-type-line');
  function sync() {
    var c = f.querySelector('[name="type"]:checked'), v = c ? c.value : '';
    visitOnly.forEach(function (el) { el.hidden = v !== 'visit'; });
    if (line) { line.hidden = !v; line.textContent = v ? lines[v] : ''; }
  }
  f.querySelectorAll('[name="type"]').forEach(function (i) { i.addEventListener('change', sync); });
  sync();
}

// お問い合わせのご用件：?type=recruit などで選んだ状態にする。「工事のご依頼」以外では工事の項目を隠す
function initContactType(f) {
  var m = location.search.match(/[?&]type=(work|recruit|other)/);
  if (m) { var r = f.querySelector('[name="type"][value="' + m[1] + '"]'); if (r) r.checked = true; }
  var only = f.querySelectorAll('.js-work-only');
  function sync() {
    var c = f.querySelector('[name="type"]:checked'), work = !c || c.value === 'work';
    only.forEach(function (el) {
      el.hidden = !work;
      if (!work) { el.classList.remove('is-error'); var e = el.querySelector('.err'); if (e) e.textContent = ''; }
    });
  }
  f.querySelectorAll('[name="type"]').forEach(function (i) { i.addEventListener('change', sync); });
  sync();
}

  function toHalf(s) { return s.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }); }
})();

/* 2026-12-09p スマホだけ：data-fold の要素に「続きを読む」ボタンを付ける */
(function () {
  var els = document.querySelectorAll('[data-fold]');
  els.forEach(function (el) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fold-btn'; b.setAttribute('aria-expanded', 'false');
    var label = el.getAttribute('data-fold') || '続きを読む';
    b.textContent = label;
    b.addEventListener('click', function () {
      var open = el.classList.toggle('is-open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? '閉じる' : label;
    });
    el.insertAdjacentElement('afterend', b);
  });
})();

/* 2026-12-09q トップの最初のボタンが画面に残っている間は、画面下の固定ボタンを隠す */
(function () {
  var c = document.querySelector('.fv--top .choices'); if (!c) return;
  var tick = false;
  function upd() { tick = false; document.body.classList.toggle('fixbar-off', c.getBoundingClientRect().bottom > 0); }
  window.addEventListener("scroll", upd, { passive: true });
  window.addEventListener('resize', upd);
  upd();
})();
