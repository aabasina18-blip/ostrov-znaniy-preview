/* ============================================================
   Остров знаний — экран задания (веб-превью)
   ============================================================ */
(function () {
  'use strict';

  const D = window.OstrovData;
  const A = window.OstrovAudio;

  function icon(name, cls, style) {
    return D.icon(name, cls, style);
  }

  function repeatIcons(name, count, cls) {
    let html = '';
    for (let i = 0; i < count; i++) html += icon(name, cls || 'task-icon');
    return html;
  }

  function mount(task, container, options) {
    const opts = options || {};
    let session = {
      task: task,
      mistakes: 0,
      started: Date.now(),
      finished: false,
      locked: false,
      destroyed: false,
      hintOpen: false,
      firstPair: null,
      picked: [],
      matchedPairs: 0,
      timers: []
    };

    function later(fn, ms) {
      const id = window.setTimeout(function () {
        if (!session.destroyed) fn();
      }, ms);
      session.timers.push(id);
      return id;
    }

    function clearTimers() {
      session.timers.forEach(function (id) { window.clearTimeout(id); });
      session.timers = [];
    }

    function totalSteps() {
      return opts.total || 3;
    }

    function step() {
      return opts.step || 1;
    }

    function headerHtml() {
      let dots = '';
      for (let i = 0; i < totalSteps(); i++) {
        const cls = i < step() - 1 ? 'dot done' : (i === step() - 1 ? 'dot active' : 'dot');
        dots += '<span class="' + cls + '"></span>';
      }
      return '<div class="task-head">' +
        '<button class="icon-btn" data-task-exit aria-label="Выйти из задания">' + icon('close') + '</button>' +
        '<div class="task-dots" aria-label="Задание ' + step() + ' из ' + totalSteps() + '">' + dots + '</div>' +
        '<span class="skill-chip">' + (opts.skillName || 'Задание') + '</span>' +
        '</div>' +
        '<div class="prompt-row">' +
        '<div class="prompt">' + task.prompt + '</div>' +
        '<button class="speak-btn" data-task-speak aria-label="Прослушать задание">' + icon('speaker') + '</button>' +
        '</div>';
    }

    function footerHtml() {
      return '<div class="hint-box" id="taskHint"></div>' +
        '<div class="task-foot">' +
        '<button class="btn btn-ghost" data-task-hint>Подсказка</button>' +
        '<button class="btn btn-ghost" data-task-exit>Выйти</button>' +
        '</div>';
    }

    function render() {
      container.classList.add('task-root');
      container.innerHTML = headerHtml() +
        '<div class="task-content" id="taskContent"></div>' +
        footerHtml();
      renderBody();
      bindCommon();
      if (opts.voiceOn !== false) {
        later(function () {
          A.speak(task.voiceText || task.prompt);
        }, 300);
      }
    }

    function renderBody() {
      const el = container.querySelector('#taskContent');
      switch (task.kind) {
        case 'count':
          el.innerHTML = countHtml();
          break;
        case 'math':
          el.innerHTML = mathHtml();
          break;
        case 'compare':
          el.innerHTML = compareHtml();
          break;
        case 'choice':
          el.innerHTML = choiceHtml();
          break;
        case 'logic':
          el.innerHTML = logicHtml();
          break;
        case 'sequence':
          el.innerHTML = sequenceHtml();
          break;
        case 'pattern':
          el.innerHTML = patternHtml();
          break;
        case 'pairs':
          el.innerHTML = pairsHtml();
          break;
        default:
          el.innerHTML = '<div class="task-loading">Задание готовится…</div>';
      }
      bindTask();
    }

    function answerButtonsHtml() {
      return '<div class="answer-row">' + task.options.map(function (label, i) {
        return '<button class="answer-btn" data-choice="' + i + '">' + label + '</button>';
      }).join('') + '</div>';
    }

    function countHtml() {
      return '<div class="count-grid">' + repeatIcons(task.objectIcon, task.objectCount) + '</div>' +
        answerButtonsHtml();
    }

    function mathHtml() {
      const m = task.math;
      let objects = '';
      if (task.objectCount) {
        const faded = task.fadedCount || 0;
        let icons = '';
        for (let i = 0; i < task.objectCount; i++) {
          icons += icon(task.objectIcon, 'object-icon' + (i >= task.objectCount - faded ? ' faded' : ''));
        }
        objects = '<div class="object-line">' + icons + '</div>';
      }
      return '<div class="math-card">' +
        '<span>' + m.a + '</span><span class="math-op">' + m.op + '</span><span>' + m.b + '</span>' +
        '<span class="math-op">=</span><span class="math-q">?</span>' +
        '</div>' + objects + answerButtonsHtml();
    }

    function compareHtml() {
      function panel(side, count) {
        return '<button class="compare-panel" data-compare="' + side + '">' +
          '<div class="icon-grid">' + repeatIcons(task.objectIcon, count) + '</div>' +
          '<span class="compare-label">' + (side === 0 ? 'Слева' : 'Справа') + '</span>' +
          '</button>';
      }
      return '<div class="compare-row">' + panel(0, task.leftCount) + panel(1, task.rightCount) + '</div>';
    }

    function choiceHtml() {
      if (task.optionIcons) {
        return '<div class="choice-grid">' + task.options.map(function (label, i) {
          return '<button class="choice-btn" data-choice="' + i + '">' +
            icon(task.optionIcons[i], 'task-icon') + '<span>' + label + '</span></button>';
        }).join('') + '</div>';
      }
      return answerButtonsHtml();
    }

    function logicHtml() {
      return '<div class="logic-grid">' + task.optionIcons.map(function (name, i) {
        return '<button class="logic-btn" data-choice="' + i + '" aria-label="' +
          (D.ICON_NAMES[name] || 'предмет') + '">' + icon(name, 'logic-icon') + '</button>';
      }).join('') + '</div>';
    }

    function sequenceHtml() {
      let slots = '';
      for (let i = 0; i < task.sequence.length; i++) {
        slots += '<span class="seq-slot" data-slot="' + i + '">?</span>';
      }
      let buttons = '';
      task.options.forEach(function (num) {
        buttons += '<button class="seq-btn" data-num="' + num + '">' + num + '</button>';
      });
      return '<div class="seq-slots" id="seqSlots">' + slots + '</div>' +
        '<div class="seq-options">' + buttons + '</div>';
    }

    function patternHtml() {
      let row = '';
      task.pattern.forEach(function (item) {
        row += '<span class="pattern-item">' +
          D.shapeIcon(item.shape, D.PATTERN_COLORS[item.color], 'task-icon') + '</span>';
      });
      row += '<span class="pattern-question">?</span>';
      let options = '';
      task.options.forEach(function (item, i) {
        options += '<button class="pattern-option" data-pattern="' + i + '" aria-label="Вариант ' + (i + 1) + '">' +
          D.shapeIcon(item.shape, D.PATTERN_COLORS[item.color], 'task-icon') + '</button>';
      });
      return '<div class="pattern-row">' + row + '</div>' +
        '<div class="pattern-options">' + options + '</div>';
    }

    function pairsHtml() {
      let cards = '';
      task.pairIcons.forEach(function (name, i) {
        cards += '<button class="memory-card" data-pair="' + i + '" aria-label="Карточка ' + (i + 1) + '">' +
          '<span class="memory-face memory-back">' + icon('paw', 'memory-paw') + '</span>' +
          '<span class="memory-face memory-front">' + icon(name, 'memory-icon') + '</span>' +
          '</button>';
      });
      return '<div class="memory-grid">' + cards + '</div>';
    }

    function bindCommon() {
      container.querySelectorAll('[data-task-exit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.destroyed) return;
          A.sfx('close');
          if (opts.onExit) opts.onExit();
        });
      });
      const hintBtn = container.querySelector('[data-task-hint]');
      if (hintBtn) {
        hintBtn.addEventListener('click', function () {
          if (session.destroyed) return;
          session.hintOpen = !session.hintOpen;
          if (session.hintOpen) {
            showHint(true);
            A.speak(task.hint);
          } else {
            container.querySelector('#taskHint').classList.remove('show');
          }
        });
      }
      const speakBtn = container.querySelector('[data-task-speak]');
      if (speakBtn) {
        speakBtn.addEventListener('click', function () {
          A.sfx('tap');
          A.speak(task.voiceText || task.prompt);
        });
      }
    }

    function bindTask() {
      container.querySelectorAll('[data-choice]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.locked || session.finished) return;
          const index = Number(btn.getAttribute('data-choice'));
          if (index === task.correct) {
            btn.classList.add('correct');
            correctAnswer(btn);
          } else {
            btn.classList.add('wrong');
            later(function () { btn.classList.remove('wrong'); }, 700);
            mistake(true);
          }
        });
      });

      container.querySelectorAll('[data-compare]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.locked || session.finished) return;
          const index = Number(btn.getAttribute('data-compare'));
          if (index === task.correct) {
            btn.classList.add('correct');
            correctAnswer(btn);
          } else {
            btn.classList.add('wrong');
            later(function () { btn.classList.remove('wrong'); }, 700);
            mistake(true);
          }
        });
      });

      container.querySelectorAll('[data-pattern]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.locked || session.finished) return;
          const index = Number(btn.getAttribute('data-pattern'));
          if (index === task.correct) {
            btn.classList.add('correct');
            correctAnswer(btn);
          } else {
            btn.classList.add('wrong');
            later(function () { btn.classList.remove('wrong'); }, 700);
            mistake(true);
          }
        });
      });

      container.querySelectorAll('[data-num]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.locked || session.finished || btn.disabled) return;
          const num = Number(btn.getAttribute('data-num'));
          const expected = task.sequence[session.picked.length];
          if (num === expected) {
            session.picked.push(num);
            btn.disabled = true;
            btn.classList.add('used');
            updateSequenceSlots();
            A.sfx('tap');
            if (session.picked.length === task.sequence.length) {
              session.locked = true;
              later(function () {
                correctAnswer(null);
              }, 220);
            }
          } else {
            A.sfx('wrong');
            btn.classList.add('wrong');
            later(function () { btn.classList.remove('wrong'); }, 700);
            mistake(false);
          }
        });
      });

      container.querySelectorAll('[data-pair]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.locked || session.finished) return;
          const idx = Number(btn.getAttribute('data-pair'));
          if (btn.classList.contains('matched') || btn.classList.contains('flipped')) return;
          const name = task.pairIcons[idx];
          btn.classList.add('flipped');
          A.sfx('tap');
          if (!session.firstPair) {
            session.firstPair = { idx: idx, name: name, el: btn };
            return;
          }
          const first = session.firstPair;
          if (first.idx === idx) return;
          if (first.name === name) {
            first.el.classList.add('matched');
            btn.classList.add('matched');
            session.firstPair = null;
            session.matchedPairs++;
            A.sfx('coin');
            if (session.matchedPairs >= task.pairIcons.length / 2) {
              session.locked = true;
              later(function () {
                correctAnswer(null, 'Все пары найдены!');
              }, 420);
            }
          } else {
            session.locked = true;
            A.sfx('wrong');
            mistake(false);
            later(function () {
              first.el.classList.remove('flipped');
              btn.classList.remove('flipped');
              session.firstPair = null;
              session.locked = false;
            }, 760);
          }
        });
      });
    }

    function updateSequenceSlots() {
      const slots = container.querySelectorAll('.seq-slot');
      slots.forEach(function (slot, i) {
        if (i < session.picked.length) {
          slot.textContent = String(session.picked[i]);
          slot.classList.add('filled');
        } else {
          slot.textContent = '?';
          slot.classList.remove('filled');
        }
      });
    }

    function correctAnswer(button, customSub) {
      if (session.finished || session.destroyed) return;
      session.locked = true;
      A.sfx('correct');
      const praise = session.mistakes === 0 ? 'Отлично!' : (session.mistakes === 1 ? 'Молодец!' : 'Получилось!');
      const sub = customSub || (session.mistakes === 0 ? 'Без единой ошибки' : 'Ты справился!');
      showFeedback('🌟', praise, sub, true);
      later(function () {
        finish();
      }, 1050);
    }

    function mistake(withOverlay) {
      if (session.finished || session.destroyed) return;
      session.mistakes++;
      if (opts.onMistake) opts.onMistake(session.mistakes, task);
      if (session.mistakes >= 2) showHint(false);
      if (withOverlay) {
        session.locked = true;
        showFeedback('🙂', 'Почти!', task.hint, false);
        later(function () {
          const fb = container.querySelector('.task-feedback');
          if (fb) fb.remove();
          session.locked = false;
        }, 1050);
      }
    }

    function showFeedback(emoji, title, sub, stay) {
      const old = container.querySelector('.task-feedback');
      if (old) old.remove();
      const div = document.createElement('div');
      div.className = 'task-feedback';
      div.innerHTML = '<div class="big">' + emoji + '</div>' +
        '<div class="msg">' + title + '</div>' +
        '<div class="sub">' + (sub || '') + '</div>';
      container.appendChild(div);
      if (!stay) {
        later(function () {
          if (div.parentNode) div.parentNode.removeChild(div);
        }, 950);
      }
    }

    function showHint(speakIt) {
      const box = container.querySelector('#taskHint');
      if (!box) return;
      let text = task.hint;
      if (session.mistakes >= 3 && task.kind !== 'pairs') {
        text += '<br><strong>Правильный ответ: ' + task.answerText + '</strong>';
      }
      box.innerHTML = text;
      box.classList.add('show');
      session.hintOpen = true;
      if (speakIt) A.speak(task.hint);
    }

    function finish() {
      if (session.finished || session.destroyed) return;
      session.finished = true;
      const stars = session.mistakes <= 0 ? 3 : (session.mistakes === 1 ? 2 : 1);
      const result = {
        task: task,
        mistakes: session.mistakes,
        stars: stars,
        seconds: Math.max(0, (Date.now() - session.started) / 1000)
      };
      if (opts.onFinish) opts.onFinish(result);
    }

    function destroy() {
      session.destroyed = true;
      clearTimers();
      A.stopSpeaking();
    }

    render();
    return { destroy: destroy, session: session };
  }

  window.OstrovTasks.mount = mount;
})();
