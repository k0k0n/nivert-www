// Żywe sceny na stronie głównej. Każda pracuje tylko wtedy, gdy ją widać.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = function () { return document.documentElement.lang === 'pl' ? 'pl' : 'en'; };
  function watch(el, on) {
    if (!window.IntersectionObserver) return on(true);
    new IntersectionObserver(function (es) { on(es[es.length - 1].isIntersecting); }, { threshold: 0.15 }).observe(el);
  }

  // Zmierzch: balon przed prawdziwą godziną. Idzie za palcem, myszą albo przechyłem telefonu.
  (function () {
    var dusk = document.querySelector('.dusk');
    if (!dusk) return;
    var clock = dusk.querySelector('[data-clock]'), day = dusk.querySelector('[data-day]');
    function tell() {
      var d = new Date(), l = lang();
      clock.textContent = l === 'pl' ? d.toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, '');
      day.textContent = d.toLocaleDateString(l === 'pl' ? 'pl' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
    }
    tell();
    ['l-pl', 'l-en'].forEach(function (id) { document.getElementById(id).addEventListener('change', tell); });
    var x = 0, y = 0, tx = 0, ty = 0, raf = 0, seen = false, tick = 0, last = 0;
    var layers = [].map.call(dusk.querySelectorAll('[data-depth]'), function (el) { return { el: el, by: +el.getAttribute('data-depth'), flies: el.className === 'fly' }; });
    function frame(now) {
      // Tempo zależy od czasu, a nie od liczby klatek, więc ruch jest taki sam na ekranie 60 i 120 Hz.
      var k = 1 - Math.exp(-Math.min(50, now - (last || now - 16)) / 150); last = now;
      x += (tx - x) * k; y += (ty - y) * k;
      layers.forEach(function (l) {
        l.el.style.transform = 'translate3d(' + (x * l.by).toFixed(2) + 'px,' + (l.flies ? y * 30 : Math.abs(l.by) === 10 ? y * -7 : 0).toFixed(2) + 'px,0)' + (l.flies ? ' rotate(' + (x * 2.4).toFixed(2) + 'deg)' : '');
      });
      if (seen && Math.abs(tx - x) + Math.abs(ty - y) > 0.002) raf = requestAnimationFrame(frame); else raf = last = 0;
    }
    function aim(nx, ny) {
      tx = Math.max(-1, Math.min(1, nx)); ty = Math.max(-1, Math.min(1, ny));
      if (!raf && seen && !calm) raf = requestAnimationFrame(frame);
    }
    dusk.addEventListener('pointermove', function (e) {
      var r = dusk.getBoundingClientRect();
      aim((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1);
    });
    var rest = null, tilted = false;
    window.addEventListener('deviceorientation', function (e) {
      if (!seen || e.gamma === null || e.beta === null) return;
      if (!rest) { rest = { g: e.gamma, b: e.beta }; return; }
      // Położenie spoczynkowe powoli idzie za telefonem, więc scena nie zostaje przechylona.
      rest.g += (e.gamma - rest.g) * 0.01; rest.b += (e.beta - rest.b) * 0.01;
      var gx = (e.gamma - rest.g) / 16, gy = (e.beta - rest.b) / 16;
      if (!tilted && Math.abs(gx) + Math.abs(gy) > 0.15) {
        tilted = true;
        dusk.querySelector('[data-tip=move]').hidden = true; dusk.querySelector('[data-tip=tilt]').hidden = false;
      }
      if (tilted) aim(gx, gy);
    });
    watch(dusk, function (v) {
      seen = v; clearInterval(tick); rest = null;
      if (v) { tell(); tick = setInterval(tell, 10000); }
      dusk.querySelector('.bal').style.animationPlayState = v ? 'running' : 'paused';
    });
  })();

  // Świt: mały pulpit ze sprężynami, tak jak w aplikacji.
  (function () {
    var toy = document.querySelector('.toy'), board = toy && toy.querySelector('.board');
    if (!board || !window.PointerEvent) return;
    toy.hidden = false;
    var N = 4, cw = 90;
    var IC = { mail: 'M4 6h16v12H4zM4 7l8 6 8-6', map: 'M12 21s7-6.500 7-11a7 7 0 10-14 0c0 4.500 7 11 7 11zM12 8a2 2 0 100 4 2 2 0 000-4z', note: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM19 16a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0z', book: 'M12 6c-3-2-6-2-8-1v13c2-1 5-1 8 1 3-2 6-2 8-1V5c-2-1-5-1-8 1zM12 6v13', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', bag: 'M5 8h14l-1 12H6zM9 8a3 3 0 016 0', cam: 'M4 8h4l1.500-2h5L16 8h4v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z', heart: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 11.500 19 15 12 20z' };
    var APPS = [['mail', '#d8434e', 2, 0, 'Mail', 'Poczta'], ['map', '#2c8f7b', 3, 0, 'Maps', 'Mapy'], ['note', '#7a3fb5', 2, 1, 'Music', 'Muzyka'], ['book', '#d97a1f', 3, 1, 'Books', 'Książki'], ['cal', '#3566c8', 0, 2, 'Calendar', 'Kalendarz'], ['bag', '#b83a78', 1, 2, 'Shop', 'Zakupy'], ['cam', '#4d4a5c', 2, 2, 'Camera', 'Aparat'], ['heart', '#e0574a', 3, 2, 'Health', 'Zdrowie']];
    var live = new Set(), raf = 0, last = 0;
    function Spring(x, draw, k, unit) { this.x = this.t = x; this.v = 0; this.draw = draw; this.k = k; this.u = unit; this.z = 0.5; }
    Spring.prototype.to = function (t, z) { this.t = t; this.z = z || 0.5; this.go(); };
    Spring.prototype.kick = function (v) { if (!calm) { this.v += v; this.go(); } };
    Spring.prototype.set = function (x) { this.x = this.t = x; this.v = 0; this.draw(); };
    Spring.prototype.go = function () { live.add(this); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    function tick(now) {
      var h = Math.min(0.034, (now - last) / 1000) / 4, draws = new Set(); last = now;
      live.forEach(function (s) {
        var z = calm ? 1 : s.z;
        for (var i = 0; i < 4; i++) { s.v += (s.k * (s.t - s.x) - 2 * z * Math.sqrt(s.k) * s.v) * h; s.x += s.v * h; }
        if (Math.abs(s.v) < s.u * 4 && Math.abs(s.t - s.x) < s.u) { s.x = s.t; s.v = 0; live.delete(s); }
        draws.add(s.draw);
      });
      draws.forEach(function (d) { d(); });
      raf = live.size ? requestAnimationFrame(tick) : 0;
    }
    function make(c, r, w, h, html, app) {
      var el = document.createElement('div'); el.className = 'ti'; el.innerHTML = html; board.appendChild(el);
      var o = { c: c, r: r, w: w, h: h, el: el, app: app };
      var draw = function () { el.style.transform = 'translate(' + o.x.x + 'px,' + o.y.x + 'px) rotate(' + o.a.x + 'deg) scale(' + o.s.x * (1 + o.q.x * 1.3) + ',' + o.s.x * (1 - o.q.x * 0.7) + ')'; };
      o.x = new Spring(0, draw, 240, 0.05); o.y = new Spring(0, draw, 240, 0.05); o.a = new Spring(0, draw, 180, 0.02); o.s = new Spring(1, draw, 320, 0.001); o.q = new Spring(0, draw, 380, 0.001);
      el.tile = o; return o;
    }
    var two = function (en, pl) { return '<span lang="en">' + en + '</span><span lang="pl">' + pl + '</span>'; };
    var items = [make(0, 0, 2, 2, '<div class="card"><b data-h></b><span data-d></span></div>'), make(0, 3, 2, 1, '<div class="card w"><b>18°</b><span>' + two('Clear<br>morning', 'Pogodny<br>poranek') + '</span></div>')];
    APPS.forEach(function (a) { items.push(make(a[2], a[3], 1, 1, '<div class="app"><i style="--c:' + a[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[a[0]] + '"/></svg></i>' + two(a[4], a[5]) + '</div>', true)); });
    function tell() {
      var d = new Date(), l = lang();
      board.querySelector('[data-h]').textContent = d.toLocaleTimeString(l === 'pl' ? 'pl' : 'en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, '');
      board.querySelector('[data-d]').textContent = d.toLocaleDateString(l === 'pl' ? 'pl' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
    }
    tell(); ['l-pl', 'l-en'].forEach(function (id) { document.getElementById(id).addEventListener('change', tell); });
    var drag = null, press = null, park = null;
    function put(o, now) { if (now) { o.x.set(o.c * cw); o.y.set(o.r * cw); } else { o.x.to(o.c * cw, 0.6); o.y.to(o.r * cw, 0.6); } }
    function fit() { cw = board.clientWidth / N; items.forEach(function (o) { o.el.style.width = o.w * cw + 'px'; o.el.style.height = o.h * cw + 'px'; put(o, true); }); if (park) follow(); }
    new ResizeObserver(function () { if (!drag) fit(); }).observe(board); fit();
    function free(list, c, r, w, h) { return c >= 0 && r >= 0 && c + w <= N && r + h <= N && !list.some(function (q) { return c < q.c + q.w && q.c < c + w && r < q.r + q.h && q.r < r + h; }); }
    function lay(o, c, r, base, bigFirst) {
      var out = [{ o: o, c: c, r: r, w: o.w, h: o.h }], wait = [];
      if (!free([], c, r, o.w, o.h)) return null;
      base.slice().sort(function (a, b) { return b.w * b.h - a.w * a.h || a.r - b.r || a.c - b.c; }).forEach(function (b) { if (!bigFirst && free(out, b.c, b.r, b.w, b.h)) out.push(b); else wait.push(b); });
      for (var i = 0; i < wait.length; i++) {
        var b = wait[i], best = null;
        for (var R = 0; R < N; R++) for (var C = 0; C < N; C++) if (free(out, C, R, b.w, b.h)) { var d = Math.hypot(C - b.c, (R - b.r) * 1.2); if (!best || d < best.d) best = { d: d, c: C, r: R }; }
        if (!best) return null;
        out.push({ o: b.o, c: best.c, r: best.r, w: b.w, h: b.h });
      }
      return out;
    }
    function apply(p) { p.forEach(function (q, i) { var o = q.o, moved = o.c !== q.c || o.r !== q.r; o.c = q.c; o.r = q.r; if (moved && o !== drag.o) setTimeout(function () { if (!o.el.classList.contains('pk')) { put(o); o.q.kick(o.app ? 1.2 : 0.5); } }, i * 16); }); }
    function lift(o, e) {
      drag = { o: o, px: e.clientX, py: e.clientY, x0: o.x.x, y0: o.y.x, pack: [], key: '', base: items.filter(function (q) { return q !== o && !(park && park.o === o && park.pack.indexOf(q) >= 0); }).map(function (q) { return { o: q, c: q.c, r: q.r, w: q.w, h: q.h }; }) };
      // Złapany stosik jedzie dalej w całości.
      if (park && park.o === o) { drag.pack = park.pack; waiting(null); }
      o.el.classList.add('up'); o.s.to(o.app ? 1.18 : 1.05, 0.42); o.q.kick(o.app ? 1.6 : 0.6);
      if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) {}
    }
    function follow() { var d = drag || park; d.pack.forEach(function (q, i) { var k = Math.min(3, i + 1); q.x.to(d.o.x.t + k * 6, 0.7); q.y.to(d.o.y.t + k * 6, 0.7); q.s.to(1.1, 0.5); q.a.to(k % 2 ? 7 : -7); }); }
    function move(e) {
      var d = drag, o = d.o, nx = d.x0 + e.clientX - d.px, ny = d.y0 + e.clientY - d.py, dx = nx - o.x.x;
      o.x.x = o.x.t = nx; o.y.x = o.y.t = ny; o.x.v = o.y.v = 0; o.x.go();
      o.a.to(Math.max(-9, Math.min(9, dx * (o.app ? 1.1 : 0.3))), 0.6); clearTimeout(d.calm); d.calm = setTimeout(function () { o.a.to(0, 0.45); }, 60);
      follow();
      var c = Math.max(0, Math.min(N - o.w, Math.round(nx / cw))), r = Math.max(0, Math.min(N - o.h, Math.round(ny / cw))), key = c + ',' + r;
      if (key === d.key) return;
      d.key = key; d.c = c; d.r = r; clearTimeout(d.wait);
      d.wait = setTimeout(function () { if (drag !== d) return; var p = lay(o, c, r, d.base) || lay(o, c, r, d.base, true); if (p) apply(p); }, 110);
    }
    // Odłożony stosik czeka: pod pulpitem zamiast motywów jest wybór, co z nim zrobić.
    function waiting(p) {
      park = p;
      toy.querySelector('.looks').hidden = !!p; toy.querySelector('.pick').hidden = !p;
      toy.querySelector('[data-say=grab]').hidden = !!p; toy.querySelector('[data-say=stack]').hidden = !p;
    }
    function join(q) {
      var d = drag || park;
      if (!d || !d.o.app || !q.app || q === d.o || q.kids || d.o.kids || d.pack.indexOf(q) >= 0) return;
      d.pack.push(q); if (drag) drag.base = drag.base.filter(function (b) { return b.o !== q; });
      q.el.classList.add('pk'); q.el.style.zIndex = 4; follow(); d.o.q.kick(2);
      var n = d.o.el.querySelector('.cnt');
      if (!n) { n = document.createElement('div'); n.className = 'cnt'; d.o.el.appendChild(n); }
      n.textContent = d.pack.length + 1;
    }
    /* Stawia ikony na polach najbliżej [o]: najpierw za nią, potem przed nią. */
    function spread(o, pack) {
      var out = items.filter(function (q) { return pack.indexOf(q) < 0; }), at = o.r * N + o.c, cells = [], k;
      for (k = at + 1; k < N * N; k++) cells.push(k);
      for (k = at - 1; k >= 0; k--) cells.push(k);
      pack.forEach(function (q, i) {
        cells.some(function (n) { var c = n % N, r = Math.floor(n / N); if (!free(out, c, r, 1, 1)) return false; q.c = c; q.r = r; return true; });
        out.push(q); setTimeout(function () { q.el.classList.remove('pk'); q.el.style.zIndex = ''; put(q); q.s.to(1, 0.45); q.a.to(0, 0.45); q.q.kick(-1.8); }, 40 + i * 70);
      });
    }
    function uncount(o) { var n = o.el.querySelector('.cnt'); if (n) n.remove(); o.el.style.zIndex = ''; }
    function fold(o, pack) {
      o.kids = pack; o.face = o.el.querySelector('.app').innerHTML;
      var tiles = [o].concat(pack).slice(0, 4).map(function (q) { return '<s style="background:' + q.el.querySelector('i').style.getPropertyValue('--c') + '"></s>'; }).join('');
      o.el.querySelector('.app').innerHTML = '<i class="fold" style="--c:' + o.el.querySelector('i').style.getPropertyValue('--c') + '">' + tiles + '</i>' + two('Folder', 'Folder');
      items = items.filter(function (q) { return pack.indexOf(q) < 0; });
      pack.forEach(function (q) { q.el.style.display = 'none'; });
      o.q.kick(3); wave(1.2);
    }
    function unfold(o) {
      var pack = o.kids; o.kids = null; o.el.querySelector('.app').innerHTML = o.face;
      pack.forEach(function (q) { q.el.style.display = ''; q.x.set(o.x.x); q.y.set(o.y.x); items.push(q); });
      spread(o, pack); o.q.kick(2);
    }
    toy.querySelector('.pick').addEventListener('click', function (e) {
      var b = e.target.closest('button'), p = park;
      if (!b || !p) return;
      waiting(null); uncount(p.o);
      if (b.getAttribute('data-pick') === 'folder') fold(p.o, p.pack); else spread(p.o, p.pack);
    });
    function drop() {
      var d = drag, o = d.o; clearTimeout(d.wait); clearTimeout(d.calm);
      if (d.key) { var p = lay(o, d.c, d.r, d.base) || lay(o, d.c, d.r, d.base, true); if (p) apply(p); }
      drag = null; o.el.classList.remove('up'); o.s.to(1, 0.42); o.a.to(0, 0.45); put(o); o.q.kick(o.app ? -2.6 : -1);
      if (d.pack.length) { o.el.style.zIndex = 5; waiting({ o: o, pack: d.pack }); follow(); }
      var X = (o.c + o.w / 2) * cw, Y = (o.r + o.h / 2) * cw;
      items.forEach(function (q) { if (q === o || d.pack.indexOf(q) >= 0) return; var a = (q.c + q.w / 2) * cw - X, b = (q.r + q.h / 2) * cw - Y, l = Math.hypot(a, b); if (l < cw * 2.3) setTimeout(function () { q.x.kick(a / l * 110); q.y.kick(b / l * 110); }, 60 + l * 0.25); });
    }
    board.addEventListener('pointerdown', function (e) {
      var el = e.target.closest('.ti'), o = el && el.tile;
      if (drag) { if (o) join(o); return; }
      if (!o || press || e.button) return;
      if (park && o !== park.o) { press = { id: e.pointerId, o: o, x: e.clientX, y: e.clientY, adds: true }; return; }
      press = { id: e.pointerId, o: o, x: e.clientX, y: e.clientY };
      if (e.pointerType === 'mouse') { e.preventDefault(); lift(o, e); board.setPointerCapture(e.pointerId); return; }
      o.s.to(0.93, 0.8);
      press.t = setTimeout(function () { lift(o, e); }, 170);
    });
    window.addEventListener('pointermove', function (e) {
      if (!press || e.pointerId !== press.id) return;
      if (drag) return move(e);
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) { clearTimeout(press.t); if (!press.adds) press.o.s.to(1); press = null; }
    });
    function end(e) {
      if (!press || e.pointerId !== press.id) return;
      clearTimeout(press.t); var o = press.o, adds = press.adds; press = null;
      if (adds) { if (e.type === 'pointerup') join(o); return; }
      if (drag) {
        // Myszą zwykłe kliknięcie też zaczyna przeciąganie, więc folder otwiera się dopiero przy puszczeniu w miejscu.
        var still = !drag.key && !drag.pack.length; drop(); if (still && o.kids) unfold(o); return;
      }
      if (o.kids) { o.s.to(1, 0.4); return unfold(o); }
      o.s.to(1, 0.4); o.q.kick(o.app ? 2.4 : 0.9);
    }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    // Strona przewija się normalnie, dopóki ikona nie zostanie podniesiona.
    board.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    board.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    function wave(v) { items.forEach(function (o) { setTimeout(function () { o.q.kick(v * (o.app ? 1 : 0.4)); }, (o.c + o.r) * 45); }); }
    toy.querySelectorAll('.looks button').forEach(function (b) {
      b.addEventListener('click', function () {
        board.setAttribute('data-look', b.getAttribute('data-look'));
        toy.querySelectorAll('.looks button').forEach(function (q) { q.setAttribute('aria-pressed', String(q === b)); });
        wave(2.8);
      });
    });
    watch(board, function (v) { if (v) { tell(); wave(3); } });
  })();

  // Wiadomość, która sama się poprawia.
  (function () {
    var chat = document.querySelector('.chat');
    if (!chat || calm) return;
    var run = 0;
    function play() {
      var me = ++run, p = chat.querySelector('.out[lang=' + lang() + ']'), a = p.dataset.a, bad = p.dataset.bad, good = p.dataset.good, z = p.dataset.z, all = a + bad + z, n = 0;
      p.classList.add('caret'); p.textContent = '\u200b';
      function later(f, ms) { setTimeout(function () { if (me === run) f(); }, ms); }
      function word(cls, w) { p.textContent = a; var em = document.createElement('em'); em.className = cls; em.textContent = w; p.appendChild(em); p.appendChild(document.createTextNode(z)); }
      (function key() {
        if (n < all.length) { n++; p.textContent = all.slice(0, n); return later(key, 48 + Math.random() * 60); }
        later(function () { word('bad', bad); }, 250);
        later(function () { word('fix', good); }, 1150);
        later(function () { p.classList.remove('caret'); }, 2000);
        later(play, 5600);
      })();
    }
    watch(chat, function (v) { if (v) play(); else run++; });
    ['l-pl', 'l-en'].forEach(function (id) { document.getElementById(id).addEventListener('change', play); });
  })();
})();
