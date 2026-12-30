(() => {
'use strict';

/* ---------- Edit these if you like ---------- */
const PHOTOS = [
  'Amar 2026-er sobcheye sundor paoa.',
  'Ektu hashi, ar sob kichu sundor.',
  'Angry Bird, naam-e rag, chokhe maya.',
  'Sareer bhaje bhaje ekta shanto golpo.',
  'Ekta phul, ekta benuni, ar tumi.',
  'Simple tumi-o ki special.',
  'Lukochuri cholche? 🐦',
  'Eibar ektu dhora porecho.',
  'Mehedi-r rong, hater upor hat.',
  'Choto choto muhurto, boro smriti.',
  'Ar ei je... Problem.',
  'Problem hoyto Angry Bird-er kothai bhabche.',
  'Problem ar Angry Bird 💙',
  'Amader chotto prithibi.'
];
const INTERLUDES = {           // shown after this photo number
  4: 'Tomar rag-o amader golper ekta mishti part.',
  8: 'Little moments, kept safe here.',
  12: 'Ar ebar... amra dujon. 💙'
};
const SLIDE_MS = 7000, INTERLUDE_MS = 3800, SONG_START = 90;

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Music ---------- */
const song = $('song'), playBtn = $('playBtn'), muteBtn = $('muteBtn'), vol = $('volume'), toast = $('toast');
let actx, gain, analyser, freq, songError = false;

function showError(msg) { toast.textContent = msg; toast.hidden = false; setTimeout(() => toast.hidden = true, 7000); }
function checkDuration() {
  if (isFinite(song.duration) && song.duration < SONG_START) {
    songError = true; song.pause();
    showError('Music error: the audio file is shorter than 90 seconds, so it cannot start at 01:30.');
  }
  return !songError;
}
song.addEventListener('loadedmetadata', checkDuration);
song.addEventListener('error', () => { songError = true; showError('Music error: the song file could not be loaded. Please refresh the page.'); });

function setupAudioGraph() {
  // Web Audio gives a real visualizer and a working volume slider on iOS. Not usable from file://.
  if (actx || !location.protocol.startsWith('http')) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iOS: play even with silent switch
    actx = new AC();
    const src = actx.createMediaElementSource(song);
    gain = actx.createGain(); analyser = actx.createAnalyser(); analyser.fftSize = 64;
    freq = new Uint8Array(analyser.frequencyBinCount);
    src.connect(analyser); analyser.connect(gain); gain.connect(actx.destination);
    song.volume = 1; applyVolume();
  } catch (e) { actx = gain = analyser = null; }
}
function applyVolume() { if (gain) gain.gain.value = +vol.value; else song.volume = +vol.value; }

// Must be called directly from a tap/click.
function playSong(restart) {
  if (songError) return showError('Music is not available right now.');
  setupAudioGraph();
  if (actx && actx.state !== 'running') actx.resume();
  const needSeek = () => restart || song.ended || song.currentTime < SONG_START - .25;
  const start = () => {
    if (!checkDuration()) return;
    if (needSeek()) song.currentTime = SONG_START;
    const p = song.play();
    if (p) p.catch(() => showError('Tap ▶ to start the music.'));
  };
  if (song.readyState >= 1) return start();
  // Metadata not ready: unlock playback silently inside this tap, then seek and play for real.
  song.muted = true;
  song.addEventListener('loadedmetadata', () => { song.pause(); song.muted = false; updateMute(); start(); }, { once: true });
  const p = song.play(); if (p) p.catch(() => {});
  if (song.networkState === HTMLMediaElement.NETWORK_IDLE) { song.load(); song.play().catch(() => {}); }
}

const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function updatePlay() { playBtn.textContent = song.paused ? '▶' : '❚❚'; playBtn.setAttribute('aria-label', song.paused ? 'Play music' : 'Pause music'); }
function updateMute() { muteBtn.textContent = song.muted ? '🔇' : '🔊'; muteBtn.setAttribute('aria-label', song.muted ? 'Unmute' : 'Mute'); }
['play', 'pause', 'ended'].forEach(e => song.addEventListener(e, updatePlay));
// Loop from 01:30 until she pauses it.
song.addEventListener('ended', () => {
  if (songError) return;
  song.currentTime = SONG_START;
  const p = song.play(); if (p) p.catch(updatePlay);
});
song.addEventListener('playing', () => { if (song.currentTime < SONG_START - .5) song.currentTime = SONG_START; });
song.addEventListener('timeupdate', () => {
  if (!song.duration) return;
  $('songBar').style.transform = `scaleX(${Math.max(0, (song.currentTime - SONG_START) / (song.duration - SONG_START))})`;
  playBtn.title = mmss(song.currentTime) + ' / ' + mmss(song.duration);
});
playBtn.onclick = () => song.paused ? playSong(false) : song.pause();
muteBtn.onclick = () => { song.muted = !song.muted; updateMute(); };
vol.oninput = () => { applyVolume(); if (song.muted && +vol.value > 0) { song.muted = false; updateMute(); } };

const viz = $('viz').getContext('2d');
function drawViz(t) {
  viz.clearRect(0, 0, 56, 32);
  if (analyser) analyser.getByteFrequencyData(freq);
  for (let i = 0; i < 9; i++) {
    let v = 0;
    if (!song.paused) v = analyser ? freq[i * 2 + 1] / 255 : .35 + .3 * Math.sin(t / 130 + i * 1.7);
    viz.fillStyle = '#39D5FF';
    viz.fillRect(i * 6 + 1, 32 - Math.max(3, v * 30), 4, Math.max(3, v * 30));
  }
}

/* ---------- Canvases: sky, bursts, fireworks ---------- */
function fit(c) {
  const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
  c.width = w * d; c.height = h * d;
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
  return { c, x, w, h };
}
let sky, burst, fw, stars = [], floaters = [], bits = [], rockets = [], sparks = [], finaleOn = false, nextRocket = 0;
const BLUES = ['#65C9FF', '#39D5FF', '#bdeaff', '#3b82f6', '#F4FAFF'];
const pick = () => BLUES[Math.random() * BLUES.length | 0];

function heartPath(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx, cy + s * .9);
  x.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .8, cy - s * 1.2, cx, cy - s * .4);
  x.bezierCurveTo(cx + s * .8, cy - s * 1.2, cx + s * 1.5, cy - s * .1, cx, cy + s * .9);
  x.fill();
}
function resize() {
  sky = fit($('sky')); burst = fit($('burst')); fw = fit($('fireworks'));
  const k = Math.min(1.6, sky.w / 700 + .5);
  stars = Array.from({ length: 110 * k | 0 }, () => ({ x: rand(0, sky.w), y: rand(0, sky.h), r: rand(.4, 1.6), p: rand(0, 6) }));
  floaters = Array.from({ length: 30 * k | 0 }, (_, i) => ({ x: rand(0, sky.w), y: rand(0, sky.h), s: i % 2 ? rand(5, 11) : rand(1, 2.5), v: rand(.1, .4), p: rand(0, 6), heart: i % 2 === 1 }));
  if (reduced) drawSky(0);
}
function drawSky(t) {
  const x = sky.x; x.clearRect(0, 0, sky.w, sky.h);
  x.fillStyle = '#F4FAFF';
  for (const s of stars) { x.globalAlpha = .35 + .55 * Math.abs(Math.sin(t / 1400 + s.p)); x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); }
  for (const f of floaters) {
    if (!reduced) { f.y -= f.v; if (f.y < -20) { f.y = sky.h + 20; f.x = rand(0, sky.w); } }
    const fx = f.x + Math.sin(t / 1800 + f.p) * 14;
    x.fillStyle = f.heart ? '#65C9FF' : '#39D5FF';
    x.globalAlpha = f.heart ? .38 : .7;
    if (f.heart) heartPath(x, fx, f.y, f.s); else { x.beginPath(); x.arc(fx, f.y, f.s, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
}
function explodeAt(px, py, n) {
  if (reduced) return;
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.28), v = rand(1.5, 7);
    bits.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, s: rand(4, 11), life: 1, c: pick(), heart: i % 2 === 0 });
  }
}
function drawBurst() {
  const x = burst.x; x.clearRect(0, 0, burst.w, burst.h);
  bits = bits.filter(b => (b.life -= .013) > 0);
  for (const b of bits) {
    b.x += b.vx; b.y += b.vy; b.vx *= .97; b.vy = b.vy * .97 + .08;
    x.globalAlpha = b.life; x.fillStyle = b.c;
    if (b.heart) heartPath(x, b.x, b.y, b.s); else { x.beginPath(); x.arc(b.x, b.y, b.s / 4, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
}
function drawFireworks(t) {
  const x = fw.x;
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, fw.w, fw.h);
  x.globalCompositeOperation = 'lighter';
  if (t > nextRocket) { rockets.push({ x: rand(fw.w * .1, fw.w * .9), y: fw.h, ty: rand(fw.h * .08, fw.h * .45), c: pick() }); nextRocket = t + rand(450, 1100); }
  rockets = rockets.filter(r => {
    r.y -= 8; x.fillStyle = r.c; x.fillRect(r.x, r.y, 2, 8);
    if (r.y > r.ty) return true;
    for (let i = 0; i < 55; i++) { const a = i / 55 * 6.283, v = rand(1, 4); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: r.c }); }
    return false;
  });
  sparks = sparks.filter(s => (s.life -= .014) > 0);
  for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vx *= .98; s.vy = s.vy * .98 + .035; x.globalAlpha = s.life; x.fillStyle = s.c; x.beginPath(); x.arc(s.x, s.y, 1.8, 0, 7); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
}
function loop(t) {
  if (!reduced) { drawSky(t); drawBurst(); if (finaleOn) drawFireworks(t); }
  if (!$('player').hidden) drawViz(reduced ? 0 : t);
  requestAnimationFrame(loop);
}

