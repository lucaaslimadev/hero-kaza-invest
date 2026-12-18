/* Hero Kaza Invest — 2.5D da fachada, cortina ao rolar e menu que muda de cor. Ver LEIA-ME.md */
(() => {
const HERO_CFG = Object.assign({ catalogo: '#catalogo' }, window.KAZA_HERO || {});
const ASSETS = (document.getElementById('kz-hero')?.dataset.assets) || 'assets/';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const hero = $('#kz-hero'), stick = $('.kz-stage'), cv = $('#kz-gl'), pin = $('#kz-pin'), heroIn = $('#kz-hero-in'), nav = $('#kz-nav');

/* título palavra por palavra */
const h1 = $('#kz-title');
h1.innerHTML = h1.innerHTML.replace(/(<em>.*?<\/em>|[^\s<]+)/g, (m) => `<span class="kz-w"><span>${m}</span></span>`);
h1.querySelectorAll('.kz-w>span').forEach((s, i) => s.style.transitionDelay = (0.25 + i * 0.09) + 's');

/* rolagem: botão "Ver imóveis" e entrada dos blocos */
$('#kz-cue').onclick = () => document.querySelector(HERO_CFG.catalogo)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('kz-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('[data-kz-reveal]').forEach(el => { const i = [...el.parentNode.children].indexOf(el); if (el.dataset.kzReveal === 'card') el.style.transitionDelay = (i * .1) + 's'; io.observe(el); });

/* busca: segmento deslizante, chips e envio */
const seg = $('.kz-seg'), segI = $('#kz-seg-i'); let negocio = 'VENDA';
function segMove(b){ segI.style.width = b.offsetWidth + 'px'; segI.style.transform = `translateX(${b.offsetLeft - 4}px)`; }
seg.querySelectorAll('button').forEach(b => b.onclick = () => {
  seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  negocio = b.dataset.v; segMove(b);
});
addEventListener('resize', () => segMove(seg.querySelector('[aria-pressed=true]')));
document.fonts.ready.then(() => segMove(seg.querySelector('[aria-pressed=true]')));
document.querySelectorAll('.kz-chips button').forEach(b => b.onclick = () => { $('#kz-tipo').value = b.dataset.t; $('#kz-search').requestSubmit(); });
const toast = $('#kz-toast'); let tt;
$('#kz-search').onsubmit = e => {
  e.preventDefault();
  const detail = { negocio, tipo: $('#kz-tipo').value, onde: $('#kz-onde').value.trim() };
  // O site escuta este evento e aplica os filtros no catálogo:
  //   document.addEventListener('kaza:buscar', e => aplicarFiltros(e.detail))
  document.dispatchEvent(new CustomEvent('kaza:buscar', { detail }));
  const alvo = document.querySelector(HERO_CFG.catalogo);
  if (alvo) alvo.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  if (toast) {
    toast.textContent = 'Buscando: ' + (negocio === 'VENDA' ? 'comprar' : 'alugar') + (detail.tipo ? ' · ' + $('#kz-tipo').selectedOptions[0].text : '') + (detail.onde ? ' · ' + detail.onde : '');
    toast.classList.add('kz-on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('kz-on'), 2600);
  }
};

/* ───── WebGL: foto com profundidade (2.5D) ───── */
const IMG = { w: 2400, h: 2393 };
const DOOR = [0.845, 0.60];      // ponto da porta na foto (0..1): alvo do zoom ao rolar
const PIN = [0.845, 0.56];       // ponto do marcador "Nossa sede"
let gl, prog, U = {}, depthPx = null, ok = false;
const st = { mx: 0, my: 0, tx: 0, ty: 0, intro: 0, scroll: 0, t: 0 };

function load(src){ return new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; }); }
function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; }
const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; v.y = 1.-v.y; gl_Position = vec4(p,0.,1.); }`;
const FS = `precision highp float;
uniform sampler2D img, dep; uniform vec2 res, isz, ctr, cam; uniform float zoom, str, bright, sat;
varying vec2 v;
void main(){
  float s = max(res.x/isz.x, res.y/isz.y) * zoom;
  vec2 uv = ctr + (v - .5) * res / (isz * s);
  vec2 o = vec2(0.);
  for (int i = 0; i < 5; i++){ float d = texture2D(dep, uv + o).r; o = -(d - .45) * cam * str; }
  vec3 c = texture2D(img, clamp(uv + o, .001, .999)).rgb;
  float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
  vec2 q = v - .5; c *= 1. - dot(q,q) * .55;
  gl_FragColor = vec4(c * bright, 1.);
}`;

async function initGL(){
  gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  const [im, dp] = await Promise.all([load(ASSETS + 'fachada.jpg'), load(ASSETS + 'fachada_depth.png')]);
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['img','dep','res','isz','ctr','cam','zoom','str','bright','sat'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  [im, dp].forEach((src, i) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  gl.uniform1i(U.img, 0); gl.uniform1i(U.dep, 1); gl.uniform2f(U.isz, IMG.w, IMG.h);
  // profundidade num canvas pequeno, para o marcador acompanhar o relevo
  const c2 = document.createElement('canvas'); c2.width = 300; c2.height = 300;
  const x2 = c2.getContext('2d', { willReadFrequently: true }); x2.drawImage(dp, 0, 0, 300, 300); depthPx = x2.getImageData(0, 0, 300, 300).data;
  ok = true; hero.classList.add('kz-gl'); resize();
}
function resize(){
  if (!gl) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
  gl.viewport(0, 0, cv.width, cv.height);
}
addEventListener('resize', resize);

/* mouse / giroscópio */
addEventListener('pointermove', e => { st.tx = e.clientX / innerWidth - .5; st.ty = e.clientY / innerHeight - .5; });
addEventListener('deviceorientation', e => { if (e.gamma != null) { st.tx = Math.max(-.5, Math.min(.5, e.gamma / 40)); st.ty = Math.max(-.5, Math.min(.5, (e.beta - 45) / 50)); } });

const ease = x => 1 - Math.pow(1 - x, 3);
const mix = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mobile = () => innerWidth < 760;

let t0 = performance.now();
function frame(now){
  const t = (now - t0) / 1000;
  const intro = RM ? 1 : ease(clamp(t / 2.6, 0, 1));
  const sp = clamp(scrollY / innerHeight, 0, 1);   // 0 = topo, 1 = hero totalmente coberto
  st.mx += (st.tx - st.mx) * .05; st.my += (st.ty - st.my) * .05;
  const drift = RM ? 0 : 1;
  const camX = (st.mx * .9 + Math.sin(t * .23) * .35 * drift) * 0.018;
  const camY = (st.my * .6 + Math.cos(t * .19) * .25 * drift) * 0.012;
  const zs = ease(sp);
  const zoom = mix(1.32, 1.10, intro) + zs * .10;
  // centro: composição inicial (prédio + placa) indo em direção à porta ao rolar
  const base = mobile() ? [0.47, 0.50] : [0.56, 0.52];
  let cx = mix(base[0], DOOR[0], zs * .25), cy = mix(base[1], DOOR[1], zs * .25);
  const W = cv.clientWidth, H = cv.clientHeight;
  const s = Math.max(W / IMG.w, H / IMG.h) * zoom;
  const hx = .5 * W / (IMG.w * s), hy = .5 * H / (IMG.h * s);
  cx = clamp(cx, hx + .01, 1 - hx - .01); cy = clamp(cy, hy + .01, 1 - hy - .01);
  // o hero recua como um cartão enquanto a página sobe por cima
  stick.style.transform = sp > 0 ? `scale(${1 - zs * .07})` : '';
  stick.style.borderRadius = (zs * 28) + 'px';
  if (ok && sp < 1){
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.ctr, cx, cy); gl.uniform2f(U.cam, camX, camY);
    gl.uniform1f(U.zoom, zoom); gl.uniform1f(U.str, (mobile() ? 1.0 : 1.3));
    gl.uniform1f(U.bright, mix(.35, 1.0, intro) * (1 - zs * .6)); gl.uniform1f(U.sat, mix(.4, 1.05, intro));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // marcador preso à porta, acompanhando o relevo
    const d = depthPx ? depthPx[(Math.round(PIN[1] * 299) * 300 + Math.round(PIN[0] * 299)) * 4] / 255 : .45;
    const k = (mobile() ? 1.0 : 1.3), ux = PIN[0] + (d - .45) * camX * k, uy = PIN[1] + (d - .45) * camY * k;
    const px = (ux - cx) * IMG.w * s + W / 2 + cv.offsetLeft, py = (uy - cy) * IMG.h * s + H / 2;
    pin.classList.toggle('kz-flip', px > innerWidth - 300);
    pin.style.transform = `translate(${px}px,${py}px)`;
    pin.style.opacity = intro > .9 ? String(1 - clamp(sp * 3, 0, 1)) : '0';
  } else if (!ok) pin.style.opacity = '0';
  nav.classList.toggle('kz-solid', scrollY > innerHeight - 90);
  // texto sobe e some ao rolar
  heroIn.style.transform = sp > 0 ? `translateY(${-zs * 90}px)` : ''; heroIn.style.opacity = sp > 0 ? String(1 - clamp(sp * 1.7, 0, 1)) : '';
  document.querySelector('.kz-about-card').style.opacity = sp > 0 ? String(1 - clamp(sp * 2.2, 0, 1)) : '';
  
  requestAnimationFrame(frame);
}
initGL().catch(err => console.warn('2.5D indisponível, usando foto', err)).finally(() => {
  requestAnimationFrame(() => document.documentElement.classList.add('kz-ready'));
  t0 = performance.now(); requestAnimationFrame(frame);
  setTimeout(() => document.querySelectorAll('.kz-rise').forEach(e => { e.style.transitionDelay = '0s'; e.style.transitionDuration = '.25s'; }), 2600);
});
})();
