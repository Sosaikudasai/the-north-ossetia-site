/* Быстрый просмотр товара The North Ossetia.
   Открывается по клику на карточку или фото, показывает большое изображение,
   описание, цену, выбор цвета/размера/количества. На телефоне — шторка снизу,
   на ПК — модальное окно по центру. */
(function () {
  'use strict';

  var overlay = document.getElementById('quickOverlay');
  var modal = document.getElementById('quickView');
  if (!overlay || !modal) return;

  var closeBtn = document.getElementById('quickClose');
  var stageEl = document.getElementById('quickStage');
  var imgEl = document.getElementById('quickImg');
  var prevBtn = document.getElementById('quickPrev');
  var nextBtn = document.getElementById('quickNext');
  var thumbsEl = document.getElementById('quickThumbs');
  var tagEl = document.getElementById('quickTag');
  var titleEl = document.getElementById('quickTitle');
  var descEl = document.getElementById('quickDesc');
  var priceEl = document.getElementById('quickPrice');
  var colorsWrap = document.getElementById('quickColorsWrap');
  var colorsEl = document.getElementById('quickColors');
  var colorNameEl = document.getElementById('quickColorName');
  var sizesEl = document.getElementById('quickSizes');
  var qtyEl = document.getElementById('quickQty');
  var addBtn = document.getElementById('quickAdd');
  var lastFocus = null;
  var current = null;
  var selectedColor = '';
  var selectedSize = '';
  var qty = 1;
  var imageIndex = 0;

  function catalog() {
    return (window.NOSCart && window.NOSCart.catalog) || {};
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function money(n) {
    return n.toLocaleString('ru-RU') + ' ₽';
  }

  function isOpen() {
    return modal.classList.contains('is-open');
  }

  function focusClose() {
    if (!closeBtn) return;
    try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); }
  }

  function variantOf(p) {
    if (!p || !p.colors || !p.colors.length) return null;
    var found = null;
    p.colors.forEach(function (c) { if (c.id === selectedColor) found = c; });
    return found || p.colors[0];
  }

  function imagesFor(p) {
    var v = variantOf(p);
    if (v && v.images && v.images.length) return v.images;
    if (p.images && p.images.length) return p.images;
    return p.img ? [p.img] : [];
  }

  function priceFor(p) {
    var v = variantOf(p);
    return v && v.price ? v.price : p.price;
  }

  function thumbSrc(src) {
    return src.indexOf('images/') === 0 ? 'images/thumbs/' + src.slice(7) : src;
  }

  function renderImages(p) {
    var images = imagesFor(p);
    var hasImage = images.length && images[0];
    imgEl.hidden = !hasImage;
    if (!hasImage) { thumbsEl.hidden = true; thumbsEl.innerHTML = ''; return; }
    imageIndex = Math.max(0, Math.min(imageIndex, images.length - 1));
    imgEl.src = images[imageIndex];
    imgEl.alt = p.name + (variantOf(p) ? ', ' + variantOf(p).name.toLowerCase() : '');
    var multi = images.length > 1;
    if (prevBtn) prevBtn.hidden = !multi;
    if (nextBtn) nextBtn.hidden = !multi;
    if (multi) {
      thumbsEl.hidden = false;
      thumbsEl.innerHTML = images.map(function (src, i) {
        return '<button type="button" class="quick__thumb' + (i === imageIndex ? ' is-active' : '') +
          '" data-quick-img="' + i + '" aria-label="Фото ' + (i + 1) + ' из ' + images.length +
          '" aria-pressed="' + (i === imageIndex ? 'true' : 'false') + '">' +
          '<img src="' + esc(thumbSrc(src)) + '" alt="" width="180" height="270" loading="lazy" decoding="async" />' +
          '</button>';
      }).join('');
    } else {
      thumbsEl.hidden = true;
      thumbsEl.innerHTML = '';
    }
  }

  function stepImage(delta) {
    var p = catalog()[current];
    if (!p) return;
    var imgs = imagesFor(p);
    if (imgs.length < 2) return;
    imageIndex = (imageIndex + delta + imgs.length) % imgs.length;
    renderImages(p);
  }

  function renderColors(p) {
    if (!p.colors || p.colors.length < 2) {
      colorsWrap.hidden = true;
      colorsEl.innerHTML = '';
      colorNameEl.textContent = '';
      return;
    }
    var v = variantOf(p);
    colorsWrap.hidden = false;
    colorNameEl.textContent = v ? v.name.toLowerCase() : '';
    colorsEl.innerHTML = p.colors.map(function (c) {
      return '<button type="button" class="quick__color" data-quick-color="' + esc(c.id) +
        '" aria-pressed="' + (c.id === selectedColor ? 'true' : 'false') + '">' +
        '<span class="quick__swatch" style="background:' + esc(c.hex) + '"></span>' +
        '<span>' + esc(c.name) + '</span></button>';
    }).join('');
  }

  function renderSizes(p) {
    sizesEl.innerHTML = p.sizes.map(function (s) {
      var label = p.sizes.length === 1 ? 'Один размер' : s;
      return '<button type="button" class="quick__size" data-quick-size="' + esc(s) +
        '" aria-pressed="' + (selectedSize === s ? 'true' : 'false') + '">' + esc(label) + '</button>';
    }).join('');
  }

  function updatePrice() {
    var p = catalog()[current];
    if (!p) return;
    priceEl.innerHTML = priceFor(p).toLocaleString('ru-RU') + ' <small>₽</small>';
  }

  function updateAddButton() {
    var p = catalog()[current];
    if (!p) return;
    var needSize = p.sizes.length > 1 && !selectedSize;
    addBtn.disabled = needSize;
    addBtn.textContent = needSize ? 'Выберите размер' : 'В корзину — ' + money(priceFor(p) * qty);
  }

  function updateTitle(p) {
    var v = variantOf(p);
    titleEl.textContent = p.name + (v && v.name ? ', ' + v.name.toLowerCase() : '');
  }

  function applyVariant(p) {
    updateTitle(p);
    updatePrice();
    renderImages(p);
    updateAddButton();
  }

  function changeQty(delta) {
    qty = Math.max(1, Math.min(99, qty + delta));
    qtyEl.textContent = qty;
    updateAddButton();
  }

  function openQuick(id, trigger) {
    var p = catalog()[id];
    if (!p) return;
    if (window.NOSCart && window.NOSCart.isOpen && window.NOSCart.isOpen()) {
      window.NOSCart.close();
    }

    current = id;
    selectedColor = p.colors && p.colors.length ? p.colors[0].id : '';
    selectedSize = p.sizes.length === 1 ? p.sizes[0] : '';
    qty = 1;
    imageIndex = 0;
    lastFocus = trigger || document.activeElement;

    descEl.textContent = p.desc || '';
    tagEl.hidden = !p.tag;
    tagEl.textContent = p.tag || '';
    qtyEl.textContent = qty;
    renderColors(p);
    renderSizes(p);
    applyVariant(p);

    document.dispatchEvent(new Event('nos:quick-open'));
    overlay.classList.add('is-open');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modal.inert = false;
    document.body.classList.add('quick-open');
    var scroller = modal.querySelector('.quick__scroll');
    if (scroller) scroller.scrollTop = 0;
    window.requestAnimationFrame(focusClose);
  }

  function close(restoreFocus) {
    if (!isOpen()) return;
    overlay.classList.remove('is-open');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.inert = true;
    document.body.classList.remove('quick-open');
    if (restoreFocus !== false && lastFocus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
    }
    lastFocus = null;
  }

  function addToCart() {
    var p = catalog()[current];
    if (!p) return;
    if (p.sizes.length > 1 && !selectedSize) return;
    var id = current;
    var size = selectedSize;
    var color = selectedColor;
    var count = qty;
    var trigger = lastFocus;
    close(false);
    if (trigger && document.contains(trigger)) {
      try { trigger.focus({ preventScroll: true }); } catch (e) {}
    }
    if (window.NOSCart) window.NOSCart.add(id, size, count, color);
  }

  function focusables() {
    return Array.prototype.filter.call(
      modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return !el.hidden && el.getClientRects().length > 0; }
    );
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    var quickBtn = t.closest ? t.closest('[data-quick]') : null;
    if (quickBtn) {
      e.preventDefault();
      openQuick(quickBtn.getAttribute('data-quick'), quickBtn);
      return;
    }

    if (t === overlay) { close(); return; }
    if (t.closest && t.closest('#quickClose')) { close(); return; }
    if (!isOpen()) return;

    if (t.closest && t.closest('#quickPrev')) { stepImage(-1); return; }
    if (t.closest && t.closest('#quickNext')) { stepImage(1); return; }

    var colorBtn = t.closest ? t.closest('[data-quick-color]') : null;
    if (colorBtn) {
      selectedColor = colorBtn.getAttribute('data-quick-color');
      imageIndex = 0;
      var cp = catalog()[current];
      if (cp) { renderColors(cp); applyVariant(cp); }
      return;
    }

    var sizeBtn = t.closest ? t.closest('[data-quick-size]') : null;
    if (sizeBtn) {
      selectedSize = sizeBtn.getAttribute('data-quick-size');
      Array.prototype.forEach.call(sizesEl.querySelectorAll('[data-quick-size]'), function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-quick-size') === selectedSize ? 'true' : 'false');
      });
      updateAddButton();
      return;
    }

    var thumb = t.closest ? t.closest('[data-quick-img]') : null;
    if (thumb) {
      var p = catalog()[current];
      if (p) {
        imageIndex = parseInt(thumb.getAttribute('data-quick-img'), 10) || 0;
        renderImages(p);
      }
      return;
    }

    if (t.closest && t.closest('#quickDec')) { changeQty(-1); return; }
    if (t.closest && t.closest('#quickInc')) { changeQty(1); return; }
    if (t.closest && t.closest('#quickAdd')) { addToCart(); return; }
  });

  // клик по карточке (кроме кнопок и ссылок) тоже открывает быстрый просмотр
  document.addEventListener('click', function (e) {
    if (isOpen()) return;
    var t = e.target;
    if (t.closest && t.closest('button, a, input, select, textarea')) return;
    var card = t.closest ? t.closest('[data-product]') : null;
    if (!card) return;
    openQuick(card.getAttribute('data-id'), card.querySelector('[data-quick]') || card);
  });

  document.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var p = catalog()[current];
      var imgs = p ? imagesFor(p) : [];
      if (imgs.length > 1) {
        e.preventDefault();
        stepImage(e.key === 'ArrowRight' ? 1 : -1);
      }
      return;
    }
    if (e.key !== 'Tab') return;
    var f = focusables();
    if (!f.length) return;
    var first = f[0];
    var last = f[f.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !modal.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || !modal.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  });

  // свайп по фото на телефоне
  var touchX = null;
  if (stageEl) {
    stageEl.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) touchX = e.touches[0].clientX;
    }, { passive: true });
    stageEl.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) stepImage(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  window.NOSQuick = { open: openQuick, close: close, isOpen: isOpen };
})();
