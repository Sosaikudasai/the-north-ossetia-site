/* Мобильное меню The North Ossetia.
   Открывается по кнопке-бургеру, закрывается по ссылке, Escape,
   клику вне меню и при переходе на десктопную ширину. */
(function () {
  'use strict';

  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileNav');
  if (!toggle || !menu) return;

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.hidden = !open;
  }

  function closeAndFocus() {
    if (menu.hidden) return;
    setOpen(false);
    toggle.focus();
  }

  toggle.addEventListener('click', function () {
    setOpen(menu.hidden);
  });

  menu.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a') : null;
    if (link) setOpen(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) closeAndFocus();
  });

  document.addEventListener('click', function (e) {
    if (menu.hidden) return;
    if (!menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });

  document.addEventListener('nos:cart-open', function () {
    if (!menu.hidden) setOpen(false);
  });

  document.addEventListener('nos:quick-open', function () {
    if (!menu.hidden) setOpen(false);
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth >= 1024 && !menu.hidden) setOpen(false);
  });
})();
