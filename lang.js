// Polski dla telefonów po polsku, inaczej angielski. Wybór zostaje w tej przeglądarce.
(function () {
  var pl = document.getElementById('l-pl'), en = document.getElementById('l-en');
  var titles = { en: document.title, pl: document.documentElement.getAttribute('data-title-pl') || 'Nivert i Nivertype · ekran główny i klawiatura na Androida' };
  function show(l, keep) {
    (l === 'pl' ? pl : en).checked = true;
    document.documentElement.lang = l;
    document.title = titles[l];
    if (keep) try { localStorage.setItem('lang', l); } catch (e) {}
  }
  var saved;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  show(saved === 'pl' || saved === 'en' ? saved : /^pl/i.test(navigator.language || '') ? 'pl' : 'en');
  pl.addEventListener('change', function () { show('pl', true); });
  en.addEventListener('change', function () { show('en', true); });
})();

// Menu przewija do sekcji, ale nie dopisuje jej nazwy do adresu.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function go(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: smooth && !calm.matches ? 'smooth' : 'auto' });
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(a.getAttribute('href').slice(1), true);
  });
  // Stary link z dopiskiem: przejdź do sekcji i wyczyść adres.
  window.addEventListener('load', function () {
    if (!location.hash) return;
    go(location.hash.slice(1), false);
    history.replaceState(null, '', location.pathname + location.search);
  });
})();
