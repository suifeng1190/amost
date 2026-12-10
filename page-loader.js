(() => {
  const root = document.documentElement;
  let timer;
  let observer;
  let outgoing = false;

  function hide() {
    clearTimeout(timer);
    observer?.disconnect();
    observer = undefined;
    outgoing = false;
    root.classList.remove('withwind-loading');
    delete root.dataset.loadingReason;
  }

  function show() {
    outgoing = true;
    root.dataset.loadingReason = 'navigation';
    root.classList.add('withwind-loading');
    clearTimeout(timer);
    timer = setTimeout(hide, 7500);
  }

  window.WithwindLoader = { show, ready: hide, cancel: hide };

  function checkReady() {
    if (outgoing) return;
    const selector = document.body?.dataset.loadingReady;
    if ((selector ? document.querySelector(selector) : document.readyState !== 'loading') || document.querySelector('.load-error')) hide();
  }

  if (root.classList.contains('withwind-loading')) {
    timer = setTimeout(hide, 7500);
    observer = new MutationObserver(checkReady);
    observer.observe(root, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', checkReady, { once: true });
    checkReady();
  }

  function isSitePage(url) {
    return url.origin === location.origin && (url.pathname.endsWith('/') || url.pathname.endsWith('.html'));
  }

  if (window.navigation) {
    window.navigation.addEventListener('navigate', event => {
      if (event.destination.sameDocument || event.downloadRequest != null || event.formData) return;
      if (!isSitePage(new URL(event.destination.url))) return;
      show();
      event.signal.addEventListener('abort', () => {
        if (window.navigation.transition == null) hide();
      }, { once: true });
    });
    window.navigation.addEventListener('navigateerror', hide);
  } else {
    window.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const url = new URL(link.href);
      if (!isSitePage(url) || (url.pathname === location.pathname && url.search === location.search)) return;
      show();
    });
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) hide();
  });
})();