/* ---------- Slideshow ---------- */
const stage = $('stage'), interlude = $('interlude'), slideBar = $('slideBar');
const src = i => `assets/photos/${String(i + 1).padStart(2, '0')}.jpg`;
const slides = [], thumbs = [];
let cur = 0, userPaused = false, visible = false, elapsed = 0, inInterlude = false, last = 0;

PHOTOS.forEach((cap, i) => {
  const s = document.createElement('div'); s.className = 'slide'; s.setAttribute('aria-hidden', 'true');
  s.style.setProperty('--x', (i % 2 ? 1.2 : -1.2) + '%'); s.style.setProperty('--y', (i % 3 ? -1 : 1) + '%');
  const img = new Image(); img.alt = `Memory ${i + 1} of ${PHOTOS.length}`; img.draggable = false;
  img.onerror = () => showError(`Photo ${i + 1} could not be loaded.`);
  img.src = src(i); s.append(img); $('slides').append(s); slides.push(s);
  const b = document.createElement('button'); b.setAttribute('aria-label', 'Show photo ' + (i + 1));
  const th = new Image(); th.src = src(i); th.alt = ''; b.append(th); b.onclick = () => show(i); $('timeline').append(b); thumbs.push(b);
});

function show(i) {
  cur = (i + slides.length) % slides.length; elapsed = 0; inInterlude = false;
  interlude.classList.remove('on');
  slides.forEach((s, n) => { s.classList.toggle('on', n === cur); s.setAttribute('aria-hidden', n !== cur); if (n !== cur) setTimeout(() => { if (n !== cur) s.classList.remove('kb'); }, 1300); });
  const s = slides[cur]; s.classList.remove('kb'); void s.offsetWidth; s.classList.add('kb');
  $('backdrop').src = src(cur);
  $('caption').textContent = PHOTOS[cur];
  $('counter').textContent = `${cur + 1} / ${slides.length}`;
  thumbs.forEach((b, n) => b.setAttribute('aria-current', n === cur));
  const tl = $('timeline'), b = thumbs[cur];
  tl.scrollTo({ left: b.offsetLeft - tl.offsetLeft - tl.clientWidth / 2 + 26, behavior: reduced ? 'auto' : 'smooth' });
}
function tick(now) {
  const dt = Math.min(now - (last || now), 100); last = now;
  if (visible && !userPaused && !document.hidden) {
    elapsed += dt;
    if (inInterlude) { if (elapsed >= INTERLUDE_MS) show(cur + 1); }
    else if (elapsed >= SLIDE_MS) {
      const msg = INTERLUDES[cur + 1];
      if (msg) { inInterlude = true; elapsed = 0; interlude.firstElementChild.textContent = msg; interlude.classList.add('on'); }
      else show(cur + 1);
    }
  }
  slideBar.style.transform = `scaleX(${inInterlude ? 1 : Math.min(1, elapsed / SLIDE_MS)})`;
  requestAnimationFrame(tick);
}
function setPaused(p) { userPaused = p; $('pauseBtn').textContent = p ? 'Resume' : 'Pause'; stage.classList.toggle('paused', p); }
$('pauseBtn').onclick = () => setPaused(!userPaused);
$('prevBtn').onclick = () => show(cur - 1);
$('nextBtn').onclick = () => show(cur + 1);
stage.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
let sx = null, sy = 0;
stage.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
stage.addEventListener('pointerup', e => {
  if (sx === null) return;
  const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
});
stage.addEventListener('pointercancel', () => sx = null);

