// Nagrania z aplikacji: ładuje się tylko wybrane, i tylko gdy je widać.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // name(): które nagranie. Zwraca funkcję, która puszcza je od początku na prośbę.
  function film(video, name) {
    var visible = false, asked = !calm;
    function run() {
      if (!visible || !asked) { video.pause(); return; }
      var src = 'video/' + name() + '_' + (document.documentElement.lang === 'pl' ? 'pl' : 'en') + '.mp4';
      if (video.getAttribute('src') !== src) { video.classList.remove('on'); video.src = src; }
      var p = video.play();
      if (p) p.catch(function () {});
    }
    video.loop = !calm;
    video.addEventListener('playing', function () { video.classList.add('on'); });
    ['l-pl', 'l-en'].forEach(function (id) { document.getElementById(id).addEventListener('change', run); });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; run(); }, { threshold: 0.35 }).observe(video.parentNode);
    else { visible = true; run(); }
    return function () { asked = true; if (video.readyState) video.currentTime = 0; run(); };
  }

  var plays = {};
  document.querySelectorAll('[data-film]').forEach(function (box) {
    plays[box.getAttribute('data-film')] = film(box.querySelector('video'), function () { return box.getAttribute('data-film'); });
  });

  var seg = document.querySelector('.mseg');
  if (!seg) return;
  var box = document.querySelector('[data-film=accordion]'), play = plays.accordion;
  var buttons = [].slice.call(seg.querySelectorAll('button'));
  seg.hidden = false;
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      box.setAttribute('data-film', b.getAttribute('data-a'));
      buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      play();
    });
  });
})();
