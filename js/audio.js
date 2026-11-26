/* ============================================================
   Остров знаний — звук, музыка и озвучка (веб-превью)
   ============================================================ */
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;
  let settings = { musicOn: true, sfxOn: true, voiceOn: true };
  let musicWanted = false;

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, delay, duration, type, volume, endFreq) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume || 0.12), t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  function sfx(name) {
    if (!settings.sfxOn) return;
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    switch (name) {
      case 'tap':
        tone(620, 0, 0.06, 'sine', 0.06);
        break;
      case 'open':
        tone(520, 0, 0.08, 'sine', 0.07);
        tone(780, 0.06, 0.10, 'sine', 0.06);
        break;
      case 'close':
        tone(420, 0, 0.07, 'sine', 0.05);
        break;
      case 'correct':
        tone(659.25, 0, 0.12, 'triangle', 0.10);
        tone(783.99, 0.10, 0.14, 'triangle', 0.10);
        tone(1046.5, 0.22, 0.22, 'triangle', 0.09);
        break;
      case 'wrong':
        tone(196, 0, 0.14, 'triangle', 0.09, 150);
        tone(164, 0.12, 0.18, 'sine', 0.07, 120);
        break;
      case 'star':
        tone(1046.5, 0, 0.10, 'sine', 0.07);
        tone(1318.5, 0.08, 0.14, 'sine', 0.06);
        tone(1568, 0.17, 0.20, 'sine', 0.05);
        break;
      case 'coin':
        tone(880, 0, 0.07, 'square', 0.04);
        tone(1174.7, 0.06, 0.12, 'square', 0.035);
        break;
      case 'quest':
        tone(523.25, 0, 0.16, 'triangle', 0.09);
        tone(659.25, 0.14, 0.16, 'triangle', 0.09);
        tone(783.99, 0.28, 0.18, 'triangle', 0.09);
        tone(1046.5, 0.44, 0.32, 'triangle', 0.10);
        break;
      case 'unlock':
        tone(392, 0, 0.18, 'sine', 0.07);
        tone(523.25, 0.15, 0.18, 'sine', 0.07);
        tone(659.25, 0.30, 0.20, 'sine', 0.07);
        tone(783.99, 0.46, 0.38, 'sine', 0.08);
        break;
      default:
        tone(520, 0, 0.06, 'sine', 0.05);
    }
  }

  const MELODY = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.00, 698.46,
    659.25, 783.99, 987.77, 783.99,
    587.33, 698.46, 783.99, 698.46
  ];

  function musicTick() {
    if (!ctx || !settings.musicOn || !musicWanted) return;
    if (ctx.state === 'suspended') return;
    const n = MELODY[musicStep % MELODY.length];
    musicStep++;
    tone(n, 0, 0.55, 'triangle', 0.022);
    if (musicStep % 4 === 0) tone(n / 2, 0.02, 1.1, 'sine', 0.016);
  }

  function startMusic() {
    musicWanted = true;
    if (!settings.musicOn) return;
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    if (musicTimer) return;
    musicTimer = window.setInterval(musicTick, 1150);
    window.setTimeout(musicTick, 120);
  }

  function stopMusic() {
    musicWanted = false;
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setSettings(saveData) {
    settings.musicOn = !!saveData.musicOn;
    settings.sfxOn = !!saveData.sfxOn;
    settings.voiceOn = !!saveData.voiceOn;
    if (!settings.musicOn) {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    } else if (musicWanted && !musicTimer) {
      startMusic();
    }
    if (!settings.voiceOn) stopSpeaking();
  }

  let lastVoice = null;

  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const ru = voices.filter(function (v) { return (v.lang || '').toLowerCase().indexOf('ru') === 0; });
    if (!ru.length) return null;
    const preferred = ru.find(function (v) { return /irina|milena|alena|pavel|dmitry/i.test(v.name); });
    return preferred || ru[0];
  }

  function speak(text) {
    if (!settings.voiceOn || !text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' ').trim());
      const v = lastVoice || pickVoice();
      if (v) {
        lastVoice = v;
        u.voice = v;
      }
      u.lang = 'ru-RU';
      u.rate = 0.92;
      u.pitch = 1.04;
      u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {
      /* озвучка не критична */
    }
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = function () {
      lastVoice = pickVoice();
    };
  }

  document.addEventListener('pointerdown', function () {
    init();
  }, { passive: true });

  window.addEventListener('pagehide', function () {
    stopSpeaking();
  });

  window.OstrovAudio = {
    init: init,
    sfx: sfx,
    speak: speak,
    stopSpeaking: stopSpeaking,
    setSettings: setSettings,
    startMusic: startMusic,
    stopMusic: stopMusic
  };
})();
