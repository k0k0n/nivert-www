// Polski dla telefonów po polsku, inaczej angielski. Wybór zostaje w tej przeglądarce.
(function () {
  var pl = document.getElementById('l-pl'), en = document.getElementById('l-en');
  var titles = { en: document.title, pl: 'Nivert i Nivertype · ekran główny i klawiatura na Androida' };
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
