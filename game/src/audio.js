// 轻量本地 WebAudio 合成音效 + 氛围 BGM（不依赖外部音频文件与网络）
let ctx = null;
let enabledSfx = true;
let enabledBgm = true;
let bgmTimer = null;
let bgmNodes = [];
let lastPlay = {};

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch (e) { ctx = null; }
  return ctx;
}
export function setAudioEnabled(bgm, sfx) {
  enabledBgm = !!bgm; enabledSfx = !!sfx;
  if (!enabledBgm) stopBgm(); else startBgm();
}
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
  if (enabledBgm) startBgm();
}
function throttle(name, ms) {
  const now = Date.now();
  if (lastPlay[name] && now - lastPlay[name] < ms) return false;
  lastPlay[name] = now;
  return true;
}
export function sfx(name) {
  if (!enabledSfx) return;
  const c = ensureCtx();
  if (!c || c.state === 'suspended') return;
  try {
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g); g.connect(c.destination);
    let freq = 440, dur = 0.08, type = 'triangle', vol = 0.05;
    switch (name) {
      case 'click': freq = 520; dur = 0.05; type = 'square'; vol = 0.035; break;
      case 'arrow': if (!throttle('arrow', 70)) return; freq = 760; dur = 0.06; type = 'triangle'; vol = 0.028; break;
      case 'hit': if (!throttle('hit', 60)) return; freq = 180; dur = 0.06; type = 'sawtooth'; vol = 0.03; break;
      case 'explode': freq = 90; dur = 0.28; type = 'sawtooth'; vol = 0.08; break;
      case 'coin': freq = 980; dur = 0.09; type = 'sine'; vol = 0.04; break;
      case 'build': freq = 330; dur = 0.14; type = 'triangle'; vol = 0.06; break;
      case 'upgrade': freq = 620; dur = 0.18; type = 'triangle'; vol = 0.06; break;
      case 'ult': freq = 220; dur = 0.55; type = 'sawtooth'; vol = 0.07; break;
      case 'boss': freq = 110; dur = 0.7; type = 'sawtooth'; vol = 0.08; break;
      case 'warning': freq = 880; dur = 0.16; type = 'square'; vol = 0.045; break;
      case 'victory': freq = 523; dur = 0.6; type = 'triangle'; vol = 0.07; break;
      case 'defeat': freq = 140; dur = 0.7; type = 'sawtooth'; vol = 0.06; break;
      case 'sweep': freq = 700; dur = 0.15; type = 'sine'; vol = 0.05; break;
      case 'gong': freq = 196; dur = 0.9; type = 'sine'; vol = 0.07; break;
      default: break;
    }
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (name === 'victory' || name === 'upgrade') o.frequency.linearRampToValueAtTime(freq * 1.5, t + dur * 0.6);
    if (name === 'defeat' || name === 'explode') o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.4), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
export function startBgm() {
  if (!enabledBgm || bgmTimer) return;
  const c = ensureCtx();
  if (!c || c.state === 'suspended') return;
  // 悠远五声音阶拨弦循环（柔弱背景）
  const notes = [196, 220, 261.6, 293.7, 329.6, 293.7, 261.6, 220, 196, 164.8, 220, 261.6];
  let idx = 0;
  const playNote = () => {
    if (!enabledBgm || !ctx || ctx.state === 'suspended') return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(notes[idx % notes.length], t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.022, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 1.8);
      if (idx % 4 === 0) {
        const o2 = ctx.createOscillator(), g2 = ctx.createGain();
        o2.type = 'sine'; o2.frequency.setValueAtTime(notes[idx % notes.length] / 2, t);
        g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.018, t + 0.4); g2.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        o2.connect(g2); g2.connect(ctx.destination); o2.start(t); o2.stop(t + 2.5);
      }
    } catch (e) {}
    idx++;
  };
  playNote();
  bgmTimer = setInterval(playNote, 1350);
}
export function stopBgm() {
  if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
}
