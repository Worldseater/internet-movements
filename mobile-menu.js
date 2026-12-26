(() => {
  const nav = document.querySelector('.site-nav');
  const toggle = nav?.querySelector('.mobile-nav-toggle');
  const links = nav?.querySelector('#primary-nav-links');
  if (!toggle || !links) return;

  const mobile = window.matchMedia('(max-width: 600px)');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  function setOpen(open, restoreFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.toggleAttribute('data-menu-open', open);
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  nav.addEventListener('click', (event) => {
    if (isOpen() && event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (isOpen() && !nav.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) setOpen(false, true);
  });
  mobile.addEventListener('change', () => {
    const focused = document.activeElement;
    if (mobile.matches && links.contains(focused)) setOpen(false, true);
    else {
      setOpen(false);
      if (!mobile.matches && focused === toggle) links.querySelector('a')?.focus({ preventScroll: true });
    }
  });

  nav.setAttribute('data-mobile-menu', '');
})();