// Szkło na górze strony. Pogoda na karcie liczy się tak samo jak na widżecie w Nivert (WeatherGlass.kt).
// Bez WebGL nic się nie zmienia: zostaje zrzut ekranu.
(function () {
  var demo = document.querySelector('.gdemo');
  if (!demo) return;
  var stage = demo.querySelector('.gstage'), cv = stage.querySelector('canvas');
  var cardEl = stage.querySelector('.gcard'), pillEl = stage.querySelector('.gpill'), icon = stage.querySelector('.gicon');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return;

  var FS = `
precision highp float;
uniform vec2 uRes, uOff, uSize;
uniform float uDpr, uTime, uCardR;
uniform int uMode;
uniform sampler2D uTex, uBlur;
uniform vec4 uCard, uPill;   // środek, połówki boków
uniform vec3 uWipe[48];       // ślad palca: x, y na karcie, siła
uniform float uCap[16];       // śnieg w kolumnach przy górnej krawędzi
uniform vec3 uClump[12];      // bryłki w locie: x, y na karcie, widoczność

vec3 chance(vec2 p){ vec3 q=fract(vec3(p.x,p.y,p.x)*vec3(0.1031,0.1030,0.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float noise(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.0-2.0*f);
  return mix(mix(chance(i).x,chance(i+vec2(1.,0.)).x,f.x), mix(chance(i+vec2(0.,1.)).x,chance(i+vec2(1.,1.)).x,f.x), f.y); }
float box(vec2 p, vec4 c, float r){ vec2 q=abs(p-c.xy)-c.zw+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec3 sharp(vec2 p){ return texture2D(uTex,(p-uOff)/uSize).rgb; }
vec3 soft(vec2 p){ return texture2D(uBlur,(p-uOff)/uSize).rgb; }

// Krople: xy = miejsce w kropli od -1 do 1, z = promień, w = ile jej widać.
vec4 drop(vec2 p, vec2 c, float r){ vec2 q=(p-c)/max(r,0.01); return vec4(q,r,1.0-smoothstep(1.0-1.6/max(r,1.7),1.0,length(q))); }
vec4 beads(vec2 p, float cell, float seed, float amount){
  vec2 id=floor(p/cell); vec3 n=chance(id+seed), k=chance(id+seed+71.0);
  float age=fract(k.x+uTime*(0.012+0.014*k.y));
  float r=cell*(0.07+0.15*k.z*k.z)*smoothstep(0.0,0.05,age)*(1.0-smoothstep(0.88,1.0,age));
  vec4 d=drop(p,(id+0.25+0.5*n.xy)*cell,r); d.w*=step(n.z,amount); return d;
}
vec4 running(vec2 p, float seed, float amount){
  float dp=uDpr, wide=38.0*dp, tall=250.0*dp, lane=floor(p.x/wide);
  vec3 n=chance(vec2(lane,seed));
  float y=p.y-uTime*dp*(16.0+20.0*n.x)-n.y*tall, row=floor(y/tall);
  vec3 k=chance(vec2(lane,row+seed));
  if(k.z>amount) return vec4(0.0);
  float at=0.70+0.16*sin(uTime*(0.5+0.5*k.x)+6.28*k.y);
  float sway=2.2*dp*sin(p.y/(23.0*dp)+6.28*k.x);
  vec2 c=vec2((lane+0.30+0.40*k.x)*wide+sway,(row+at)*tall);
  float r=dp*(4.8+3.8*k.y);
  vec4 d=drop(vec2(p.x,c.y+(y-c.y)*(y<c.y?0.72:0.95)),c,r);
  float behind=c.y-y;
  if(d.w<=0.0 && behind>r){
    float gap=9.0*dp, spot=floor(p.y/gap);
    vec3 t=chance(vec2(spot,lane+seed));
    float left=1.0-behind/(tall*0.42);
    d=drop(p,vec2(c.x+(t.x-0.5)*2.6*dp,(spot+0.5)*gap),dp*(0.7+1.3*t.y)*clamp(left,0.0,1.0));
    d.w*=step(0.02,left)*step(t.z,0.72);
  }
  return d;
}
float flakes(vec2 p, float cell, float seed, float speed, float amount){
  float dp=uDpr;
  vec2 q=vec2(p.x+sin(p.y/(70.0*dp)+uTime*0.35+seed)*7.0*dp, p.y-uTime*speed*dp);
  vec2 id=floor(q/cell); vec3 n=chance(id+seed);
  float r=dp*(1.6+2.6*n.z), d=length(q-(id+0.2+0.6*n.xy)*cell);
  return (1.0-smoothstep(r*0.35,r,d))*step(fract(n.z*7.3),amount);
}

vec3 weather(vec2 p, vec3 col){
  float dp=uDpr; vec2 local=p-(uCard.xy-uCard.zw);
  if(uMode==0){
    vec2 g=(p-vec2(uCard.x+uCard.z*0.86,uCard.y-uCard.w*0.92))/(300.0*dp);
    col=mix(col,vec3(1.0,0.86,0.60),0.55*exp(-1.9*dot(g,g)));
  } else if(uMode==1){
    vec4 b=running(local,5.0,0.88);
    if(b.w<=0.0) b=beads(local,22.0*dp,11.0,0.84);
    if(b.w<=0.0) b=beads(local+7.0*dp,11.0*dp,29.0,0.70);
    if(b.w>0.0){
      float far=length(b.xy);
      vec3 through=sharp(p-b.xy*b.z*(1.0+3.4*far));
      float rim=smoothstep(0.55,1.0,far), spark=1.0-smoothstep(0.10,0.34,length(b.xy-vec2(-0.34,-0.42))), glow=max(dot(b.xy,vec2(0.35,0.94)),0.0);
      vec3 wet=through*(1.08+0.42*glow-0.42*rim*(1.0-glow))+0.10*glow;
      col=mix(col,clamp(mix(wet,vec3(1.0),0.80*spark),0.0,1.0),b.w);
    }
  } else if(uMode==2){
    float a=max(flakes(local,40.0*dp,3.0,17.0,0.75), 0.85*flakes(local,27.0*dp,17.0,11.0,0.75));
    a=max(a,0.6*flakes(local+13.0*dp,19.0*dp,41.0,7.0,0.53));
    col=mix(col,vec3(1.0),a);
  } else {
    vec2 u=local/dp;
    vec2 bend=30.0*vec2(noise(u/90.0+uTime*0.04), noise(u/80.0+40.0-uTime*0.03));
    float a1=noise((vec2(u.x-uTime*6.0,u.y*2.6)+bend)/150.0);
    float a2=noise((vec2(u.x*0.94+u.y*0.34+uTime*4.0,u.y*3.0-u.x*0.22)+1.6*bend)/84.0+21.0);
    float a3=noise((vec2(u.x*0.97-u.y*0.24-uTime*2.5,u.y*2.2+u.x*0.18)+bend)/40.0+63.0);
    float low=smoothstep(-0.1,1.1,local.y/(2.0*uCard.w));
    float bank=smoothstep(0.12,0.92,0.50*a1+0.36*a2+0.14*a3+0.14*low);
    float ragged=9.0*dp*(noise(local/(11.0*dp))-0.5), gone=0.0;
    for(int i=0;i<48;i++){ vec3 w=uWipe[i]; gone=max(gone, w.z*(1.0-smoothstep(14.0*dp,30.0*dp,length(local-w.xy)+ragged))); }
    col=mix(col,vec3(0.80,0.84,0.89),0.85*(0.18+0.66*bank*(0.62+0.38*low))*(1.0-0.94*gone));
  }
  return col;
}

// Załamanie, mleczność i połysk brzegu. n = kierunek na zewnątrz, depth = jak daleko od brzegu.
vec2 normalCard(vec2 p){ vec2 e=vec2(1.5,0.); return normalize(vec2(box(p+e.xy,uCard,uCardR)-box(p-e.xy,uCard,uCardR), box(p+e.yx,uCard,uCardR)-box(p-e.yx,uCard,uCardR))+1e-5); }
vec2 normalPill(vec2 p){ vec2 e=vec2(1.5,0.); float r=uPill.w; return normalize(vec2(box(p+e.xy,uPill,r)-box(p-e.xy,uPill,r), box(p+e.yx,uPill,r)-box(p-e.yx,uPill,r))+1e-5); }
vec3 finish(vec3 g, vec2 n, float depth, float lens){
  g=mix(g,vec3(1.0),0.07);
  float l=dot(g,vec3(0.3,0.59,0.11)); g=mix(vec3(l),g,1.16);
  vec2 light=normalize(vec2(-0.55,-0.83));
  float rim=smoothstep(2.8*uDpr,0.0,depth);
  g+=rim*(0.14+0.80*pow(max(dot(n,light),0.0),2.0)+0.50*pow(max(dot(n,-light),0.0),3.0));
  return g+0.08*lens;
}
float shade(vec2 p, vec4 c, float r){ return exp(-max(box(p-vec2(0.,11.0*uDpr),c,r),0.0)/(17.0*uDpr)); }

// Czapa śniegu: ten sam kształt co w Nivert (WeatherTouch.kt). shift = przesunięcie pod cień.
float capAt(vec2 p, float shift){
  float dp=uDpr, width=2.0*uCard.z, x=p.x-(uCard.x-uCard.z), y=p.y-(uCard.y-uCard.w)-shift;
  float from=uCardR*0.22, to=width-from;
  if(x<from||x>to||y>uCardR+12.0*dp) return 0.0;
  float at=clamp(x/width*16.0-0.5,0.0,15.0), level=0.0;
  for(int i=0;i<16;i++) level+=uCap[i]*max(0.0,1.0-abs(at-float(i)));
  level*=clamp(min(x-from,to-x)/(22.0*dp),0.0,1.0)*0.9*dp;
  float across=uCardR-min(min(x,width-x),uCardR), edge=uCardR-sqrt(max(uCardR*uCardR-across*across,0.0));
  float wide=0.5+0.5*sin(x/(19.0*dp)), fine=0.5+0.5*sin(x/(7.3*dp)+2.0);
  float top=edge-(2.5+3.5*wide+1.5*fine)*level, bottom=edge+(2.0+4.0*(1.0-wide)+2.0*fine*wide)*level;
  return clamp(y-top+0.5,0.0,1.0)*clamp(bottom-y+0.5,0.0,1.0)*step(0.5,bottom-top);
}
vec3 snowCap(vec2 p, vec3 col){
  if(uMode!=2) return col;
  float dp=uDpr;
  col=mix(col,vec3(0.16,0.25,0.42),0.22*capAt(p,2.0*dp));
  col=mix(col,vec3(1.0),0.95*capAt(p,0.0));
  for(int i=0;i<12;i++){
    vec3 c=uClump[i]; if(c.z<=0.0) continue;
    vec2 at=uCard.xy-uCard.zw+c.xy;
    col=mix(col,vec3(1.0),c.z*clamp(4.5*dp-length(p-at)+0.5,0.0,1.0));
    col=mix(col,vec3(1.0),0.8*c.z*clamp(2.5*dp-length(p-at-vec2(4.5,-3.2)*dp)+0.5,0.0,1.0));
  }
  return col;
}

vec3 card(vec2 p){
  float d=box(p,uCard,uCardR);
  vec3 col=sharp(p)*(1.0-0.30*shade(p,uCard,uCardR)*step(0.0,d));
  if(d<1.0){
    vec2 n=normalCard(p);
    float depth=max(-d,0.0), t=clamp(1.0-depth/(32.0*uDpr),0.0,1.0), lens=t*t;
    vec2 off=-n*lens*18.0*uDpr;
    vec3 g=vec3(sharp(p+off*1.025).r, sharp(p+off).g, sharp(p+off*0.975).b);
    g=mix(g,soft(p+off*0.5),0.34+0.16*(1.0-t)+0.42*lens);
    g*=1.0-0.10*(1.0-t);
    g=weather(p,finish(g,n,depth,lens));
    col=mix(col,g,clamp(0.5-d,0.0,1.0));
  }
  return snowCap(p,col);
}

void main(){
  vec2 p=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  float d=box(p,uPill,uPill.w);
  vec3 col=card(p)*(1.0-0.28*shade(p,uPill,uPill.w)*step(0.0,d));
  if(d<1.0){
    vec2 n=normalPill(p);
    float depth=max(-d,0.0), t=clamp(1.0-depth/(20.0*uDpr),0.0,1.0), lens=t*t;
    vec3 g=card(p-n*lens*16.0*uDpr);
    g=mix(g,soft(p),0.22+0.18*lens);
    col=mix(col,finish(g,n,depth,lens),clamp(0.5-d,0.0,1.0));
  }
  gl_FragColor=vec4(col,1.0);
}`;

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var prog = gl.createProgram();
  try {
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn(e.message); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uRes', 'uOff', 'uSize', 'uDpr', 'uTime', 'uCardR', 'uMode', 'uTex', 'uBlur', 'uCard', 'uPill', 'uWipe', 'uCap', 'uClump'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  function texture(unit, img) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }

  var redraw = function () {};
  var touchedWeather = {}, lastNow = 0, W = 0, H = 0, dpr = 1, mode = 0, img, touched = false, t0 = 0;
  var card = { x: 0, y: 0, tx: 0, ty: 0, w: 0, h: 158, el: cardEl }, pill = { x: 0, y: 0, tx: 0, ty: 0, w: 156, h: 48, el: pillEl };
  var rest = { x: 0, y: 0 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fit(o, x, y) { o.tx = clamp(x, o.w / 2 + 6, W - o.w / 2 - 6); o.ty = clamp(y, o.h / 2 + 6, H - o.h / 2 - 6); }

  function layout() {
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!w || (w === W && h === H)) return;
    W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    card.w = Math.min(Math.round(W * .8), 310);
    card.x = card.tx = W / 2; card.y = card.ty = H * .36;
    rest.x = W / 2; rest.y = H * .76; pill.x = pill.tx = rest.x; pill.y = pill.ty = rest.y;
    [card, pill].forEach(function (o) { o.el.style.width = o.w + 'px'; o.el.style.height = o.h + 'px'; });
  }

  // Przecieranie i śnieg, z tymi samymi czasami co w Nivert: mgła wraca po 5 s przez 4 s, czapa narasta 12 s.
  var spots = [], clumps = [], cap = [], now_s = 0, wipeData = new Float32Array(144), capData = new Float32Array(16), clumpData = new Float32Array(36);
  for (var n = 0; n < 16; n++) cap.push(1);
  function wipe(a, b) {
    var count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12));
    for (var i = 1; i <= count; i++) spots.push({ x: a[0] + (b[0] - a[0]) * i / count, y: a[1] + (b[1] - a[1]) * i / count, born: now_s });
    if (spots.length > 48) spots.splice(0, spots.length - 48);
  }
  function brush(at) {
    if (at[1] > 30) return;
    for (var i = 0; i < 16; i++) {
      var x = (i + .5) / 16 * card.w;
      if (Math.abs(x - at[0]) < 30 && cap[i] > .2) { clumps.push({ x: x, born: now_s, drift: (i % 3 - 1) * .3 }); cap[i] = 0; }
    }
    if (clumps.length > 12) clumps.splice(0, clumps.length - 12);
  }
  function touchWeather(a, b) { if (mode === 3) wipe(a, b); if (mode === 2) brush(b); }
  function edgeAt(x) { var across = 30 - Math.min(x, card.w - x, 30); return 30 - Math.sqrt(Math.max(900 - across * across, 0)); }
  function step(dt) {
    now_s += dt;
    while (spots.length && now_s - spots[0].born >= 9) spots.shift();
    while (clumps.length && now_s - clumps[0].born >= .8) clumps.shift();
    for (var i = 0; i < 16; i++) cap[i] = Math.min(1, cap[i] + dt / 12);
    wipeData.fill(0); clumpData.fill(0);
    spots.forEach(function (s, i) { wipeData.set([s.x * dpr, s.y * dpr, clamp((9 - (now_s - s.born)) / 4, 0, 1)], i * 3); });
    clumps.forEach(function (c, i) {
      var age = now_s - c.born;
      clumpData.set([(c.x + c.drift * age * 60) * dpr, (edgeAt(c.x) + 450 * age * age) * dpr, 1 - age / .8], i * 3);
    });
    capData.set(cap);
  }
  // Zanim ktoś dotknie, karta sama pokazuje, co można zrobić palcem.
  var showing = null;
  function show(s) {
    if (showing === null || calm) return;
    var k = (s - showing) / 1.3;
    if (k < 0) return;
    var at = mode === 3 ? [card.w * (.12 + .76 * k), card.h * (.6 - .25 * Math.sin(k * 3.14))] : [card.w * (.55 + .3 * k), 8];
    if (k <= 1) { if (show.last) touchWeather(show.last, at); show.last = at; } else { showing = null; show.last = null; }
  }

  // Palec: w bok albo po chwili przytrzymania przeciąga szkło, a szybki ruch w pionie dalej przewija stronę.
  function draggable(o) {
    var el = o.el, id = null, ox = 0, oy = 0, start = null, touch = null;
    function at(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    var last = null;
    function onCard(p) { return [p[0] - (o.x - o.w / 2), p[1] - (o.y - o.h / 2)]; }
    // Przy śniegu i mgle palec na karcie dotyka pogody, a nie przesuwa szkła.
    function weathers() { return o === card && mode >= 2; }
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); touched = true; showing = null; id = e.pointerId; el.setPointerCapture(id);
      var p = at(e); ox = p[0] - o.x; oy = p[1] - o.y; last = onCard(p);
      if (weathers()) touchWeather(last, last);
      redraw();
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var p = at(e);
      if (weathers()) { var here = onCard(p); touchWeather(last, here); last = here; } else fit(o, p[0] - ox, p[1] - oy);
      redraw();
    });
    function up() { id = null; }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    if (o !== card) return;
    el.addEventListener('touchstart', function (e) { var t = e.touches[0]; start = { x: t.clientX, y: t.clientY, t: e.timeStamp }; touch = null; }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (weathers()) { e.preventDefault(); return; }
      var t = e.touches[0], dx = Math.abs(t.clientX - start.x), dy = Math.abs(t.clientY - start.y);
      if (!touch && (e.timeStamp - start.t > 180 || dx + dy > 5)) touch = e.timeStamp - start.t > 180 || dx >= dy ? 'drag' : 'scroll';
      if (touch === 'drag') e.preventDefault();
      if (touch === 'scroll') up();
    }, { passive: false });
  }
  draggable(card); draggable(pill);

  var ICONS = [
    '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    '<path d="M7 15h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.4 1.3A3.4 3.4 0 0 0 7 15Z"/><path d="M8 18l-1 3M13 18l-1 3M18 18l-1 3"/>',
    '<path d="M7 14h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.4 1.3A3.4 3.4 0 0 0 7 14Z"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 17h.01M14 22h.01"/>',
    '<path d="M7 13h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.4 1.3A3.4 3.4 0 0 0 7 13Z"/><path d="M4 17h16M6 21h12"/>'
  ];
  function setMode(m) {
    mode = m; spots = []; clumps = []; show.last = null; showing = m >= 2 && !touchedWeather[m] ? (now_s + .9) : null; touchedWeather[m] = true;
    for (var i = 0; i < 16; i++) cap[i] = 1; demo.setAttribute('data-m', m); icon.innerHTML = ICONS[m];
    demo.querySelectorAll('.gseg button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.m === m)); });
    redraw();
  }
  demo.querySelectorAll('.gseg button').forEach(function (b) { b.addEventListener('click', function () { touched = true; setMode(+b.dataset.m); }); });

  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function intro(s) {   // lupa sama przejeżdża po karcie i wraca, żeby było widać, że szkło się rusza
    if (touched || calm || s > 4.6) return;
    var k = 0;
    if (s > .8 && s <= 2) k = ease((s - .8) / 1.2); else if (s > 2 && s <= 3) k = 1; else if (s > 3 && s < 4.4) k = 1 - ease((s - 3) / 1.4);
    pill.tx = rest.x + card.w * .2 * k; pill.ty = rest.y + (card.y + card.h * .5 - rest.y) * k;
  }
  function frame(now) {
    if (!t0) t0 = now;
    layout();
    intro((now - t0) / 1000);
    var dt = Math.min((now - (lastNow || now)) / 1000, .1); lastNow = now;
    show(now_s + dt); step(dt);
    gl.uniform3fv(U.uWipe, wipeData); gl.uniform1fv(U.uCap, capData); gl.uniform3fv(U.uClump, clumpData);
    [card, pill].forEach(function (o) { o.x += (o.tx - o.x) * .3; o.y += (o.ty - o.y) * .3; o.el.style.transform = 'translate(' + (o.x - o.w / 2) + 'px,' + (o.y - o.h / 2) + 'px)'; });
    var s = Math.max(cv.width / img.width, cv.height / img.height), iw = img.width * s, ih = img.height * s;
    gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uOff, (cv.width - iw) / 2, (cv.height - ih) / 2); gl.uniform2f(U.uSize, iw, ih);
    gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uTime, 40 + (calm ? 0 : ((now - t0) / 1000) % 3600)); gl.uniform1i(U.uMode, mode);
    gl.uniform1f(U.uCardR, 30 * dpr);
    gl.uniform4f(U.uCard, card.x * dpr, card.y * dpr, card.w / 2 * dpr, card.h / 2 * dpr);
    gl.uniform4f(U.uPill, pill.x * dpr, pill.y * dpr, pill.w / 2 * dpr, pill.h / 2 * dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  Promise.all([load('img/scene.jpg'), load('img/scene-blur.jpg')]).then(function (imgs) {
    img = imgs[0]; texture(0, imgs[0]); texture(1, imgs[1]);
    gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uBlur, 1);
    demo.hidden = false; setMode(0);
    var visible = true, raf = 0;
    // Przy „ograniczonym ruchu” pętla staje, gdy szkło dojechało na miejsce, a ślady palca i śnieg wróciły.
    function settled() {
      return !spots.length && !clumps.length && cap.every(function (c) { return c >= 1; }) &&
        [card, pill].every(function (o) { return Math.abs(o.tx - o.x) < .5 && Math.abs(o.ty - o.y) < .5; });
    }
    function loop(now) { raf = 0; if (!visible || document.hidden) return; frame(now); if (!calm || !settled()) raf = requestAnimationFrame(loop); }
    function run() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); }
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(); }).observe(stage);
    document.addEventListener('visibilitychange', run);
    if (window.ResizeObserver) new ResizeObserver(run).observe(stage); else window.addEventListener('resize', run);
    redraw = run;
    // Po zgubieniu kontekstu graficznego wraca zwykły zrzut ekranu.
    cv.addEventListener('webglcontextlost', function () { demo.hidden = true; visible = false; });
    run();
  }, function () {});
})();
