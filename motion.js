// Nagrania animacji: ładuje się tylko wybrane, i tylko gdy je widać.
(function () {
  var video = document.querySelector('.motion video'), seg = document.querySelector('.mseg');
  if (!video || !seg) return;
  var buttons = [].slice.call(seg.querySelectorAll('button'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var chosen = 'accordion', visible = false, asked = !calm;
  function run() {
    if (!visible || !asked) { video.pause(); return; }
    var src = 'video/' + chosen + '_' + (document.documentElement.lang === 'pl' ? 'pl' : 'en') + '.mp4';
    if (video.getAttribute('src') !== src) { video.classList.remove('on'); video.src = src; }
    var p = video.play();
    if (p) p.catch(function () {});
  }
  seg.hidden = false;
  video.loop = !calm;
  video.addEventListener('playing', function () { video.classList.add('on'); });
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      chosen = b.getAttribute('data-a');
      asked = true;
      buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      if (video.readyState) video.currentTime = 0;
      run();
    });
  });
  ['l-pl', 'l-en'].forEach(function (id) { document.getElementById(id).addEventListener('change', run); });
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; run(); }, { threshold: 0.35 }).observe(video.parentNode);
  else { visible = true; run(); }
})();
