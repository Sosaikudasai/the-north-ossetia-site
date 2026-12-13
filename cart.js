/* Корзина The North Ossetia.
   Без зависимостей и сборщиков: товары читаются из карточек каталога (data-атрибуты),
   корзина хранится в localStorage, заказ уходит в Telegram готовым списком. */
(function () {
  'use strict';

  var KEY = 'nos-cart-v1';
  var TG_URL = 'https://t.me/the_NorthOssetia';

  /* ---------- каталог из разметки ---------- */

  var catalog = {};
  Array.prototype.forEach.call(document.querySelectorAll('[data-product]'), function (card) {
    catalog[card.getAttribute('data-id')] = {
      name: card.getAttribute('data-name') || '',
      price: parseInt(card.getAttribute('data-price'), 10) || 0,
      img: card.getAttribute('data-img') || '',
      sizes: (card.getAttribute('data-sizes') || '').split(',').filter(Boolean)
    };
  });

  /* ---------- состояние ---------- */

  var items = [];
  try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { items = []; }
  if (!Array.isArray(items)) items = [];
  items = items.filter(function (it) { return catalog[it.id] && it.qty > 0; });

  var drawer = document.getElementById('cart');
  var overlay = document.getElementById('cartOverlay');
  var list = document.getElementById('cartItems');
  var totalEl = document.getElementById('cartTotal');
  var countEl = document.getElementById('cartCount');
  var orderBtn = document.getElementById('cartOrder');
  var hintEl = document.getElementById('cartHint');
  var clearBtn = document.getElementById('cartClear');
  var copyBox = document.getElementById('cartCopy');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
  }

  function money(n) {
    return n.toLocaleString('ru-RU') + ' ₽';
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function sizeLabel(it) {
    var p = catalog[it.id];
    if (p.sizes.length === 1) return 'один размер';
    return it.size || '';
  }

  function total() {
    return items.reduce(function (sum, it) { return sum + catalog[it.id].price * it.qty; }, 0);
  }

  function count() {
    return items.reduce(function (sum, it) { return sum + it.qty; }, 0);
  }

  /* ---------- действия ---------- */

  function add(id) {
    var p = catalog[id];
    if (!p) return;
    var size = p.sizes.length === 1 ? p.sizes[0] : '';
    var found = null;
    items.forEach(function (it) { if (it.id === id && it.size === size) found = it; });
    if (found) found.qty += 1;
    else items.push({ id: id, size: size, qty: 1 });
    save();
    render();
    open();
  }

  function changeQty(index, delta) {
    var it = items[index];
    if (!it) return;
    it.qty += delta;
    if (it.qty <= 0) items.splice(index, 1);
    save();
    render();
  }

  function setSize(index, size) {
    var it = items[index];
    if (!it) return;
    // если такой товар с этим размером уже есть — объединяем
    var merge = null;
    items.forEach(function (other, i) {
      if (i !== index && other.id === it.id && other.size === size) merge = other;
    });
    if (merge) {
      merge.qty += it.qty;
      items.splice(index, 1);
    } else {
      it.size = size;
    }
    save();
    render();
  }

  function remove(index) {
    items.splice(index, 1);
    save();
    render();
  }

  /* ---------- отрисовка ---------- */

  function render() {
    var n = count();
    countEl.textContent = n;
    countEl.hidden = n === 0;

    if (!items.length) {
      list.innerHTML =
        '<div class="cart__empty">' +
        '<p>Корзина пуста.<br>Добавьте вещи из каталога — соберём заказ и отправим в Telegram.</p>' +
        '<a class="btn btn--khaki btn--sm" href="#catalog" data-close>Перейти в каталог</a>' +
        '</div>';
    } else {
      list.innerHTML = items.map(function (it, i) {
        var p = catalog[it.id];
        var options = '';
        if (p.sizes.length === 1) {
          options = '<option value="' + esc(p.sizes[0]) + '" selected>Один размер</option>';
        } else {
          options = '<option value=""' + (it.size ? '' : ' selected') + ' disabled>Размер</option>' +
            p.sizes.map(function (s) {
              return '<option value="' + esc(s) + '"' + (it.size === s ? ' selected' : '') + '>' + esc(s) + '</option>';
            }).join('');
        }
        return '' +
          '<div class="cart-line">' +
          '<img src="' + esc(p.img) + '" alt="" />' +
          '<div class="cart-line__body">' +
          '<p class="cart-line__name">' + esc(p.name) + '</p>' +
          '<div class="cart-line__meta">' +
          '<select data-size="' + i + '" aria-label="Размер: ' + esc(p.name) + '">' + options + '</select>' +
          '<span class="qty">' +
          '<button type="button" data-dec="' + i + '" aria-label="Меньше">−</button>' +
          '<span>' + it.qty + '</span>' +
          '<button type="button" data-inc="' + i + '" aria-label="Больше">+</button>' +
          '</span>' +
          '<span class="cart-line__sum">' + money(p.price * it.qty) + '</span>' +
          '</div>' +
          '<button type="button" class="cart-line__remove" data-remove="' + i + '">Убрать</button>' +
          '</div>' +
          '</div>';
      }).join('');
    }

    totalEl.textContent = money(total());

    var needSize = items.some(function (it) {
      return catalog[it.id].sizes.length > 1 && !it.size;
    });
    orderBtn.disabled = !items.length || needSize;
    hintEl.textContent = !items.length
      ? 'Добавьте товары из каталога.'
      : needSize
        ? 'Выберите размер у каждой вещи — и отправляйте заказ.'
        : 'Нажмём — скопируем заказ и откроем чат Telegram. Останется вставить сообщение.';
    clearBtn.hidden = !items.length;
    copyBox.hidden = true;
  }

  /* ---------- открытие / закрытие ---------- */

  function open() {
    drawer.classList.add('is-open');
    overlay.classList.add('is-open');
    document.body.classList.add('cart-open');
    drawer.setAttribute('aria-hidden', 'false');
  }

  function close() {
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-open');
    document.body.classList.remove('cart-open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 4500);
  }

  /* ---------- заказ в Telegram ---------- */

  function orderText() {
    var lines = items.map(function (it, i) {
      var p = catalog[it.id];
      return (i + 1) + '. ' + p.name + ' — ' + sizeLabel(it) + ' × ' + it.qty + ' — ' + money(p.price * it.qty);
    });
    return 'Здравствуйте! Заказ с сайта The North Ossetia:\n' +
      lines.join('\n') +
      '\nИтого: ' + money(total()) +
      '\nПодскажите наличие и доставку.';
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function order() {
    if (!items.length) return;
    var text = orderText();
    copyText(text).then(function (ok) {
      window.open(TG_URL, '_blank', 'noopener');
      if (ok) {
        showToast('Заказ скопирован — вставьте его в чат Telegram (Ctrl+V)');
      } else {
        copyBox.value = text;
        copyBox.hidden = false;
        copyBox.select();
        showToast('Скопируйте заказ из поля ниже и отправьте в чат');
      }
    });
  }

  /* ---------- события ---------- */

  document.addEventListener('click', function (e) {
    var t = e.target;
    var addBtn = t.closest ? t.closest('[data-add]') : null;
    if (addBtn) { add(addBtn.getAttribute('data-add')); return; }

    if (t.closest && t.closest('#cartToggle')) { open(); return; }
    if (t.closest && t.closest('#cartClose')) { close(); return; }
    if (t === overlay) { close(); return; }
    if (t.closest && t.closest('[data-close]')) { close(); return; }
    if (t.closest && t.closest('#cartClear')) { items = []; save(); render(); return; }
    if (t.closest && t.closest('#cartOrder')) { order(); return; }

    var inc = t.closest ? t.closest('[data-inc]') : null;
    if (inc) { changeQty(+inc.getAttribute('data-inc'), 1); return; }
    var dec = t.closest ? t.closest('[data-dec]') : null;
    if (dec) { changeQty(+dec.getAttribute('data-dec'), -1); return; }
    var rem = t.closest ? t.closest('[data-remove]') : null;
    if (rem) { remove(+rem.getAttribute('data-remove')); return; }
  });

  document.addEventListener('change', function (e) {
    var sel = e.target;
    if (sel.matches && sel.matches('select[data-size]')) {
      setSize(+sel.getAttribute('data-size'), sel.value);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  render();
})();