/* ---------- Story typing, letter, heart ---------- */
let run = 0; // bumps on replay so old typing loops stop
const notes = [...document.querySelectorAll('.type')].map(el => {
  const text = el.textContent.trim();
  el.textContent = '';
  const ghost = document.createElement('span'), typed = document.createElement('span');
  ghost.className = 'ghost'; ghost.textContent = text; typed.className = 'typed'; typed.setAttribute('aria-hidden', 'true');
  el.setAttribute('aria-label', text); el.append(ghost, typed);
  return { el, text, typed };
});
function typeNote(n) {
  n.el.classList.add('on');
  if (reduced) return n.typed.textContent = n.text;
  const chars = Array.from(n.text), mine = run; let i = 0;
  (function step() { if (mine !== run) return; n.typed.textContent = chars.slice(0, ++i).join(''); if (i < chars.length) setTimeout(step, 28); })();
}
document.querySelectorAll('.paper p').forEach((p, i) => p.style.transitionDelay = i * .7 + 's');
function observe() {
  const once = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const n = notes.find(n => n.el === e.target);
    if (n) typeNote(n); else e.target.classList.add('on');
    once.unobserve(e.target);
  }), { threshold: .25 });
  notes.forEach(n => once.observe(n.el));
  once.observe($('paper'));
}
new IntersectionObserver(es => visible = es[0].isIntersecting, { threshold: .4 }).observe(stage);
new IntersectionObserver(es => { finaleOn = es[0].isIntersecting; }, { threshold: .15 }).observe($('finale'));

