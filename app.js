/* ============================================================
   Остров знаний — веб-превью
   Интерактивный макет острова, заданий и родительского раздела.
   ============================================================ */
(function () {
  'use strict';

  const D = window.OstrovData;
  const A = window.OstrovAudio;

  let save = D.load();

  const state = {
    playing: false,
    modalOpen: false,
    activeTask: null,
    player: { x: 540, y: 1210 },
    target: null,
    moveCb: null,
    facing: 1,
    fox: { x: 606, y: 1254 },
    nearNpc: null,
    pendingNpc: null,
    lastFrame: 0,
    saveTicker: 0,
    resting: false,
    settingsFrom: 'title',
    pinMode: null,
    pinInput: '',
    pinFirst: '',
    pinMessage: '',
    pinAfter: null,
    pinTimer: null,
    resultContext: null,
    pendingQuestComplete: null,
    pendingLighthouse: false,
    parentFrom: 'title',
    toastTimer: null
  };

  const el = {};

  function refs() {
    el.titleScreen = document.getElementById('titleScreen');
    el.heroRow = document.getElementById('heroRow');
    el.playBtn = document.getElementById('playBtn');
    el.playText = document.getElementById('playText');
    el.parentsBtn = document.getElementById('parentsBtn');
    el.settingsBtn = document.getElementById('settingsBtn');
    el.hud = document.getElementById('hud');
    el.coinCount = document.getElementById('coinCount');
    el.starCount = document.getElementById('starCount');
    el.soundBtn = document.getElementById('soundBtn');
    el.hudSettingsBtn = document.getElementById('hudSettingsBtn');
    el.questChip = document.getElementById('questChip');
    el.questsBtn = document.getElementById('questsBtn');
    el.awardsBtn = document.getElementById('awardsBtn');
    el.talkBtn = document.getElementById('talkBtn');
    el.modalLayer = document.getElementById('modalLayer');
    el.modalCard = document.getElementById('modalCard');
    el.modalBackdrop = document.getElementById('modalBackdrop');
    el.toast = document.getElementById('toast');
    el.confetti = document.getElementById('confetti');
    el.player = document.getElementById('player');
    el.playerFlip = document.getElementById('playerFlip');
    el.playerBob = document.getElementById('playerBob');
    el.fox = document.getElementById('fox');
    el.foxFlip = document.getElementById('foxFlip');
    el.foxBob = document.getElementById('foxBob');
    el.islandSvg = document.getElementById('islandSvg');
    el.gate = document.getElementById('gate');
    el.lighthouseBeam = document.getElementById('lighthouseBeam');
    el.bridgeFixed = document.getElementById('bridgeFixed');
    el.gardenFlowers = document.getElementById('gardenFlowers');
    el.orchardReward = document.getElementById('orchardReward');
  }

  function init() {
    refs();
    A.setSettings(save);
    renderHeroes();
    updateHeroVisual();
    refreshWorld();
    refreshHud();
    bindEvents();
    setupPreviewParams();
    window.requestAnimationFrame(loop);
    window.setInterval(tickPlayTime, 1000);
  }

  function saveNow() {
    D.save(save);
  }

  function showToast(message, iconName, ms) {
    window.clearTimeout(state.toastTimer);
    el.toast.innerHTML = (iconName ? D.icon(iconName, 'toast-ico') : '') + '<span>' + message + '</span>';
    el.toast.classList.add('show');
    state.toastTimer = window.setTimeout(function () {
      el.toast.classList.remove('show');
    }, ms || 2600);
  }

  function showAchievementToasts(list) {
    (list || []).forEach(function (def, i) {
      window.setTimeout(function () {
        showToast('Новая награда: ' + def.title, def.icon, 3200);
        A.sfx('star');
      }, 600 + i * 850);
    });
  }

  function showConfetti() {
    el.confetti.innerHTML = '';
    const colors = ['#FFD34E', '#FF8FB1', '#5CC85A', '#4E9BE8', '#FF9F43', '#A77BE8'];
    for (let i = 0; i < 46; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti-piece';
      piece.style.left = (Math.random() * 100) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.5) + 's';
      piece.style.animationDuration = (1.8 + Math.random() * 1.4) + 's';
      piece.style.width = (6 + Math.random() * 7) + 'px';
      piece.style.height = (10 + Math.random() * 8) + 'px';
      el.confetti.appendChild(piece);
    }
    window.setTimeout(function () { el.confetti.innerHTML = ''; }, 3600);
  }

  /* ============================ TITLE ============================ */

  function renderHeroes() {
    el.heroRow.innerHTML = D.HEROES.map(function (hero, i) {
      const selected = i === save.heroIndex;
      return '<button class="hero-card' + (selected ? ' selected' : '') + '" data-hero="' + i + '" aria-pressed="' + selected + '">' +
        '<span class="avatar">' +
        '<svg viewBox="0 0 100 100" style="color:' + hero.shirt + ';--skin:' + hero.skin + ';--hair:' + hero.hair + '">' +
        '<use href="#p-kid"></use></svg></span>' +
        '<span>' + hero.name + '</span>' +
        '</button>';
    }).join('');
  }

  function selectHero(index) {
    if (index < 0 || index >= D.HEROES.length) return;
    save.heroIndex = index;
    saveNow();
    updateHeroVisual();
    renderHeroes();
    A.sfx('tap');
  }

  function updateHeroVisual() {
    const hero = D.hero(save);
    el.player.style.setProperty('--shirt', hero.shirt);
    el.player.style.setProperty('--skin', hero.skin);
    el.player.style.setProperty('--hair', hero.hair);
  }

  function refreshHud() {
    el.coinCount.textContent = String(save.coins);
    el.starCount.textContent = String(save.stars);
    const use = el.soundBtn.querySelector('use');
    if (use) use.setAttribute('href', save.sfxOn ? '#i-speaker' : '#i-sound-off');

    let active = null;
    D.QUESTS.forEach(function (q) {
      const p = save.quests[q.id];
      if (p.accepted && !p.completed) active = { quest: q, progress: p };
    });
    if (active) {
      const npc = D.NPCS[active.quest.npcId];
      el.questChip.textContent = npc.name + ' · ' + active.progress.done + '/' + active.quest.skills.length;
    } else {
      el.questChip.textContent = 'Задания · ' + D.completedQuestCount(save) + '/' + D.QUESTS.length;
    }

    if (state.playing && !state.modalOpen && state.nearNpc) {
      el.talkBtn.textContent = 'Поговорить · ' + D.NPCS[state.nearNpc].name;
      el.talkBtn.classList.remove('hidden');
    } else {
      el.talkBtn.classList.add('hidden');
    }

    if (el.playText) {
      el.playText.textContent = save.totalTasks > 0 ? 'Продолжить' : 'Играть';
    }
  }

  function refreshWorld() {
    D.QUESTS.forEach(function (q) {
      const marker = document.getElementById('marker-' + q.npcId);
      if (!marker) return;
      const p = save.quests[q.id];
      const text = marker.querySelector('text');
      const circle = marker.querySelector('circle');
      if (text) text.textContent = p.completed ? '✓' : '!';
      if (circle) circle.setAttribute('fill', p.completed ? '#5CC85A' : '#FFD34E');
    });
    if (el.bridgeFixed) el.bridgeFixed.classList.toggle('hidden', !save.quests.bobr.completed);
    if (el.gardenFlowers) el.gardenFlowers.classList.toggle('hidden', !save.quests.mila.completed);
    if (el.orchardReward) el.orchardReward.classList.toggle('hidden', !save.quests.misha.completed);
    if (el.gate) el.gate.classList.toggle('open', !!save.lighthouseOpen);
    if (el.lighthouseBeam) el.lighthouseBeam.classList.toggle('hidden', !save.lighthouseOpen);
    updateHeroVisual();
    refreshHud();
  }

  function startGame(opts) {
    opts = opts || {};
    state.playing = true;
    state.resting = false;
    el.titleScreen.classList.add('hidden');
    el.hud.classList.remove('hidden');
    A.setSettings(save);
    A.startMusic();
    updateHeroVisual();
    refreshHud();
    refreshWorld();

    if (!save.tutorialDone && !opts.skipIntro) {
      openFoxIntro();
    } else if (!opts.quiet) {
      showToast('Нажми на землю, чтобы идти', 'paw');
    }

    if (save.dailyLimitMinutes > 0 && save.playSecondsToday >= save.dailyLimitMinutes * 60) {
      state.resting = true;
      A.stopMusic();
      showRest();
    }
  }

  function goTitle() {
    state.playing = false;
    state.resting = false;
    state.nearNpc = null;
    state.pendingNpc = null;
    state.target = null;
    el.hud.classList.add('hidden');
    el.titleScreen.classList.remove('hidden');
    A.stopMusic();
    A.stopSpeaking();
    renderHeroes();
    refreshHud();
    saveNow();
  }

  function openFoxIntro() {
    const text = 'Привет! Я Рыжик, твой проводник. Это Остров знаний. Здесь живут Миша, Бобр и бабушка Мила — у каждого есть интересное задание. Нажимай на землю, чтобы идти, и подходи к друзьям!';
    openModal(
      '<div class="modal-head">' +
      '<div class="dialogue-top">' +
      '<svg class="portrait" viewBox="0 0 100 100"><use href="#p-fox"></use></svg>' +
      '<div><div class="npc-name">Рыжик</div><div class="npc-role">Лисёнок-проводник</div></div>' +
      '</div>' +
      '<button class="icon-btn" data-action="fox-start" aria-label="Начать">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="dialogue-text">' + text + '</div>' +
      '<div class="dialogue-actions">' +
      '<button class="btn btn-primary" data-action="fox-start">Пойдём!</button>' +
      '</div>',
      { bottom: true }
    );
    A.speak(text);
  }

  /* ============================ WORLD / MOVEMENT ============================ */

  function updatePlayerTransform() {
    el.player.setAttribute('transform', 'translate(' + state.player.x.toFixed(1) + ',' + state.player.y.toFixed(1) + ')');
    if (state.facing < 0) el.playerFlip.setAttribute('transform', 'scale(-1,1)');
    else el.playerFlip.removeAttribute('transform');
  }

  function updateFoxTransform() {
    el.fox.setAttribute('transform', 'translate(' + state.fox.x.toFixed(1) + ',' + state.fox.y.toFixed(1) + ')');
    if (state.facing < 0) el.foxFlip.setAttribute('transform', 'scale(-1,1)');
    else el.foxFlip.removeAttribute('transform');
  }

  function clampWalk(x, y) {
    const cx = 555, cy = 1155, rx = 400, ry = 270;
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 0.93) {
      x = cx + (dx / d) * rx * 0.93;
      y = cy + (dy / d) * ry * 0.93;
    }
    return { x: Math.max(175, Math.min(950, x)), y: Math.max(880, Math.min(1395, y)) };
  }

  function moveTo(x, y, cb) {
    const p = clampWalk(x, y);
    state.target = { x: p.x, y: p.y };
    state.moveCb = cb || null;
    state.pendingNpc = null;
    el.playerBob.classList.add('walking');
    el.foxBob.classList.add('walking');
    setNearNpc(null);
  }

  function stopMoving() {
    state.target = null;
    state.moveCb = null;
    el.playerBob.classList.remove('walking');
    el.foxBob.classList.remove('walking');
  }

  function loop(ts) {
    if (!state.lastFrame) state.lastFrame = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - state.lastFrame) / 1000));
    state.lastFrame = ts;

    if (state.target) {
      const dx = state.target.x - state.player.x;
      const dy = state.target.y - state.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const step = 255 * dt;
      if (Math.abs(dx) > 2) state.facing = dx > 0 ? 1 : -1;
      if (dist <= step || dist < 1) {
        state.player.x = state.target.x;
        state.player.y = state.target.y;
        const cb = state.moveCb;
        state.target = null;
        state.moveCb = null;
        el.playerBob.classList.remove('walking');
        el.foxBob.classList.remove('walking');
        updatePlayerTransform();
        if (cb) cb();
      } else {
        state.player.x += dx / dist * step;
        state.player.y += dy / dist * step;
        updatePlayerTransform();
      }
    }

    const foxTargetX = state.player.x - state.facing * 68;
    const foxTargetY = state.player.y + 38;
    state.fox.x += (foxTargetX - state.fox.x) * Math.min(1, dt * 5.2);
    state.fox.y += (foxTargetY - state.fox.y) * Math.min(1, dt * 5.2);
    updateFoxTransform();

    if (state.playing && !state.modalOpen) {
      const near = nearestNpc();
      if (near !== state.nearNpc) setNearNpc(near);
    }

    window.requestAnimationFrame(loop);
  }

  function nearestNpc() {
    let best = null;
    let bestDist = 165;
    D.QUESTS.forEach(function (q) {
      const npc = D.NPCS[q.npcId];
      const dx = npc.x - state.player.x;
      const dy = npc.y - state.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = q.npcId;
      }
    });
    return best;
  }

  function setNearNpc(npcId) {
    state.nearNpc = npcId;
    refreshHud();
  }

  function approachNpc(npcId) {
    if (!state.playing || state.modalOpen) return;
    const npc = D.NPCS[npcId];
    if (!npc) return;
    const dx = npc.x - state.player.x;
    const dy = npc.y - state.player.y;
    if (Math.sqrt(dx * dx + dy * dy) < 135) {
      openNpcDialogue(npcId);
      return;
    }
    state.pendingNpc = npcId;
    moveTo(npc.x, npc.y + 82, function () {
      state.pendingNpc = null;
      openNpcDialogue(npcId);
    });
  }

  function islandClick(e) {
    if (!state.playing || state.modalOpen) return;
    if (!el.islandSvg) return;
    const pt = el.islandSvg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = el.islandSvg.getScreenCTM();
    if (!ctm) return;
    const p = pt.matrixTransform(ctm.inverse());
    if (p.y < 820) return;
    state.pendingNpc = null;
    moveTo(p.x, p.y);
    A.sfx('tap');
  }

  /* ============================ MODAL ============================ */

  function openModal(html, opts) {
    opts = opts || {};
    if (state.activeTask && !opts.keepTask) {
      state.activeTask.destroy();
      state.activeTask = null;
    }
    el.modalLayer.className = 'modal-layer' + (opts.bottom ? ' bottom' : '') + (opts.full ? ' full' : '');
    el.modalCard.className = 'modal-card' + (opts.cardClass ? ' ' + opts.cardClass : '');
    el.modalCard.innerHTML = html;
    el.modalLayer.classList.remove('hidden');
    el.modalCard.scrollTop = 0;
    state.modalOpen = true;
    el.talkBtn.classList.add('hidden');
    if (!opts.silent) A.sfx('open');
  }

  function closeModal(opts) {
    opts = opts || {};
    if (state.activeTask) {
      state.activeTask.destroy();
      state.activeTask = null;
    }
    el.modalLayer.classList.add('hidden');
    el.modalCard.innerHTML = '';
    state.modalOpen = false;
    A.stopSpeaking();
    if (!opts.silent) A.sfx('close');
    if (state.playing && state.nearNpc) {
      el.talkBtn.textContent = 'Поговорить · ' + D.NPCS[state.nearNpc].name;
      el.talkBtn.classList.remove('hidden');
    }
  }

  /* ============================ EVENTS ============================ */

  function bindEvents() {
    el.heroRow.addEventListener('click', function (e) {
      const card = e.target.closest('[data-hero]');
      if (card) selectHero(Number(card.getAttribute('data-hero')));
    });

    el.playBtn.addEventListener('click', function () {
      A.init();
      A.sfx('tap');
      startGame();
    });
    el.parentsBtn.addEventListener('click', function () {
      state.parentFrom = 'title';
      openParents();
    });
    el.settingsBtn.addEventListener('click', function () {
      openSettings('title');
    });

    el.soundBtn.addEventListener('click', function () {
      const turnOn = !save.sfxOn;
      save.sfxOn = turnOn;
      save.voiceOn = turnOn;
      saveNow();
      A.setSettings(save);
      refreshHud();
      A.sfx('tap');
      showToast(turnOn ? 'Звук включён' : 'Звук выключен', turnOn ? 'speaker' : 'soundOff');
    });

    el.hudSettingsBtn.addEventListener('click', function () {
      openSettings('game');
    });
    el.questsBtn.addEventListener('click', function () {
      openQuestLog();
    });
    el.questChip.addEventListener('click', function () {
      openQuestLog();
    });
    el.awardsBtn.addEventListener('click', function () {
      openAwards();
    });
    el.talkBtn.addEventListener('click', function () {
      if (state.nearNpc) openNpcDialogue(state.nearNpc);
    });

    el.islandSvg.addEventListener('click', islandClick);

    document.querySelectorAll('.npc').forEach(function (npcEl) {
      npcEl.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!state.playing || state.modalOpen) return;
        approachNpc(npcEl.getAttribute('data-npc'));
      });
    });

    el.gate.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!state.playing || state.modalOpen) return;
      if (!save.lighthouseOpen) {
        showToast('Собери 12 звёзд, чтобы открыть маяк', 'lock', 3000);
        A.sfx('wrong');
      } else {
        openLighthouseInfo();
      }
    });

    el.modalCard.addEventListener('click', handleModalClick);
    el.modalBackdrop.addEventListener('click', function () {
      if (state.activeTask) {
        showToast('Нажми «Выйти», чтобы прервать задание', 'paw');
        return;
      }
      closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.modalOpen) {
        if (state.activeTask) {
          showToast('Нажми «Выйти», чтобы прервать задание', 'paw');
          return;
        }
        closeModal();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        A.stopSpeaking();
        saveNow();
      }
    });
    window.addEventListener('beforeunload', saveNow);
  }

  function handleModalClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    const questId = target.getAttribute('data-quest');
    const key = target.getAttribute('data-key');
    const value = target.getAttribute('data-value');

    switch (action) {
      case 'close':
      case 'npc-close':
      case 'quests-close':
      case 'awards-close':
      case 'settings-close':
      case 'parents-close':
        closeModal();
        break;
      case 'fox-start':
        save.tutorialDone = true;
        saveNow();
        closeModal({ silent: true });
        showToast('Нажми на землю, чтобы идти', 'paw');
        break;
      case 'npc-accept':
        acceptQuest(questId);
        break;
      case 'npc-continue':
        closeModal({ silent: true });
        startNextTask(questId);
        break;
      case 'npc-practice':
        closeModal({ silent: true });
        startPractice(questId);
        break;
      case 'result-next':
        resultNext();
        break;
      case 'result-island': {
        const opened = state.pendingLighthouse;
        state.resultContext = null;
        state.pendingQuestComplete = null;
        state.pendingLighthouse = false;
        closeModal({ silent: true });
        if (opened) {
          window.setTimeout(function () { openLighthouseInfo(); }, 260);
        } else {
          showToast('Отдохни немного — и снова в путь!', 'paw');
        }
        break;
      }
      case 'quest-complete-close':
        closeQuestComplete();
        break;
      case 'lighthouse-close':
        closeModal({ silent: true });
        break;
      case 'quest-start':
        startQuestFromLog(questId);
        break;
      case 'settings-toggle':
        toggleSetting(key);
        break;
      case 'settings-title':
        closeModal({ silent: true });
        goTitle();
        break;
      case 'pin-key':
        pinKey(value);
        break;
      case 'pin-close':
        window.clearTimeout(state.pinTimer);
        state.pinMode = null;
        state.pinAfter = null;
        closeModal();
        break;
      case 'limit':
        selectLimit(Number(value));
        break;
      case 'parent-change-pin':
        startPin('create', 'parent');
        break;
      case 'parent-reset':
        openResetConfirm();
        break;
      case 'reset-confirm':
        resetProgress();
        break;
      case 'reset-cancel':
        openParentPanel();
        break;
      case 'rest-parent':
        state.pinAfter = 'rest-add';
        startPin(save.parentPin ? 'enter' : 'create', 'rest-add');
        break;
      case 'rest-title':
        closeModal({ silent: true });
        goTitle();
        break;
      case 'lighthouse-open':
        openLighthouseInfo();
        break;
      default:
        break;
    }
  }

  function tickPlayTime() {
    if (!state.playing || document.hidden || state.resting) return;
    save.playSecondsTotal++;
    save.playSecondsToday++;
    state.saveTicker++;
    if (state.saveTicker >= 10) {
      state.saveTicker = 0;
      saveNow();
    }
    if (save.dailyLimitMinutes > 0 && save.playSecondsToday >= save.dailyLimitMinutes * 60) {
      state.resting = true;
      A.stopMusic();
      saveNow();
      showRest();
    }
  }

  /* ============================ NPC / QUESTS ============================ */

  function openNpcDialogue(npcId) {
    if (!state.playing) return;
    const npc = D.NPCS[npcId];
    const q = D.questForNpc(npcId);
    if (!npc || !q) return;
    const p = save.quests[q.id];
    let text;
    let primaryAction;
    let primaryLabel;
    if (p.completed) {
      text = q.completeText + ' ' + q.practice;
      primaryAction = 'npc-practice';
      primaryLabel = 'Потренироваться';
    } else if (p.accepted) {
      text = p.done > 0 ? q.progress : q.accepted;
      primaryAction = 'npc-continue';
      primaryLabel = p.done > 0 ? 'Продолжить' : 'Начать задание';
    } else {
      text = q.intro;
      primaryAction = 'npc-accept';
      primaryLabel = 'Помочь';
    }

    const status = p.completed ? 'Выполнено' : (p.accepted ? p.done + ' из ' + q.skills.length : 'Новое задание');
    const questCard = '<div class="dialogue-quest">' +
      D.icon(q.icon, 'quest-mini-icon') +
      '<div class="dq-main"><div class="dq-title">' + q.title + '</div><div class="dq-sub">' + status + '</div></div>' +
      '<div class="dq-reward">' + D.icon('coin', 'dq-ico') + q.rewardCoins + D.icon('star', 'dq-ico') + q.rewardStars + '</div>' +
      '</div>';

    const html = '<div class="modal-head">' +
      '<div class="dialogue-top">' +
      '<svg class="portrait" viewBox="0 0 100 100"><use href="#' + npc.portrait + '"></use></svg>' +
      '<div><div class="npc-name">' + npc.name + '</div><div class="npc-role">' + npc.role + '</div></div>' +
      '</div>' +
      '<button class="icon-btn" data-action="npc-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="dialogue-text">' + text + '</div>' +
      questCard +
      '<div class="dialogue-actions">' +
      '<button class="btn btn-primary" data-action="' + primaryAction + '" data-quest="' + q.id + '">' + primaryLabel + '</button>' +
      '<button class="btn btn-ghost" data-action="npc-close">Позже</button>' +
      '</div>';

    openModal(html, { bottom: true, silent: true });
    A.sfx('open');
    A.speak(text);
  }

  function acceptQuest(questId) {
    const q = D.quest(questId);
    if (!q) return;
    const p = save.quests[questId];
    if (!p.accepted) {
      p.accepted = true;
      saveNow();
      refreshWorld();
      showToast('Задание принято: ' + q.title, 'scroll');
      A.sfx('quest');
    }
    closeModal({ silent: true });
    window.setTimeout(function () {
      startNextTask(questId);
    }, 180);
  }

  function startNextTask(questId) {
    const q = D.quest(questId);
    const p = save.quests[questId];
    if (!q || !p) return;
    if (p.completed) {
      startPractice(questId);
      return;
    }
    const skillId = q.skills[Math.min(p.done, q.skills.length - 1)];
    openTask(questId, skillId, { questMode: true, step: p.done + 1, total: q.skills.length });
  }

  function startPractice(questId) {
    const q = D.quest(questId);
    if (!q) return;
    const skillId = q.skills[Math.floor(Math.random() * q.skills.length)];
    openTask(questId, skillId, { questMode: false, step: 1, total: 1 });
  }

  function openTask(questId, skillId, meta) {
    const q = D.quest(questId);
    const skill = D.skill(skillId);
    if (!q || !skill) return;
    const level = save.skills[skillId] ? save.skills[skillId].level : 1;
    const task = window.OstrovTasks.create(skillId, level);
    openModal('<div id="taskRoot"></div>', {
      bottom: true,
      cardClass: 'task-modal-card',
      silent: true
    });
    const root = document.getElementById('taskRoot');
    const handle = window.OstrovTasks.mount(task, root, {
      skillName: skill.name,
      step: meta.step || 1,
      total: meta.total || 1,
      onMistake: function () {
        recordMistake(skillId);
      },
      onFinish: function (result) {
        finishTask(result, questId, skillId, meta);
      },
      onExit: function () {
        exitTask();
      }
    });
    state.activeTask = handle;
    A.sfx('open');
  }

  function exitTask() {
    closeModal();
    showToast('Задание можно продолжить позже', 'paw');
    refreshWorld();
  }

  function recordMistake(skillId) {
    const s = save.skills[skillId];
    if (!s) return;
    s.wrong++;
    s.wrongStreak++;
    s.streak = 0;
    if (s.wrongStreak >= 2 && s.level > 1) {
      s.level--;
      s.wrongStreak = 0;
    }
    save.totalMistakes++;
    save.currentStreak = 0;
    saveNow();
  }

  function finishTask(result, questId, skillId, meta) {
    const q = D.quest(questId);
    const p = save.quests[questId];
    if (!q || !p) return;

    closeModal({ silent: true });

    const s = save.skills[skillId];
    s.correct++;
    s.streak++;
    s.wrongStreak = 0;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;
    if (s.streak >= 3 && s.level < 3) {
      s.level++;
      s.streak = 0;
    }

    save.totalCorrect++;
    save.totalTasks++;
    save.currentStreak++;
    if (save.currentStreak > save.bestStreak) save.bestStreak = save.currentStreak;
    if (result.stars === 3) save.perfectTasks++;

    const earnedCoins = 5 + result.stars * 3;
    save.coins += earnedCoins;

    const unlocked = D.checkAchievements(save);
    if (result.stars === 3) {
      const perfect = D.unlockAchievement(save, 'perfect');
      if (perfect) unlocked.push(perfect);
    }

    let questCompleted = false;
    let openedNow = false;
    if (meta.questMode && !p.completed) {
      p.done = Math.min(q.skills.length, p.done + 1);
      if (p.done >= q.skills.length) {
        p.completed = true;
        questCompleted = true;
        save.coins += q.rewardCoins;
        save.stars += q.rewardStars;
        if (!save.lighthouseOpen && (D.allQuestsDone(save) || save.stars >= 12)) {
          save.lighthouseOpen = true;
          openedNow = true;
        }
        D.checkAchievements(save).forEach(function (def) {
          if (!unlocked.some(function (x) { return x.id === def.id; })) unlocked.push(def);
        });
      }
    }

    state.pendingQuestComplete = questCompleted ? { quest: q, opened: openedNow } : null;
    state.pendingLighthouse = openedNow;
    state.resultContext = {
      questId: questId,
      skillId: skillId,
      meta: meta,
      result: result,
      questCompleted: questCompleted,
      earnedCoins: earnedCoins
    };

    saveNow();
    refreshWorld();
    showTaskResult(result, earnedCoins, questCompleted, q, D.skill(skillId), unlocked);

    A.sfx(questCompleted ? 'quest' : 'star');
    if (questCompleted || result.stars === 3) showConfetti();
    showAchievementToasts(unlocked);
  }

  function showTaskResult(result, earnedCoins, questCompleted, q, skill, unlocked) {
    let starsHtml = '';
    for (let i = 0; i < 3; i++) {
      starsHtml += '<svg class="result-star' + (i < result.stars ? ' on' : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-star-shape"></use></svg>';
    }
    const praise = result.stars === 3 ? 'Отлично!' : (result.stars === 2 ? 'Молодец!' : 'Получилось!');
    const sub = result.stars === 3 ? 'Без единой ошибки' : (result.stars === 2 ? 'Одна ошибка — уже хорошо!' : 'Ты не сдался — это главное!');
    const primary = questCompleted ? 'Забрать награду' : (state.resultContext.meta.questMode ? 'Дальше' : 'Ещё задание');
    const html = '<div class="result-card">' +
      '<div class="result-title">' + praise + '</div>' +
      '<div class="result-sub">' + q.title + ' · ' + skill.name + '</div>' +
      '<div class="stars-row">' + starsHtml + '</div>' +
      '<div class="result-sub">' + sub + '</div>' +
      '<div class="reward-row">' +
      '<span class="reward-chip">' + D.icon('coin', 'ico') + '+' + earnedCoins + '</span>' +
      '<span class="reward-chip">' + D.icon('star', 'ico') + result.stars + ' из 3</span>' +
      '</div>' +
      '<button class="btn btn-primary" data-action="result-next">' + primary + '</button>' +
      '<button class="btn btn-ghost" data-action="result-island" style="margin-top:8px">На остров</button>' +
      '</div>';
    openModal(html, { silent: true });
    A.speak(praise);
  }

  function resultNext() {
    const ctx = state.resultContext;
    if (!ctx) {
      closeModal();
      return;
    }
    closeModal({ silent: true });
    state.resultContext = null;
    if (ctx.questCompleted) {
      const info = state.pendingQuestComplete;
      state.pendingQuestComplete = null;
      if (info) showQuestComplete(info);
      else refreshWorld();
    } else if (ctx.meta.questMode) {
      startNextTask(ctx.questId);
    } else {
      startPractice(ctx.questId);
    }
  }

  function showQuestComplete(info) {
    if (!info || !info.quest) return;
    const q = info.quest;
    state.resultContext = null;
    const html = '<div class="modal-head">' +
      '<div class="modal-title">Задание выполнено!</div>' +
      '<button class="icon-btn" data-action="quest-complete-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="quest-complete">' +
      '<div class="qc-icon-wrap">' + D.icon(q.icon, 'qc-icon') + '</div>' +
      '<div class="qc-title">' + q.doneTitle + '</div>' +
      '<div class="qc-text">' + q.doneSub + '</div>' +
      '<div class="reward-row">' +
      '<span class="reward-chip">' + D.icon('coin', 'ico') + '+' + q.rewardCoins + '</span>' +
      '<span class="reward-chip">' + D.icon('star', 'ico') + '+' + q.rewardStars + '</span>' +
      '</div>' +
      (info.opened ? '<div class="lighthouse-note">' + D.icon('star', 'ico') + 'Маяк на острове зажёгся!</div>' : '') +
      '<button class="btn btn-primary" data-action="quest-complete-close">Ура!</button>' +
      '</div>';
    openModal(html, { silent: true });
    A.sfx('quest');
    A.speak(q.completeText);
    showConfetti();
  }

  function closeQuestComplete() {
    const opened = state.pendingLighthouse;
    state.pendingLighthouse = false;
    state.pendingQuestComplete = null;
    closeModal({ silent: true });
    refreshWorld();
    if (opened) {
      window.setTimeout(function () { openLighthouseInfo(); }, 260);
    } else {
      showToast('Задание выполнено!', 'star');
    }
  }

  function openLighthouseInfo() {
    const html = '<div class="modal-head">' +
      '<div class="modal-title">Маяк открыт!</div>' +
      '<button class="icon-btn" data-action="lighthouse-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="quest-complete">' +
      '<div class="qc-icon-wrap">' + D.icon('star', 'qc-icon') + '</div>' +
      '<div class="qc-title">Свет для всего острова</div>' +
      '<div class="qc-text">Ты собрал 12 звёзд и помог жителям. Маяк зажёгся, а значит, приключение продолжается!</div>' +
      '<div class="lighthouse-note">' + D.icon('star', 'ico') + 'Новые острова уже видны на горизонте.</div>' +
      '<button class="btn btn-primary" data-action="lighthouse-close">Класс!</button>' +
      '</div>';
    openModal(html, { silent: true });
    A.sfx('unlock');
    A.speak('Маяк открыт! Ты собрал двенадцать звёзд и зажёг свет для всего острова!');
    showConfetti();
  }

  /* ============================ QUEST LOG / AWARDS ============================ */

  function openQuestLog() {
    const rows = D.QUESTS.map(function (q) {
      const p = save.quests[q.id];
      const npc = D.NPCS[q.npcId];
      const percent = p.completed ? 100 : Math.round(p.done / q.skills.length * 100);
      let status = 'Новое';
      let label = 'Начать';
      let btnClass = 'btn-green';
      if (p.completed) {
        status = 'Готово';
        label = 'Повторить';
        btnClass = 'btn-ghost';
      } else if (p.accepted) {
        status = p.done + ' / ' + q.skills.length;
        label = 'Продолжить';
        btnClass = 'btn-blue';
      }
      return '<div class="quest-row">' +
        '<div class="quest-row-top">' +
        '<svg class="quest-portrait" viewBox="0 0 100 100"><use href="#' + npc.portrait + '"></use></svg>' +
        '<div class="quest-info">' +
        '<div class="quest-name">' + q.title + '</div>' +
        '<div class="quest-sub">' + npc.name + ' · ' + q.description + '</div>' +
        '</div>' +
        '<span class="quest-status' + (p.completed ? ' done' : '') + '">' + status + '</span>' +
        '</div>' +
        '<div class="quest-progress"><i style="width:' + percent + '%"></i></div>' +
        '<div class="quest-actions">' +
        '<button class="btn ' + btnClass + '" data-action="quest-start" data-quest="' + q.id + '">' + label + '</button>' +
        '</div>' +
        '</div>';
    }).join('');

    const html = '<div class="modal-head">' +
      '<div><div class="modal-title">Задания</div><div class="result-sub">Помоги всем жителям острова</div></div>' +
      '<button class="icon-btn" data-action="quests-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' + rows +
      '<div class="privacy-note">' + D.icon('heart', 'note-ico') + 'Выполняй задания в своём темпе. Ошибки — это часть обучения.</div>';
    openModal(html, { silent: false });
  }

  function startQuestFromLog(questId) {
    const q = D.quest(questId);
    if (!q) return;
    const p = save.quests[questId];
    closeModal({ silent: true });
    window.setTimeout(function () {
      if (p.completed) {
        startPractice(questId);
        return;
      }
      if (!p.accepted) {
        p.accepted = true;
        saveNow();
        refreshWorld();
        showToast('Задание принято: ' + q.title, 'scroll');
      }
      startNextTask(questId);
    }, 120);
  }

  function openAwards() {
    const unlockedCount = save.achievements.length;
    const rows = D.ACHIEVEMENTS.map(function (def) {
      const unlocked = save.achievements.indexOf(def.id) >= 0;
      return '<div class="ach-row' + (unlocked ? '' : ' locked') + '">' +
        '<div class="ach-icon">' + D.icon(def.icon, 'ico') + '</div>' +
        '<div class="ach-info">' +
        '<div class="ach-name">' + def.title + '</div>' +
        '<div class="ach-desc">' + def.desc + '</div>' +
        '</div>' +
        '<div class="ach-state' + (unlocked ? ' on' : '') + '">' + D.icon(unlocked ? 'check' : 'lock') + '</div>' +
        '</div>';
    }).join('');
    const html = '<div class="modal-head">' +
      '<div><div class="modal-title">Награды</div><div class="result-sub">' + unlockedCount + ' из ' + D.ACHIEVEMENTS.length + '</div></div>' +
      '<button class="icon-btn" data-action="awards-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' + rows +
      '<div class="privacy-note">' + D.icon('star', 'note-ico') + 'Награды открываются за старание, а не за покупки.</div>';
    openModal(html, { silent: false });
  }

  /* ============================ SETTINGS ============================ */

  function openSettings(from) {
    state.settingsFrom = from || 'title';
    const rows = [
      { key: 'musicOn', title: 'Музыка', sub: 'Тихая мелодия на острове' },
      { key: 'sfxOn', title: 'Звуки', sub: 'Кнопки, ответы и награды' },
      { key: 'voiceOn', title: 'Голос', sub: 'Подсказки и задания вслух' }
    ];
    const html = '<div class="modal-head">' +
      '<div><div class="modal-title">Настройки</div><div class="result-sub">Для маленьких исследователей</div></div>' +
      '<button class="icon-btn" data-action="settings-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' +
      rows.map(function (row) {
        const on = !!save[row.key];
        return '<div class="settings-row">' +
          '<div><div class="settings-label">' + row.title + '</div><div class="settings-sub">' + row.sub + '</div></div>' +
          '<button class="switch' + (on ? ' on' : '') + '" data-action="settings-toggle" data-key="' + row.key + '" aria-label="' + row.title + '" aria-pressed="' + on + '"></button>' +
          '</div>';
      }).join('') +
      '<div class="privacy-note">' + D.icon('heart', 'note-ico') + 'Без рекламы, покупок и открытых чатов. Игра работает офлайн.</div>' +
      (state.playing ? '<button class="btn btn-blue" data-action="settings-title" style="margin-top:12px">' + D.icon('home', 'ico') + 'В меню</button>' : '') +
      '<button class="btn btn-ghost" data-action="settings-close" style="margin-top:8px">Готово</button>';
    openModal(html, { silent: false });
  }

  function toggleSetting(key) {
    if (key !== 'musicOn' && key !== 'sfxOn' && key !== 'voiceOn') return;
    save[key] = !save[key];
    saveNow();
    A.setSettings(save);
    if (key === 'musicOn') {
      if (save.musicOn && state.playing) A.startMusic();
      else A.stopMusic();
    }
    if (key === 'voiceOn' && !save.voiceOn) A.stopSpeaking();
    refreshHud();
    A.sfx('tap');
    openSettings(state.settingsFrom);
  }

  /* ============================ PARENT / PIN ============================ */

  function openParents() {
    state.parentFrom = state.playing ? 'game' : 'title';
    if (!save.parentPin) startPin('create', 'parent');
    else startPin('enter', 'parent');
  }

  function startPin(mode, after) {
    window.clearTimeout(state.pinTimer);
    state.pinMode = mode;
    state.pinInput = '';
    state.pinFirst = '';
    state.pinMessage = mode === 'confirm' ? 'Повтори код' : '';
    state.pinAfter = after || 'parent';
    renderPinModal();
  }

  function renderPinModal() {
    const isEnter = state.pinMode === 'enter';
    const isConfirm = state.pinMode === 'confirm';
    const title = isEnter ? 'Родительский раздел' : (isConfirm ? 'Повтори код' : 'Придумай код');
    const sub = isEnter ? 'Введите код из 4 цифр' : (isConfirm ? 'Чтобы не забыть, повтори его' : 'Код защитит настройки от малыша');
    let dots = '';
    for (let i = 0; i < 4; i++) dots += '<span class="pin-dot' + (i < state.pinInput.length ? ' on' : '') + '"></span>';
    const hint = isEnter && save.parentPin === '1234' ? 'Демо-код: 1234' : '';
    const html = '<div class="modal-head">' +
      '<div><div class="modal-title">' + title + '</div><div class="result-sub">' + sub + '</div></div>' +
      '<button class="icon-btn" data-action="pin-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="pin-lock">' + D.icon('lock', 'pin-lock-icon') + '</div>' +
      '<div class="pin-dots" id="pinDots">' + dots + '</div>' +
      '<div class="pin-message" id="pinMessage">' + state.pinMessage + '</div>' +
      '<div class="keypad">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) {
        return '<button data-action="pin-key" data-value="' + n + '">' + n + '</button>';
      }).join('') +
      '<button class="key-action" data-action="pin-key" data-value="clear">C</button>' +
      '<button data-action="pin-key" data-value="0">0</button>' +
      '<button class="key-action" data-action="pin-key" data-value="back">⌫</button>' +
      '</div>' +
      (hint ? '<div class="demo-hint">' + hint + '</div>' : '') +
      '<div class="demo-hint">Раздел только для взрослых</div>';
    openModal(html, { silent: true });
    A.sfx('open');
  }

  function pinKey(key) {
    if (!state.pinMode) return;
    if (key === 'clear') {
      state.pinInput = '';
      updatePinDots();
      return;
    }
    if (key === 'back') {
      state.pinInput = state.pinInput.slice(0, -1);
      updatePinDots();
      return;
    }
    if (!/^\d$/.test(key) || state.pinInput.length >= 4) return;
    state.pinInput += key;
    A.sfx('tap');
    updatePinDots();
    if (state.pinInput.length === 4) {
      window.clearTimeout(state.pinTimer);
      state.pinTimer = window.setTimeout(validatePin, 180);
    }
  }

  function updatePinDots() {
    const dots = el.modalCard.querySelectorAll('.pin-dot');
    dots.forEach(function (dot, i) {
      dot.classList.toggle('on', i < state.pinInput.length);
    });
  }

  function validatePin() {
    if (!state.pinMode) return;
    if (state.pinMode === 'enter') {
      if (state.pinInput === save.parentPin) {
        A.sfx('correct');
        state.pinMode = null;
        const after = state.pinAfter;
        state.pinAfter = null;
        if (after === 'rest-add') {
          save.dailyLimitMinutes = Math.min(120, save.dailyLimitMinutes + 10);
          saveNow();
          state.resting = false;
          A.startMusic();
          closeModal({ silent: true });
          showToast('Добавлено 10 минут', 'clock');
          refreshHud();
        } else {
          openParentPanel();
        }
      } else {
        A.sfx('wrong');
        state.pinMessage = 'Код не подошёл';
        state.pinInput = '';
        updatePinDots();
        const msg = el.modalCard.querySelector('#pinMessage');
        if (msg) msg.textContent = state.pinMessage;
        const dots = el.modalCard.querySelector('.pin-dots');
        if (dots) {
          dots.classList.add('shake');
          window.setTimeout(function () { dots.classList.remove('shake'); }, 420);
        }
      }
      return;
    }

    if (state.pinMode === 'create') {
      state.pinFirst = state.pinInput;
      state.pinInput = '';
      state.pinMode = 'confirm';
      state.pinMessage = 'Повтори код';
      A.sfx('tap');
      renderPinModal();
      return;
    }

    if (state.pinMode === 'confirm') {
      if (state.pinInput === state.pinFirst) {
        save.parentPin = state.pinInput;
        saveNow();
        A.sfx('correct');
        state.pinMode = null;
        state.pinFirst = '';
        state.pinAfter = null;
        showToast('Код сохранён', 'key');
        openParentPanel();
      } else {
        A.sfx('wrong');
        state.pinMode = 'create';
        state.pinFirst = '';
        state.pinInput = '';
        state.pinMessage = 'Коды не совпали. Придумай код ещё раз.';
        renderPinModal();
      }
    }
  }

  function openParentPanel() {
    state.pinMode = null;
    const accuracy = D.accuracy(save);
    const skillRows = D.SKILLS.map(function (s) {
      const mastery = Math.round(D.mastery(save, s.id) * 100);
      return '<div class="skill-row">' +
        '<div class="skill-name">' + s.name + '</div>' +
        '<div class="skill-bar"><i style="width:' + mastery + '%"></i></div>' +
        '<div class="skill-pct">' + mastery + '%</div>' +
        '</div>';
    }).join('');
    const limits = [0, 15, 30, 45, 60].map(function (v) {
      const label = v === 0 ? 'Без лимита' : v + ' мин';
      return '<button class="limit-btn' + (save.dailyLimitMinutes === v ? ' active' : '') + '" data-action="limit" data-value="' + v + '">' + label + '</button>';
    }).join('');

    const html = '<div class="modal-head">' +
      '<div><div class="modal-title">Родительский раздел</div><div class="result-sub">Только для взрослых</div></div>' +
      '<button class="icon-btn" data-action="parents-close" aria-label="Закрыть">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-value">' + save.totalTasks + '</div><div class="stat-label">Выполнено заданий</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + accuracy + '%</div><div class="stat-label">Правильных ответов</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + D.formatTime(save.playSecondsToday) + '</div><div class="stat-label">Сегодня</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + D.completedQuestCount(save) + ' / ' + D.QUESTS.length + '</div><div class="stat-label">Заданий выполнено</div></div>' +
      '</div>' +
      '<div class="section-title">Лимит времени в день</div>' +
      '<div class="limit-row">' + limits + '</div>' +
      '<div class="section-title">Навыки</div>' + skillRows +
      '<div class="section-title">Управление</div>' +
      '<button class="btn btn-blue" data-action="parent-change-pin">' + D.icon('key', 'ico') + 'Сменить код</button>' +
      '<button class="btn btn-danger" data-action="parent-reset" style="margin-top:8px">' + D.icon('trash', 'ico') + 'Сбросить прогресс</button>' +
      '<div class="privacy-note">' + D.icon('lock', 'note-ico') + 'Без рекламы, покупок и открытых чатов. Данные хранятся только на этом устройстве.</div>';
    openModal(html, { silent: true });
    A.sfx('open');
  }

  function selectLimit(value) {
    save.dailyLimitMinutes = value;
    saveNow();
    if (value > 0 && save.playSecondsToday < value * 60) {
      state.resting = false;
      if (state.playing) A.startMusic();
    }
    A.sfx('tap');
    openParentPanel();
    showToast(value === 0 ? 'Лимит выключен' : 'Лимит: ' + value + ' минут в день', 'clock');
  }

  function openResetConfirm() {
    const html = '<div class="modal-head">' +
      '<div class="modal-title">Сбросить прогресс?</div>' +
      '<button class="icon-btn" data-action="reset-cancel" aria-label="Отмена">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="qc-text">Весь прогресс, монеты, звёзды и награды будут удалены. Это действие нельзя отменить.</div>' +
      '<button class="btn btn-danger" data-action="reset-confirm">Да, сбросить</button>' +
      '<button class="btn btn-ghost" data-action="reset-cancel" style="margin-top:8px">Отмена</button>';
    openModal(html, { silent: true });
  }

  function resetProgress() {
    save = D.resetProgress(save);
    saveNow();
    A.setSettings(save);
    state.resultContext = null;
    state.pendingQuestComplete = null;
    state.pendingLighthouse = false;
    state.resting = false;
    state.activeTask = null;
    state.player = { x: 540, y: 1210 };
    state.fox = { x: 606, y: 1254 };
    state.facing = 1;
    state.nearNpc = null;
    state.pendingNpc = null;
    state.target = null;
    updatePlayerTransform();
    updateFoxTransform();
    refreshWorld();
    renderHeroes();
    closeModal({ silent: true });
    showToast('Прогресс сброшен', 'trash');
    if (state.playing) A.startMusic();
  }

  /* ============================ REST ============================ */

  function showRest() {
    const html = '<div class="modal-head">' +
      '<div class="modal-title">Пора отдохнуть</div>' +
      '<button class="icon-btn" data-action="rest-title" aria-label="В меню">' + D.icon('close') + '</button>' +
      '</div>' +
      '<div class="quest-complete">' +
      '<div class="qc-icon-wrap">' + D.icon('clock', 'qc-icon') + '</div>' +
      '<div class="qc-title">Ты сегодня отлично поиграл!</div>' +
      '<div class="qc-text">Лисёнок предлагает отдохнуть, а завтра продолжим. Глазки тоже любят отдыхать.</div>' +
      '<button class="btn btn-blue" data-action="rest-parent">' + D.icon('lock', 'ico') + 'Родителю: добавить 10 минут</button>' +
      '<button class="btn btn-ghost" data-action="rest-title" style="margin-top:8px">Хорошо, до завтра</button>' +
      '</div>';
    openModal(html, { silent: true });
    A.speak('Ты сегодня отлично поиграл. Пора немного отдохнуть.');
  }

  /* ============================ PREVIEW PARAMS ============================ */

  function startDemoTask(skillId) {
    const q = D.QUESTS.find(function (x) { return x.skills.indexOf(skillId) >= 0; }) || D.QUESTS[0];
    const skill = D.skill(skillId) ? skillId : q.skills[0];
    openTask(q.id, skill, { questMode: false, step: 1, total: 1 });
  }

  function setupPreviewParams() {
    let params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) {
      return;
    }
    const screen = params.get('screen');
    const taskSkill = params.get('task') || params.get('skill');

    if (screen === 'game' || params.get('autoplay') === '1') {
      startGame({ skipIntro: true, quiet: true });
    }
    if (taskSkill) {
      if (!state.playing) startGame({ skipIntro: true, quiet: true });
      window.setTimeout(function () { startDemoTask(taskSkill); }, 380);
    }
    if (screen === 'dialogue') {
      if (!state.playing) startGame({ skipIntro: true, quiet: true });
      window.setTimeout(function () { openNpcDialogue('misha'); }, 360);
    }
    if (screen === 'quests') window.setTimeout(openQuestLog, 320);
    if (screen === 'awards') window.setTimeout(openAwards, 320);
    if (screen === 'settings') window.setTimeout(function () { openSettings('title'); }, 320);
    if (screen === 'parents') window.setTimeout(openParents, 320);
    if (screen === 'parent-panel') window.setTimeout(openParentPanel, 320);
  }

  init();
})();
