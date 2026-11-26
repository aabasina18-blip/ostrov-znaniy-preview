/* ============================================================
   Остров знаний — данные, сохранение и небольшие помощники
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'ostrov-znaniy-preview-v2';

  const HEROES = [
    { id: 'tim', name: 'Тим', hint: 'Любопытный', shirt: '#4E9BE8', skin: '#F2C49B', hair: '#5A3A24' },
    { id: 'aya', name: 'Ая', hint: 'Смелая', shirt: '#FF8FB1', skin: '#E8B98A', hair: '#2F2A3A' },
    { id: 'lu', name: 'Лу', hint: 'Весёлый', shirt: '#5CC85A', skin: '#F7D3B0', hair: '#C96A16' }
  ];

  const SKILLS = [
    { id: 'Counting', name: 'Счёт', icon: 'apple' },
    { id: 'Addition', name: 'Сложение', icon: 'star' },
    { id: 'Subtraction', name: 'Вычитание', icon: 'banana' },
    { id: 'Comparison', name: 'Сравнение', icon: 'fish' },
    { id: 'Shapes', name: 'Фигуры', icon: 'square' },
    { id: 'Sequence', name: 'Порядок чисел', icon: 'clock' },
    { id: 'Pattern', name: 'Узоры', icon: 'flower' },
    { id: 'Pairs', name: 'Память', icon: 'paw' },
    { id: 'Logic', name: 'Логика', icon: 'question' }
  ];

  const NPCS = {
    misha: {
      id: 'misha', name: 'Миша', role: 'Медведь-пекарь', portrait: 'p-bear',
      x: 800, y: 1090, markerY: -232,
      hello: 'Привет! Я Миша. Люблю печь пироги и угощать друзей.'
    },
    bobr: {
      id: 'bobr', name: 'Бобр', role: 'Мастер-строитель', portrait: 'p-beaver',
      x: 825, y: 1295, markerY: -219,
      hello: 'Я мастер Бобр. Строю мосты, чтобы всем было удобно.'
    },
    mila: {
      id: 'mila', name: 'Мила', role: 'Мудрая черепаха', portrait: 'p-turtle',
      x: 510, y: 960, markerY: -207,
      hello: 'Я бабушка Мила. Выращиваю цветы и люблю загадки.'
    }
  };

  const QUESTS = [
    {
      id: 'misha', npcId: 'misha', title: 'Яблочные пироги',
      short: 'Пироги', icon: 'apple',
      description: 'Помоги Мише собрать яблоки и испечь пироги для друзей.',
      skills: ['Counting', 'Addition', 'Comparison'],
      rewardCoins: 20, rewardStars: 3,
      intro: 'Привет! Я Миша, пеку пироги для всего острова. Яблоки поспели, но я не успеваю их посчитать и разложить. Поможешь?',
      accepted: 'Вот спасибо! Начнём с первого задания. Я буду рядом.',
      progress: 'Как дела? Осталось ещё немного. Продолжим?',
      completeText: 'Пироги готовы! Спасибо, дружок!',
      practice: 'Хочешь ещё потренироваться? Я с радостью поиграю с тобой.',
      doneTitle: 'Пироги готовы!',
      doneSub: 'Миша угощает всех друзей. В корзине — яблоки для нового пирога.'
    },
    {
      id: 'bobr', npcId: 'bobr', title: 'Мост для друзей',
      short: 'Мост', icon: 'square',
      description: 'Помоги мастеру Бобру починить мост через ручей.',
      skills: ['Shapes', 'Subtraction', 'Sequence'],
      rewardCoins: 30, rewardStars: 4,
      intro: 'Я мастер Бобр. Мост через ручей сломался, а без него друзьям не пройти. Поможешь починить доски?',
      accepted: 'Отлично! Нам понадобятся внимательность и счёт. Начнём!',
      progress: 'Мост почти готов. Осталось ещё немного. Продолжим?',
      completeText: 'Мост готов! Теперь все смогут пройти!',
      practice: 'Хочешь потренироваться ещё? Инструменты у меня всегда под рукой.',
      doneTitle: 'Мост готов!',
      doneSub: 'По мосту снова можно пройти. Бобр гордится своей помощницей и помощником.'
    },
    {
      id: 'mila', npcId: 'mila', title: 'Волшебный сад',
      short: 'Сад', icon: 'flower',
      description: 'Помоги бабушке Миле вырастить красивый сад.',
      skills: ['Pattern', 'Pairs', 'Counting'],
      rewardCoins: 40, rewardStars: 5,
      intro: 'Я бабушка Мила. Хочу посадить на острове волшебный сад, но семена перепутались. Поможешь?',
      accepted: 'Какое доброе сердце! Начнём с первого задания.',
      progress: 'Цветы уже подрастают. Осталось немного. Продолжим?',
      completeText: 'Какой чудесный сад! Спасибо тебе!',
      practice: 'Хочешь ещё поиграть с узорами и картинками? Я буду рада.',
      doneTitle: 'Сад расцвёл!',
      doneSub: 'На острове стало ещё красивее. Над цветами кружатся бабочки.'
    }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_task', title: 'Первый шаг', desc: 'Выполни первое задание', icon: 'star' },
    { id: 'ten_tasks', title: 'Трудяга', desc: 'Выполни 10 заданий', icon: 'trophy' },
    { id: 'streak3', title: 'Три подряд', desc: 'Три правильных ответа подряд', icon: 'star' },
    { id: 'perfect', title: 'Без ошибок', desc: 'Выполни задание на три звезды', icon: 'star' },
    { id: 'coins100', title: 'Копилка', desc: 'Собери 100 монет', icon: 'coin' },
    { id: 'all_quests', title: 'Хранитель острова', desc: 'Помоги всем жителям острова', icon: 'trophy' },
    { id: 'lighthouse', title: 'Свет маяка', desc: 'Открой маяк', icon: 'star' }
  ];

  const ICON_MAP = {
    apple: 'i-apple', banana: 'i-banana', cherry: 'i-cherry', fish: 'i-fish',
    shell: 'i-shell', star: 'i-star', flower: 'i-flower', leaf: 'i-leaf',
    circle: 'i-circle', square: 'i-square', triangle: 'i-triangle', starShape: 'i-star-shape',
    coin: 'i-coin', trophy: 'i-trophy', lock: 'i-lock', check: 'i-check',
    close: 'i-close', speaker: 'i-speaker', soundOff: 'i-sound-off', back: 'i-back',
    question: 'i-question', exclamation: 'i-exclamation', play: 'i-play', paw: 'i-paw',
    home: 'i-home', chart: 'i-chart', clock: 'i-clock', trash: 'i-trash', key: 'i-key',
    gift: 'i-gift', map: 'i-map', book: 'i-book', heart: 'i-heart', gear: 'i-gear',
    scroll: 'i-scroll', starGold: 'i-star'
  };

  const ICON_NAMES = {
    apple: 'яблоко', banana: 'банан', cherry: 'вишня', fish: 'рыбка',
    shell: 'ракушка', star: 'звёздочка', flower: 'цветок', leaf: 'листик',
    circle: 'круг', square: 'квадрат', triangle: 'треугольник', starShape: 'звезда'
  };

  const PLURAL_NAMES = {
    apple: 'яблок', banana: 'бананов', cherry: 'вишен', fish: 'рыбок',
    shell: 'ракушек', star: 'звёздочек', flower: 'цветов', leaf: 'листиков'
  };

  const SHAPE_ACCUSATIVE = {
    circle: 'круг', square: 'квадрат', triangle: 'треугольник', starShape: 'звезду'
  };

  const PATTERN_COLORS = {
    red: '#F2554A', blue: '#4E9BE8', yellow: '#FFD34E', green: '#5CC85A'
  };

  const LOGIC_GROUPS = [
    ['apple', 'banana', 'cherry'],
    ['fish', 'shell', 'star'],
    ['circle', 'square', 'triangle']
  ];

  function today() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function icon(name, cls, style) {
    const symbol = ICON_MAP[name] || (name.indexOf('i-') === 0 ? name : 'i-' + name);
    return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 100 100" aria-hidden="true"' +
      (style ? ' style="' + style + '"' : '') + '><use href="#' + symbol + '"></use></svg>';
  }

  function shapeIcon(shape, color, cls) {
    return icon(shape, cls || 'task-icon', 'color:' + color);
  }

  function defaultSave() {
    const quests = {};
    QUESTS.forEach(function (q) {
      quests[q.id] = { id: q.id, accepted: false, completed: false, done: 0 };
    });
    const skills = {};
    SKILLS.forEach(function (s) {
      skills[s.id] = { id: s.id, level: 1, correct: 0, wrong: 0, streak: 0, wrongStreak: 0, bestStreak: 0 };
    });
    return {
      version: 2,
      heroIndex: 0,
      coins: 0,
      stars: 0,
      totalTasks: 0,
      totalCorrect: 0,
      totalMistakes: 0,
      currentStreak: 0,
      bestStreak: 0,
      perfectTasks: 0,
      playSecondsTotal: 0,
      playSecondsToday: 0,
      lastPlayDate: today(),
      dailyLimitMinutes: 30,
      parentPin: '1234',
      musicOn: true,
      sfxOn: true,
      voiceOn: true,
      lighthouseOpen: false,
      tutorialDone: false,
      quests: quests,
      skills: skills,
      achievements: []
    };
  }

  function ensure(save) {
    if (!save || typeof save !== 'object') return defaultSave();
    const base = defaultSave();

    if (typeof save.version !== 'number') save.version = base.version;
    if (typeof save.heroIndex !== 'number' || save.heroIndex < 0 || save.heroIndex >= HEROES.length) save.heroIndex = 0;
    ['coins', 'stars', 'totalTasks', 'totalCorrect', 'totalMistakes', 'currentStreak',
      'bestStreak', 'perfectTasks', 'playSecondsTotal', 'playSecondsToday'].forEach(function (k) {
      if (typeof save[k] !== 'number' || !isFinite(save[k]) || save[k] < 0) save[k] = 0;
    });
    if (typeof save.dailyLimitMinutes !== 'number' || save.dailyLimitMinutes < 0) save.dailyLimitMinutes = 30;
    if (save.dailyLimitMinutes > 120) save.dailyLimitMinutes = 120;
    if (typeof save.parentPin !== 'string') save.parentPin = '1234';
    ['musicOn', 'sfxOn', 'voiceOn', 'lighthouseOpen', 'tutorialDone'].forEach(function (k) {
      if (typeof save[k] !== 'boolean') save[k] = base[k];
    });
    if (!save.quests || typeof save.quests !== 'object') save.quests = {};
    QUESTS.forEach(function (q) {
      if (!save.quests[q.id] || typeof save.quests[q.id] !== 'object') {
        save.quests[q.id] = { id: q.id, accepted: false, completed: false, done: 0 };
      }
      const p = save.quests[q.id];
      p.id = q.id;
      p.accepted = !!p.accepted;
      p.completed = !!p.completed;
      if (typeof p.done !== 'number' || p.done < 0) p.done = 0;
      if (p.done > q.skills.length) p.done = q.skills.length;
    });
    if (!save.skills || typeof save.skills !== 'object') save.skills = {};
    SKILLS.forEach(function (s) {
      if (!save.skills[s.id] || typeof save.skills[s.id] !== 'object') {
        save.skills[s.id] = { id: s.id, level: 1, correct: 0, wrong: 0, streak: 0, wrongStreak: 0, bestStreak: 0 };
      }
      const p = save.skills[s.id];
      p.id = s.id;
      if (typeof p.level !== 'number') p.level = 1;
      p.level = Math.max(1, Math.min(3, Math.round(p.level)));
      ['correct', 'wrong', 'streak', 'wrongStreak', 'bestStreak'].forEach(function (k) {
        if (typeof p[k] !== 'number' || p[k] < 0) p[k] = 0;
      });
    });
    if (!Array.isArray(save.achievements)) save.achievements = [];
    if (save.lastPlayDate !== today()) {
      save.lastPlayDate = today();
      save.playSecondsToday = 0;
    }
    return save;
  }

  let storageOk = true;
  try {
    const probe = '__ostrov_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
  } catch (e) {
    storageOk = false;
  }

  function load() {
    if (!storageOk) return defaultSave();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      return ensure(JSON.parse(raw));
    } catch (e) {
      return defaultSave();
    }
  }

  function save(saveData) {
    if (!storageOk) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (e) {
      /* в приватном режиме просто работаем без сохранения */
    }
  }

  function hero(saveData) {
    const i = Math.max(0, Math.min(HEROES.length - 1, saveData.heroIndex || 0));
    return HEROES[i];
  }

  function quest(id) {
    for (let i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i];
    return null;
  }

  function questForNpc(npcId) {
    for (let i = 0; i < QUESTS.length; i++) if (QUESTS[i].npcId === npcId) return QUESTS[i];
    return null;
  }

  function achievement(id) {
    for (let i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i];
    return null;
  }

  function skill(id) {
    for (let i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) return SKILLS[i];
    return null;
  }

  function accuracy(saveData) {
    const total = saveData.totalCorrect + saveData.totalMistakes;
    if (!total) return 0;
    return Math.round(saveData.totalCorrect / total * 100);
  }

  function mastery(saveData, skillId) {
    const s = saveData.skills[skillId];
    if (!s) return 0;
    const total = s.correct + s.wrong;
    if (!total) return 0;
    const acc = s.correct / total;
    const levelPart = (s.level - 1) / 2;
    return Math.max(0, Math.min(1, acc * 0.7 + levelPart * 0.3));
  }

  function allQuestsDone(saveData) {
    return QUESTS.every(function (q) { return saveData.quests[q.id] && saveData.quests[q.id].completed; });
  }

  function completedQuestCount(saveData) {
    return QUESTS.filter(function (q) { return saveData.quests[q.id] && saveData.quests[q.id].completed; }).length;
  }

  function formatTime(seconds) {
    seconds = Math.max(0, Math.floor(seconds || 0));
    if (seconds < 60) return 'меньше минуты';
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return mins + ' мин';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h + ' ч' + (m ? ' ' + m + ' мин' : '');
  }

  function unlockAchievement(saveData, id) {
    if (saveData.achievements.indexOf(id) >= 0) return null;
    const def = achievement(id);
    if (!def) return null;
    saveData.achievements.push(id);
    return def;
  }

  function checkAchievements(saveData) {
    const unlocked = [];
    function add(id, condition) {
      if (!condition) return;
      const def = unlockAchievement(saveData, id);
      if (def) unlocked.push(def);
    }
    add('first_task', saveData.totalTasks >= 1);
    add('ten_tasks', saveData.totalTasks >= 10);
    add('streak3', saveData.bestStreak >= 3);
    add('coins100', saveData.coins >= 100);
    add('all_quests', allQuestsDone(saveData));
    add('lighthouse', saveData.lighthouseOpen);
    return unlocked;
  }

  function nextQuestSkill(saveData, questId) {
    const q = quest(questId);
    const p = saveData.quests[questId];
    if (!q || !p) return 'Counting';
    if (p.done < q.skills.length) return q.skills[p.done];
    return q.skills[Math.floor(Math.random() * q.skills.length)];
  }

  function resetProgress(saveData) {
    const fresh = defaultSave();
    fresh.parentPin = saveData.parentPin;
    fresh.heroIndex = saveData.heroIndex;
    fresh.musicOn = saveData.musicOn;
    fresh.sfxOn = saveData.sfxOn;
    fresh.voiceOn = saveData.voiceOn;
    fresh.dailyLimitMinutes = saveData.dailyLimitMinutes;
    fresh.tutorialDone = true;
    return fresh;
  }

  window.OstrovData = {
    STORAGE_KEY: STORAGE_KEY,
    HEROES: HEROES,
    SKILLS: SKILLS,
    NPCS: NPCS,
    QUESTS: QUESTS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    ICON_MAP: ICON_MAP,
    ICON_NAMES: ICON_NAMES,
    PLURAL_NAMES: PLURAL_NAMES,
    SHAPE_ACCUSATIVE: SHAPE_ACCUSATIVE,
    PATTERN_COLORS: PATTERN_COLORS,
    LOGIC_GROUPS: LOGIC_GROUPS,
    today: today,
    icon: icon,
    shapeIcon: shapeIcon,
    defaultSave: defaultSave,
    ensure: ensure,
    load: load,
    save: save,
    hero: hero,
    quest: quest,
    questForNpc: questForNpc,
    achievement: achievement,
    skill: skill,
    accuracy: accuracy,
    mastery: mastery,
    allQuestsDone: allQuestsDone,
    completedQuestCount: completedQuestCount,
    formatTime: formatTime,
    unlockAchievement: unlockAchievement,
    checkAchievements: checkAchievements,
    nextQuestSkill: nextQuestSkill,
    resetProgress: resetProgress
  };
})();
