/* ============================================================
   Остров знаний — генератор заданий
   ============================================================ */
(function () {
  'use strict';

  const D = window.OstrovData;

  function randInt(min, max) {
    if (max < min) max = min;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function numberOptions(correct, min, max, count) {
    count = count || 3;
    const values = [correct];
    let guard = 0;
    while (values.length < count && guard++ < 120) {
      const v = randInt(min, max);
      if (values.indexOf(v) < 0) values.push(v);
    }
    let d = 1;
    while (values.length < count) {
      const v = correct + d;
      if (v >= min && v <= max && values.indexOf(v) < 0) values.push(v);
      d++;
    }
    shuffle(values);
    return {
      options: values.map(function (v) { return String(v); }),
      correct: values.indexOf(correct),
      values: values
    };
  }

  const COUNT_ICONS = ['apple', 'banana', 'cherry', 'fish', 'shell', 'star', 'flower', 'leaf'];
  const SHAPES = ['circle', 'square', 'triangle', 'starShape'];
  const PATTERN_COLORS = ['red', 'blue', 'yellow', 'green'];
  const COLOR_NAMES = { red: 'красный', blue: 'синий', yellow: 'жёлтый', green: 'зелёный' };

  function counting(level) {
    const min = level === 1 ? 3 : (level === 2 ? 5 : 8);
    const max = level === 1 ? 5 : (level === 2 ? 8 : 12);
    const count = randInt(min, max);
    const icon = pick(COUNT_ICONS);
    const opts = numberOptions(count, 1, 15);
    return {
      skill: 'Counting',
      kind: 'count',
      prompt: 'Сколько ' + D.PLURAL_NAMES[icon] + '?',
      voiceText: 'Посчитай, сколько ' + D.PLURAL_NAMES[icon] + '.',
      objectCount: count,
      objectIcon: icon,
      options: opts.options,
      correct: opts.correct,
      hint: 'Посчитай по одному: один, два, три…',
      answerText: String(count)
    };
  }

  function addition(level) {
    const max = level === 1 ? 5 : (level === 2 ? 10 : 20);
    const a = randInt(1, Math.max(2, max - 1));
    const b = randInt(1, Math.max(1, max - a));
    const sum = a + b;
    const opts = numberOptions(sum, 0, max + 5);
    return {
      skill: 'Addition',
      kind: 'math',
      prompt: 'Сколько будет ' + a + ' + ' + b + '?',
      voiceText: 'Сколько будет ' + a + ' плюс ' + b + '?',
      math: { a: a, b: b, op: '+' },
      options: opts.options,
      correct: opts.correct,
      hint: 'Сначала возьми ' + a + ', потом добавь ' + b + '.',
      answerText: String(sum)
    };
  }

  function subtraction(level) {
    const max = level === 1 ? 5 : (level === 2 ? 10 : 20);
    const a = randInt(2, max);
    const b = randInt(1, a - 1);
    const result = a - b;
    const icon = pick(['apple', 'banana', 'cherry']);
    const opts = numberOptions(result, 0, max);
    return {
      skill: 'Subtraction',
      kind: 'math',
      prompt: 'У Миши ' + a + ' ' + D.PLURAL_NAMES[icon] + '. ' + b + ' он отдал. Сколько осталось?',
      voiceText: 'У Миши ' + a + ' ' + D.PLURAL_NAMES[icon] + '. ' + b + ' он отдал. Сколько осталось?',
      math: { a: a, b: b, op: '−' },
      objectCount: a,
      objectIcon: icon,
      fadedCount: b,
      options: opts.options,
      correct: opts.correct,
      hint: 'Убери ' + b + ' предметов и посчитай, сколько осталось.',
      answerText: String(result)
    };
  }

  function comparison(level) {
    const max = level === 1 ? 5 : (level === 2 ? 8 : 12);
    let left = randInt(2, max);
    let right = randInt(2, max);
    let guard = 0;
    while (right === left && guard++ < 30) right = randInt(2, max);
    if (right === left) right = left > 2 ? left - 1 : left + 1;
    const icon = pick(['apple', 'fish', 'flower']);
    return {
      skill: 'Comparison',
      kind: 'compare',
      prompt: 'Где больше ' + D.PLURAL_NAMES[icon] + '?',
      voiceText: 'Где больше ' + D.PLURAL_NAMES[icon] + '?',
      leftCount: left,
      rightCount: right,
      objectIcon: icon,
      options: ['Слева', 'Справа'],
      correct: left > right ? 0 : 1,
      hint: 'Сравни две группы. Где предметов больше?',
      answerText: left > right ? 'Слева' : 'Справа'
    };
  }

  function shapes(level) {
    const target = pick(SHAPES);
    const pool = SHAPES.filter(function (s) { return s !== target; });
    shuffle(pool);
    const options = shuffle([target, pool[0], pool[1]]);
    return {
      skill: 'Shapes',
      kind: 'choice',
      prompt: 'Найди ' + D.SHAPE_ACCUSATIVE[target],
      voiceText: 'Найди ' + D.SHAPE_ACCUSATIVE[target],
      optionIcons: options,
      options: options.map(function (s) { return D.ICON_NAMES[s]; }),
      correct: options.indexOf(target),
      hint: 'Посчитай углы у фигуры. У круга их нет.',
      answerText: D.ICON_NAMES[target]
    };
  }

  function sequence(level) {
    const len = level === 1 ? 3 : (level === 2 ? 4 : 5);
    const start = randInt(1, 4);
    const seq = [];
    for (let i = 0; i < len; i++) seq.push(start + i);
    const options = shuffle(seq.slice()).map(String);
    return {
      skill: 'Sequence',
      kind: 'sequence',
      prompt: 'Поставь числа по порядку',
      voiceText: 'Поставь числа по порядку, от меньшего к большему.',
      sequence: seq,
      options: options,
      correct: 0,
      hint: 'Начни с самого маленького числа.',
      answerText: seq.join(', ')
    };
  }

  function pattern(level) {
    const shape = pick(SHAPES);
    const colors = shuffle(PATTERN_COLORS.slice()).slice(0, 3);
    const a = { shape: shape, color: colors[0] };
    const b = { shape: shape, color: colors[1] };
    const c = { shape: shape, color: colors[2] };
    let seq;
    let answer;
    if (level === 1) {
      seq = [a, b, a, b];
      answer = a;
    } else if (level === 2) {
      seq = [a, a, b, a, a];
      answer = b;
    } else {
      seq = [a, b, c, a, b];
      answer = c;
    }
    const optionKeys = [answer];
    const palette = [a, b, c];
    for (let i = 0; i < palette.length && optionKeys.length < 3; i++) {
      if (palette[i].color !== answer.color) optionKeys.push(palette[i]);
    }
    while (optionKeys.length < 3) {
      const extra = { shape: shape, color: pick(PATTERN_COLORS) };
      if (!optionKeys.some(function (x) { return x.color === extra.color; })) optionKeys.push(extra);
    }
    const options = shuffle(optionKeys);
    return {
      skill: 'Pattern',
      kind: 'pattern',
      prompt: 'Продолжи узор',
      voiceText: 'Продолжи узор. Назови цвета по порядку.',
      pattern: seq,
      options: options,
      correct: options.indexOf(answer),
      hint: 'Назови цвета по порядку и продолжи.',
      answerText: 'Следующий элемент — ' + COLOR_NAMES[answer.color] + ' ' + D.ICON_NAMES[shape] + '.'
    };
  }

  function pairs(level) {
    const count = level === 1 ? 3 : 4;
    const pool = shuffle(COUNT_ICONS.slice()).slice(0, count);
    const cards = [];
    pool.forEach(function (name) {
      cards.push(name);
      cards.push(name);
    });
    shuffle(cards);
    return {
      skill: 'Pairs',
      kind: 'pairs',
      prompt: 'Найди одинаковые картинки',
      voiceText: 'Найди одинаковые картинки. Открывай по две.',
      pairIcons: cards,
      options: null,
      correct: 0,
      hint: 'Открывай по две картинки и запоминай, где они.',
      answerText: 'Все пары уже открыты.'
    };
  }

  function logic(level) {
    const a = randInt(0, D.LOGIC_GROUPS.length - 1);
    let b = randInt(0, D.LOGIC_GROUPS.length - 1);
    let guard = 0;
    while (b === a && guard++ < 20) b = randInt(0, D.LOGIC_GROUPS.length - 1);
    if (b === a) b = (a + 1) % D.LOGIC_GROUPS.length;
    const groupA = shuffle(D.LOGIC_GROUPS[a].slice());
    const groupB = shuffle(D.LOGIC_GROUPS[b].slice());
    const odd = groupB[0];
    const items = shuffle([groupA[0], groupA[1], groupA[2], odd]);
    return {
      skill: 'Logic',
      kind: 'logic',
      prompt: 'Что здесь лишнее?',
      voiceText: 'Посмотри внимательно. Что здесь лишнее?',
      optionIcons: items,
      options: items,
      correct: items.indexOf(odd),
      hint: 'Три предмета похожи, а один отличается.',
      answerText: 'Лишний предмет — ' + D.ICON_NAMES[odd] + '.'
    };
  }

  function create(skill, level) {
    level = Math.max(1, Math.min(3, Math.round(level || 1)));
    switch (skill) {
      case 'Counting': return counting(level);
      case 'Addition': return addition(level);
      case 'Subtraction': return subtraction(level);
      case 'Comparison': return comparison(level);
      case 'Shapes': return shapes(level);
      case 'Sequence': return sequence(level);
      case 'Pattern': return pattern(level);
      case 'Pairs': return pairs(level);
      case 'Logic': return logic(level);
      default: return counting(level);
    }
  }

  window.OstrovTasks = {
    create: create,
    randInt: randInt,
    pick: pick,
    shuffle: shuffle
  };
})();
