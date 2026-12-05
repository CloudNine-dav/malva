(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var canHover = window.matchMedia('(hover: hover)');
  var canAnimate = 'animate' in Element.prototype;
  var EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  function initHeader() {
    var header = document.querySelector('[data-header]');
    if (!header) return;

    function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 4); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var burger = header.querySelector('.header__burger');
    var drawer = document.getElementById('menu-mobile');
    if (!burger || !drawer) return;

    function isOpen() { return burger.getAttribute('aria-expanded') === 'true'; }
    function setOpen(open, returnFocus) {
      burger.setAttribute('aria-expanded', String(open));
      header.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        var first = drawer.querySelector('a');
        setTimeout(function () { if (first) first.focus(); }, 60);
      } else if (returnFocus) {
        burger.focus();
      }
    }

    burger.addEventListener('click', function () { setOpen(!isOpen()); });
    each(header.querySelectorAll('[data-drawer-close]'), function (el) {
      el.addEventListener('click', function () { setOpen(false, true); });
    });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) setOpen(false, true);
    });
    drawer.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var items = drawer.querySelectorAll('a, button');
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.matchMedia('(min-width: 990px)').addEventListener('change', function (e) {
      if (e.matches && isOpen()) setOpen(false);
    });
  }

  var bag = (function () {
    var button = document.querySelector('[data-bag]');
    var badge = button && button.querySelector('.bag-count');
    var status = document.getElementById('bag-status');
    var count = 0;

    function fly(img) {
      if (!img || !button || !canAnimate || reduceMotion.matches) return Promise.resolve();
      var from = img.getBoundingClientRect();
      var to = button.getBoundingClientRect();
      if (!from.width) return Promise.resolve();

      var ghost = document.createElement('div');
      ghost.className = 'fly';
      ghost.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
      var x0 = from.left + from.width / 2 - 28;
      var y0 = from.top + from.height / 2 - 35;
      ghost.style.left = x0 + 'px';
      ghost.style.top = y0 + 'px';
      document.body.appendChild(ghost);

      var dx = to.left + to.width / 2 - (x0 + 28);
      var dy = to.top + to.height / 2 - (y0 + 35);
      var anim = ghost.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: 'translate(' + dx * 0.55 + 'px,' + (dy * 0.55 - 50) + 'px) scale(.7)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.18)', opacity: 0.4 }
      ], { duration: 700, easing: 'cubic-bezier(.45, 0, .2, 1)' });
      return anim.finished.then(function () { ghost.remove(); }, function () { ghost.remove(); });
    }

    function bump() {
      if (!badge) return;
      badge.hidden = false;
      badge.textContent = count;
      if (canAnimate && !reduceMotion.matches) {
        badge.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
          { duration: 380, easing: EASE_OUT }
        );
      }
    }

    function add(label, qty, img) {
      qty = qty || 1;
      count += qty;
      var total = count + (count === 1 ? ' item' : ' itens');
      if (button) button.setAttribute('aria-label', 'Sacola, ' + total);
      if (status) status.textContent = 'Na sacola: ' + label + '. Total: ' + total + '.';
      fly(img).then(bump);
    }

    return { add: add };
  })();

  function initProducts() {
    each(document.querySelectorAll('.swatches'), function (group) {
      group.addEventListener('click', function (e) {
        var chosen = e.target.closest('.swatch');
        if (!chosen) return;
        each(group.querySelectorAll('.swatch'), function (s) {
          s.setAttribute('aria-pressed', String(s === chosen));
        });
      });
    });

    each(document.querySelectorAll('.quick-add'), function (btn) {
      var card = btn.closest('.card');
      var label = btn.querySelector('.quick-add__label');
      var timer;
      btn.addEventListener('click', function () {
        var name = card.querySelector('.card__title').textContent.trim();
        var color = card.querySelector('.swatch[aria-pressed="true"]');
        var img = card.querySelector('.card__img');
        bag.add(name + (color ? ' (' + color.getAttribute('aria-label') + ')' : ''), 1, img);
        btn.classList.add('is-added');
        label.textContent = 'Na sacola';
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove('is-added');
          label.textContent = 'Adicionar';
        }, 1800);
      });
    });
  }

  function initLook() {
    var figure = document.querySelector('.look__figure');
    if (!figure) return;
    var spots = Array.prototype.slice.call(figure.querySelectorAll('.hotspot'));
    var open = null;
    var hideTimer;

    function cardOf(spot) { return document.getElementById(spot.getAttribute('aria-controls')); }

    function place(spot, card) {
      var fr = figure.getBoundingClientRect();
      var sr = spot.getBoundingClientRect();
      var cx = sr.left - fr.left + sr.width / 2;
      var cy = sr.top - fr.top + sr.height / 2;
      var cw = card.offsetWidth;
      var ch = card.offsetHeight;
      var left = cx + 24;
      if (left + cw > fr.width - 8) left = cx - 24 - cw;
      left = Math.max(8, Math.min(left, fr.width - cw - 8));
      var top = Math.max(8, Math.min(cy - ch / 2, fr.height - ch - 8));
      card.style.left = left + 'px';
      card.style.top = top + 'px';
    }

    function show(spot, pinned) {
      clearTimeout(hideTimer);
      if (open && open !== spot) hide(open);
      var card = cardOf(spot);
      spot.setAttribute('aria-expanded', 'true');
      if (pinned) spot.dataset.pinned = '1';
      card.hidden = false;
      place(spot, card);
      requestAnimationFrame(function () { card.classList.add('is-open'); });
      open = spot;
    }

    function hide(spot) {
      var card = cardOf(spot);
      spot.setAttribute('aria-expanded', 'false');
      delete spot.dataset.pinned;
      card.classList.remove('is-open');
      card.hidden = true;
      if (open === spot) open = null;
    }

    function scheduleHide(spot) {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        if (!spot.dataset.pinned) hide(spot);
      }, 180);
    }

    spots.forEach(function (spot) {
      var card = cardOf(spot);

      spot.addEventListener('click', function () {
        if (spot.getAttribute('aria-expanded') === 'true' && spot.dataset.pinned) hide(spot);
        else show(spot, true);
      });
      spot.addEventListener('mouseenter', function () {
        if (canHover.matches && !(open && open.dataset.pinned && open !== spot)) show(spot, false);
      });
      spot.addEventListener('mouseleave', function () { if (canHover.matches) scheduleHide(spot); });
      card.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
      card.addEventListener('mouseleave', function () { if (canHover.matches) scheduleHide(spot); });

      [spot, card].forEach(function (el) {
        el.addEventListener('focusout', function (e) {
          var next = e.relatedTarget;
          if (next && next !== spot && !card.contains(next)) hide(spot);
        });
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) {
        var spot = open;
        hide(spot);
        spot.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (open && !e.target.closest('.hotspot') && !e.target.closest('.spot-card')) hide(open);
    });
    window.addEventListener('resize', function () {
      if (open) place(open, cardOf(open));
    });

    each(document.querySelectorAll('.look__list li'), function (item) {
      var spot = figure.querySelector('.hotspot[data-piece="' + item.dataset.piece + '"]');
      if (!spot) return;
      function on() { spot.classList.add('is-linked'); }
      function off() { spot.classList.remove('is-linked'); }
      item.addEventListener('mouseenter', on);
      item.addEventListener('mouseleave', off);
      item.addEventListener('focusin', on);
      item.addEventListener('focusout', off);
    });

    document.addEventListener('click', function (e) {
      var single = e.target.closest('[data-add]');
      if (single) {
        var holder = single.closest('li, .spot-card');
        bag.add(single.dataset.add, 1, holder && holder.querySelector('img'));
        if (single.classList.contains('spot-card__add')) {
          single.textContent = 'Na sacola';
          setTimeout(function () { single.textContent = 'Adicionar à sacola'; }, 1800);
        }
        return;
      }
      var whole = e.target.closest('[data-add-look]');
      if (whole) {
        bag.add('look completo, 4 peças', 4, figure.querySelector('.look__photo'));
        whole.textContent = 'Look na sacola';
        setTimeout(function () { whole.textContent = 'Adicionar o look à sacola'; }, 2000);
      }
    });
  }

  function initReviews() {
    var track = document.getElementById('reviews-track');
    var buttons = document.querySelectorAll('.carousel-btn');
    if (!track || !buttons.length) return;

    function step() {
      var card = track.querySelector('.review');
      var gap = parseFloat(getComputedStyle(track).columnGap) || 12;
      return card ? card.offsetWidth + gap : track.clientWidth * 0.8;
    }

    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      buttons[0].disabled = track.scrollLeft <= 2;
      buttons[1].disabled = track.scrollLeft >= max;
    }

    each(buttons, function (btn) {
      btn.addEventListener('click', function () {
        track.scrollBy({
          left: step() * Number(btn.dataset.dir),
          behavior: reduceMotion.matches ? 'auto' : 'smooth'
        });
      });
    });

    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  var ICON_OK =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.5L16 9.5"/></svg>';
  var ICON_ERROR =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>';

  var CHANNELS = {
    email: {
      label: 'Seu e-mail',
      type: 'email',
      inputmode: 'email',
      autocomplete: 'email',
      placeholder: 'nome@email.com',
      empty: 'Digite seu e-mail para receber o cupom.',
      invalid: 'Confira o e-mail: ele precisa ter @ e um domínio, como nome@email.com.',
      ok: function (v) { return 'Pronto! O cupom de 10% vai para ' + v + '.'; },
      valid: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
    },
    whatsapp: {
      label: 'Seu WhatsApp com DDD',
      type: 'tel',
      inputmode: 'tel',
      autocomplete: 'tel-national',
      placeholder: '(11) 91234-5678',
      empty: 'Digite seu WhatsApp com DDD para receber o cupom.',
      invalid: 'Número incompleto. Use DDD + número, como (11) 91234-5678.',
      ok: function (v) { return 'Pronto! O cupom de 10% vai para o WhatsApp ' + v + '.'; },
      valid: function (v) { var d = v.replace(/\D/g, ''); return d.length === 10 || d.length === 11; }
    }
  };

  function formatPhone(value) {
    var d = value.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    var ddd = '(' + d.slice(0, 2) + ') ';
    var rest = d.slice(2);
    var cut = rest.length > 8 ? 5 : 4;
    return rest.length > cut ? ddd + rest.slice(0, cut) + '-' + rest.slice(cut) : ddd + rest;
  }

  function initClub() {
    var form = document.querySelector('.club__form');
    if (!form) return;
    var input = form.querySelector('.field__input');
    var label = form.querySelector('.field__label');
    var msg = document.getElementById('club-msg');
    var channel = 'email';

    function applyChannel(name) {
      var c = CHANNELS[name];
      channel = name;
      label.textContent = c.label;
      input.type = c.type;
      input.inputMode = c.inputmode;
      input.autocomplete = c.autocomplete;
      input.placeholder = c.placeholder;
    }

    function setMessage(text, type) {
      msg.classList.toggle('is-error', type === 'error');
      msg.classList.toggle('is-success', type === 'success');
      msg.textContent = '';
      if (!text) return;
      msg.insertAdjacentHTML('beforeend', type === 'success' ? ICON_OK : ICON_ERROR);
      var span = document.createElement('span');
      span.textContent = text; // valor digitado entra só como texto
      msg.appendChild(span);
    }

    form.addEventListener('change', function (e) {
      if (e.target.name !== 'channel') return;
      applyChannel(e.target.value);
      input.value = '';
      input.removeAttribute('aria-invalid');
      setMessage('', null);
    });

    input.addEventListener('input', function () {
      if (channel === 'whatsapp') input.value = formatPhone(input.value);
      if (input.getAttribute('aria-invalid') === 'true' && CHANNELS[channel].valid(input.value.trim())) {
        input.removeAttribute('aria-invalid');
        setMessage('', null);
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = CHANNELS[channel];
      var value = input.value.trim();
      var error = !value ? c.empty : (!c.valid(value) ? c.invalid : '');
      if (error) {
        input.setAttribute('aria-invalid', 'true');
        setMessage(error, 'error');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      setMessage(c.ok(value), 'success');
      form.reset();
      applyChannel('email');
    });
  }

  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      each(items, function (el) { el.classList.add('is-in'); });
      return;
    }
    each(items, function (el, i) { el.style.setProperty('--d', (i % 4) * 70 + 'ms'); });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    each(items, function (el) { observer.observe(el); });
  }

  initHeader();
  initProducts();
  initLook();
  initReviews();
  initClub();
  initReveal();
})();
