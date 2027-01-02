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

// Instrukcja przeniosła się na własną stronę, a stare linki dalej mają działać.
if (!document.getElementById('instalacja') && /^#(instalacja|krok2|blokada)$/.test(location.hash)) location.replace('instalacja.html' + (location.hash === '#instalacja' ? '' : location.hash));

// Motyw: jak w telefonie. Wybór przyciskiem zostaje w przeglądarce, a powrót do motywu telefonu go kasuje.
(function () {
  var root = document.documentElement, system = window.matchMedia('(prefers-color-scheme: dark)'), b = document.getElementById('theme'), bar = document.querySelector('meta[name=theme-color]');
  function saved() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  function own() { return system.matches ? 'dark' : 'light'; }
  function show(t) { root.dataset.theme = t; if (bar) bar.content = t === 'dark' ? '#000000' : '#ffffff'; }
  if (!b) return;
  show(saved() || own());
  system.addEventListener('change', function () { if (!saved()) show(own()); });
  b.addEventListener('click', function () {
    var t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { if (t === own()) localStorage.removeItem('theme'); else localStorage.setItem('theme', t); } catch (e) {}
    show(t);
  });
})();

// Menu przewija do sekcji, ale nie dopisuje jej nazwy do adresu.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function go(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'DETAILS') el.open = true;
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

// Na stronie głównej po dotknięciu „Pobierz” pojawia się droga do instrukcji. Sama nie otwiera się, bo przerwałaby pobieranie.
(function () {
  var next = document.getElementById('next');
  if (!next) return;
  document.querySelectorAll('a[href$=".apk"]').forEach(function (a) {
    a.addEventListener('click', function () { next.hidden = false; });
  });
  next.querySelector('button').addEventListener('click', function () { next.hidden = true; });
})();

// Po dotknięciu „Pobierz” strona pokazuje instrukcję, bo dalsze kroki są już w telefonie.
(function () {
  var guide = document.getElementById('instalacja');
  if (!guide) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('a[href$=".apk"]').forEach(function (a) {
    a.addEventListener('click', function () {
      document.getElementById('started').hidden = false;
      setTimeout(function () { document.getElementById('krok2').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }, 400);
    });
  });
  var send = document.getElementById('send'), sent = document.getElementById('sent');
  var link = 'https://nivert.app/instalacja.html';
  if (!navigator.share && !(navigator.clipboard && navigator.clipboard.writeText)) return;
  send.hidden = false;
  send.addEventListener('click', function () {
    var pl = document.documentElement.lang === 'pl';
    if (navigator.share) navigator.share({ title: 'Nivert', text: pl ? 'Instalacja krok po kroku' : 'Installation, step by step', url: link }).catch(function () {});
    else navigator.clipboard.writeText(link).then(function () { sent.textContent = pl ? 'Link skopiowany' : 'Link copied'; }, function () { sent.textContent = link; });
  });
})();