$('bigHeart').onclick = () => {
  const r = $('bigHeart').getBoundingClientRect();
  explodeAt(r.left + r.width / 2, r.top + r.height / 2, 80);
  $('heartMsg').classList.add('on');
  $('secretBtn').hidden = false;
};
$('secretBtn').onclick = () => {
  const on = $('secretMsg').classList.toggle('on');
  $('secretBtn').setAttribute('aria-expanded', on);
};

/* ---------- Open + replay ---------- */
let opened = false;
$('openBtn').onclick = () => {
  if (opened) return; opened = true;
  playSong(true);
  $('envelope').classList.add('open'); $('opening').classList.add('opening');
  const r = $('envelope').getBoundingClientRect();
  setTimeout(() => explodeAt(r.left + r.width / 2, r.top, 36), 700);
  setTimeout(() => $('opening').classList.add('leaving'), reduced ? 0 : 2100);
  setTimeout(() => {
    $('opening').hidden = true; $('story-root').hidden = false; $('player').hidden = false;
    document.body.classList.remove('locked'); scrollTo({ top: 0, behavior: 'instant' });
    resize(); show(0); observe(); $('galleryTitle').focus({ preventScroll: true });
    if (!reduced) $('story-root').animate([{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 1100, fill: 'backwards' });
  }, reduced ? 200 : 3200);
};
$('replayBtn').onclick = () => {
  run++; playSong(true); setPaused(false); show(0);
  notes.forEach(n => { n.el.classList.remove('on'); n.typed.textContent = ''; });
  ['paper', 'heartMsg', 'secretMsg'].forEach(id => $(id).classList.remove('on'));
  $('secretBtn').hidden = true;
  scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  setTimeout(observe, reduced ? 100 : 1200);
};
$('musicAgainBtn').onclick = () => playSong(true);

addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  $('progress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
}, { passive: true });
let lastW = innerWidth, rt;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== lastW || !reduced) { lastW = innerWidth; resize(); } }, 250); });

/* ---------- Loading screen ---------- */
const ready = Promise.all([
  ...slides.slice(0, 3).map(s => s.firstElementChild.decode().catch(() => {})),
  new Promise(res => song.readyState >= 1 ? res() : song.addEventListener('loadedmetadata', res, { once: true }))
]);
Promise.race([ready, new Promise(res => setTimeout(res, 6000))]).then(() => $('loader').classList.add('done'));

resize(); requestAnimationFrame(loop); requestAnimationFrame(tick);
})();
