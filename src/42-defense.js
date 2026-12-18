(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function getStorage(type) {
    try {
      return window[type] || null;
    } catch (err) {
      return null;
    }
  }

  function format(template, values) {
    return String(template).replace(/\{(\w+)\}/g, function (match, key) {
      return values && values[key] !== undefined ? String(values[key]) : '';
    });
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function getText(root, path, fallback) {
    var parts = path.split('.');
    var value = root;
    var i;
    for (i = 0; i < parts.length; i += 1) {
      if (value && Object.prototype.hasOwnProperty.call(value, parts[i])) {
        value = value[parts[i]];
      } else {
        return fallback !== undefined ? fallback : path;
      }
    }
    return typeof value === 'string' ? value : (fallback !== undefined ? fallback : path);
  }

  function init() {
    var Engine = window.DefenseEngine;
    var State = window.DefenseState;
    var Data = window.DefenseData;
    if (!Engine || !State || !Data) return;

    var lang = (document.documentElement.lang || '').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';
    var strings = (Data.strings && (Data.strings[lang] || Data.strings.en)) || {};
    var localStorageRef = getStorage('localStorage');
    var sessionStorageRef = getStorage('sessionStorage');
    var progress = State.loadProgress(localStorageRef);
    var labEntries = [];

    function str(path, values) {
      return format(getText(strings, path, path), values);
    }

    function markItemComplete(itemId) {
      if (!itemId || progress.completed[itemId] === true) return;
      progress = State.markCompleted(progress, itemId);
      State.saveProgress(localStorageRef, progress);
      renderProgress();
    }

    function renderProgress() {
      var readiness = State.computeReadiness(progress, Data.allItemIds || []);
      var earned = State.computeBadges(progress, Data.badges || []);

      document.querySelectorAll('[data-defense-readiness]').forEach(function (node) {
        node.textContent = readiness.percent + '%';
      });

      document.querySelectorAll('[data-defense-progress-fill]').forEach(function (fill) {
        fill.style.width = readiness.percent + '%';
        fill.setAttribute('aria-valuenow', String(readiness.percent));
      });

      document.querySelectorAll('[data-defense-readiness-detail]').forEach(function (node) {
        node.textContent = str('progress.completed', {
          done: readiness.completedCount,
          total: readiness.totalCount
        });
      });

      document.querySelectorAll('[data-defense-badges]').forEach(function (container) {
        container.textContent = '';
        (Data.badges || []).forEach(function (badge) {
          var isEarned = earned.indexOf(badge.id) !== -1;
          var card = el('div', 'defense-badge ' + (isEarned ? 'is-earned' : 'is-locked'));
          card.setAttribute('data-badge-id', badge.id);
          var icon = el('span', 'defense-badge-icon', isEarned ? '★' : '☆');
          icon.setAttribute('aria-hidden', 'true');
          var body = el('div', 'defense-badge-body');
          var name = str('badges.' + badge.id + '.name');
          var description = str('badges.' + badge.id + '.description');
          body.appendChild(el('strong', 'defense-badge-name', name));
          if (description) body.appendChild(el('p', 'defense-badge-description', description));
          body.appendChild(el(
            'span',
            'defense-badge-state',
            isEarned ? str('progress.earned') : str('progress.locked')
          ));
          card.appendChild(icon);
          card.appendChild(body);
          container.appendChild(card);
        });
      });
    }

    function getStatus(state) {
      var lastLog = state.logs.length ? state.logs[state.logs.length - 1] : null;
      if (state.relinkWarning) {
        return { key: 'status.relink', cls: 'is-danger' };
      }
      if (state.staleHeader) {
        return { key: 'status.stale', cls: 'is-warning' };
      }
      if (lastLog && lastLog.kind === 'error') {
        return { key: 'status.error', cls: 'is-danger' };
      }
      if (state.completed) {
        return { key: 'status.complete', cls: 'is-success' };
      }
      return { key: 'status.incomplete', cls: 'is-muted' };
    }

    function createButton(label, className, onClick) {
      var button = el('button', className || 'lab-button', label);
      button.type = 'button';
      button.addEventListener('click', onClick);
      return button;
    }

    var FILE_ACTIONS = {
      relink: {
        'main.c': ['edit'],
        'utils.c': ['edit'],
        'app': ['delete']
      },
      header: {
        'main.c': ['edit'],
        'main.h': ['edit', 'delete', 'restore']
      },
      bonus: {
        'main.c': ['edit'],
        'bonus.c': ['edit']
      },
      archive: {
        'ft_isalpha.c': ['edit'],
        'ft_bonus.c': ['edit']
      }
    };

    function fileActionLabel(actionType, file) {
      if (actionType === 'edit') {
        return str('actions.editFile', { file: file });
      }
      if (actionType === 'delete') {
        return str('actions.deleteFile', { file: file });
      }
      return str('actions.restoreFile', { file: file });
    }

    function performLabAction(entry, action) {
      try {
        entry.sim.dispatch(action);
      } catch (err) {
        // Keep the current state rendered even if an unexpected action arrives.
      }
      var snapshot = entry.sim.getState();
      renderLab(entry, snapshot);
      if (snapshot.completed) {
        markItemComplete('lab-' + entry.labId);
      }
    }

    function renderLab(entry, snapshot) {
      var labId = entry.labId;
      var widget = entry.widget;
      var state = snapshot || entry.sim.getState();
      var statusInfo = getStatus(state);

      widget.textContent = '';

      var header = el('div', 'lab-header');
      header.appendChild(el('h3', 'lab-title', str('labs.' + labId + '.title')));
      header.appendChild(el('p', 'lab-description', str('labs.' + labId + '.description')));
      widget.appendChild(header);

      var status = el('div', 'lab-status ' + statusInfo.cls, str(statusInfo.key));
      status.setAttribute('role', 'status');
      widget.appendChild(status);

      var filesSection = el('div', 'lab-files');
      filesSection.appendChild(el('h4', 'lab-subtitle', str('files.title')));
      var fileList = el('div', 'lab-file-list');
      Object.keys(state.files).forEach(function (path) {
        var info = state.files[path];
        var row = el('div', 'lab-file ' + (info.exists ? 'is-present' : 'is-missing'));
        row.setAttribute('data-file', path);
        var name = el('code', 'lab-file-name', path);
        var fileState = el(
          'span',
          'lab-file-state',
          info.exists ? str('files.present') : str('files.missing')
        );
        row.appendChild(name);
        row.appendChild(fileState);
        var actionTypes = (FILE_ACTIONS[labId] && FILE_ACTIONS[labId][path]) || [];
        actionTypes.forEach(function (actionType) {
          if ((actionType === 'edit' || actionType === 'delete') && !info.exists) return;
          if (actionType === 'restore' && info.exists) return;
          var button = createButton(
            fileActionLabel(actionType, path),
            'lab-file-action lab-action-' + actionType,
            function () {
              performLabAction(entry, { type: actionType, file: path });
            }
          );
          button.setAttribute('data-action', actionType);
          button.setAttribute('data-file', path);
          row.appendChild(button);
        });
        fileList.appendChild(row);
      });
      filesSection.appendChild(fileList);
      widget.appendChild(filesSection);

      var settingsSection = el('div', 'lab-settings');
      if (labId === 'relink') {
        var phonyLabel = el('label', 'lab-checkbox');
        var phonyInput = document.createElement('input');
        phonyInput.type = 'checkbox';
        phonyInput.checked = state.settings.phonyName === true;
        phonyInput.setAttribute('data-setting', 'phonyName');
        phonyInput.addEventListener('change', function () {
          performLabAction(entry, {
            type: 'setSetting',
            key: 'phonyName',
            value: phonyInput.checked
          });
        });
        phonyLabel.appendChild(phonyInput);
        phonyLabel.appendChild(el('span', null, str('settings.phonyName')));
        settingsSection.appendChild(phonyLabel);
      } else if (labId === 'header') {
        var depLabel = el('label', 'lab-select-label');
        depLabel.appendChild(el('span', null, str('settings.depMode')));
        var depSelect = document.createElement('select');
        depSelect.className = 'lab-select';
        depSelect.setAttribute('data-setting', 'depMode');
        [
          ['off', 'settings.depModeOff'],
          ['mmd', 'settings.depModeMmd'],
          ['mmd-mp', 'settings.depModeMmdMp']
        ].forEach(function (optionData) {
          var option = document.createElement('option');
          option.value = optionData[0];
          option.textContent = str(optionData[1]);
          depSelect.appendChild(option);
        });
        depSelect.value = state.settings.depMode;
        depSelect.addEventListener('change', function () {
          performLabAction(entry, {
            type: 'setSetting',
            key: 'depMode',
            value: depSelect.value
          });
        });
        depLabel.appendChild(depSelect);
        settingsSection.appendChild(depLabel);
      } else if (labId === 'bonus') {
        var bonusLabel = el('label', 'lab-select-label');
        bonusLabel.appendChild(el('span', null, str('settings.bonusMode')));
        var bonusSelect = document.createElement('select');
        bonusSelect.className = 'lab-select';
        bonusSelect.setAttribute('data-setting', 'bonusMode');
        [
          ['guarded', 'settings.bonusModeGuarded'],
          ['naive', 'settings.bonusModeNaive']
        ].forEach(function (optionData) {
          var option = document.createElement('option');
          option.value = optionData[0];
          option.textContent = str(optionData[1]);
          bonusSelect.appendChild(option);
        });
        bonusSelect.value = state.settings.bonusMode;
        bonusSelect.addEventListener('change', function () {
          performLabAction(entry, {
            type: 'setSetting',
            key: 'bonusMode',
            value: bonusSelect.value
          });
        });
        bonusLabel.appendChild(bonusSelect);
        settingsSection.appendChild(bonusLabel);
      }
      if (settingsSection.childNodes.length > 0) {
        widget.appendChild(settingsSection);
      }

      var metrics = el('div', 'lab-metrics');
      [
        ['compiles', 'metrics.compiles'],
        ['links', 'metrics.links'],
        ['archives', 'metrics.archives'],
        ['relinks', 'metrics.relinks']
      ].forEach(function (metric) {
        var value = state.metrics[metric[0]] || 0;
        var box = el('div', 'lab-metric' + (metric[0] === 'relinks' && value > 0 ? ' is-danger' : ''));
        box.setAttribute('data-metric', metric[0]);
        box.appendChild(el('span', 'lab-metric-label', str(metric[1])));
        box.appendChild(el('strong', 'lab-metric-value', String(value)));
        metrics.appendChild(box);
      });
      widget.appendChild(metrics);

      if (labId === 'archive') {
        var archiveSection = el('div', 'lab-archive');
        archiveSection.appendChild(el('h4', 'lab-subtitle', str('labs.archive.membersTitle')));
        if (state.archiveMembers.length === 0) {
          archiveSection.appendChild(el('p', 'lab-empty', str('labs.archive.membersEmpty')));
        } else {
          var memberList = el('ul', 'lab-archive-members');
          state.archiveMembers.forEach(function (member) {
            memberList.appendChild(el('li', null, member));
          });
          archiveSection.appendChild(memberList);
        }
        widget.appendChild(archiveSection);
      }

      if (labId === 'header' && entry.showD) {
        var dSection = el('div', 'lab-dfile');
        dSection.appendChild(el('h4', 'lab-subtitle', str('labs.header.dFileTitle')));
        var dContent = state.dFiles['main.d'] || str('labs.header.dFileEmpty');
        dSection.appendChild(el('pre', 'lab-dfile-content', dContent));
        widget.appendChild(dSection);
      }

      var controls = el('div', 'lab-controls');
      var actions;
      if (labId === 'relink') {
        actions = [
          ['actions.make', 'make', { type: 'make' }],
          ['actions.clean', 'make:clean', { type: 'make', target: 'clean' }],
          ['actions.fclean', 'make:fclean', { type: 'make', target: 'fclean' }]
        ];
      } else if (labId === 'header') {
        actions = [
          ['actions.make', 'make', { type: 'make' }],
          ['actions.clean', 'make:clean', { type: 'make', target: 'clean' }],
          ['actions.fclean', 'make:fclean', { type: 'make', target: 'fclean' }]
        ];
      } else if (labId === 'bonus') {
        actions = [
          ['actions.make', 'make', { type: 'make' }],
          ['actions.makeBonus', 'make:bonus', { type: 'make', target: 'bonus' }],
          ['actions.fclean', 'make:fclean', { type: 'make', target: 'fclean' }]
        ];
      } else {
        actions = [
          ['actions.make', 'make', { type: 'make' }],
          ['actions.makeBonus', 'make:bonus', { type: 'make', target: 'bonus' }],
          ['actions.fclean', 'make:fclean', { type: 'make', target: 'fclean' }]
        ];
      }
      actions.forEach(function (actionData) {
        var button = createButton(str(actionData[0]), 'lab-button', function () {
          performLabAction(entry, actionData[2]);
        });
        button.setAttribute('data-action', actionData[1]);
        controls.appendChild(button);
      });
      if (labId === 'header') {
        var inspectButton = createButton(
          str('labs.header.inspectD'),
          'lab-button lab-button-secondary',
          function () {
            entry.showD = !entry.showD;
            renderLab(entry);
          }
        );
        inspectButton.setAttribute('data-action', 'inspect-d');
        controls.appendChild(inspectButton);
      }
      var resetLabButton = createButton(
        str('actions.resetLab'),
        'lab-button lab-button-secondary',
        function () {
          entry.showD = false;
          performLabAction(entry, { type: 'reset' });
        }
      );
      resetLabButton.setAttribute('data-action', 'reset-lab');
      controls.appendChild(resetLabButton);
      widget.appendChild(controls);

      var logSection = el('div', 'lab-log-section');
      logSection.appendChild(el('h4', 'lab-subtitle', str('log.title')));
      var logBox = el('div', 'lab-log');
      logBox.setAttribute('aria-live', 'polite');
      if (state.logs.length === 0) {
        logBox.appendChild(el('div', 'lab-log-empty', str('log.empty')));
      } else {
        state.logs.slice(-40).forEach(function (logEntry) {
          var prefix = logEntry.kind === 'cmd' ? '$ ' : '';
          logBox.appendChild(el(
            'div',
            'lab-log-line kind-' + logEntry.kind,
            prefix + logEntry.text
          ));
        });
      }
      logSection.appendChild(logBox);
      widget.appendChild(logSection);
    }

    function renderQuiz(host, quizId) {
      var quiz = Data.quizzes && Data.quizzes[quizId];
      if (!quiz) return;
      var items = quiz.items || [];
      var solvedCount = 0;

      host.textContent = '';
      var widget = el('div', 'defense-quiz-widget');
      widget.setAttribute('data-quiz-widget', quizId);

      var header = el('div', 'quiz-header');
      header.appendChild(el('h3', 'quiz-title', str('quiz.title')));
      items.forEach(function (item) {
        if (progress.completed[item.id] === true) solvedCount += 1;
      });
      header.appendChild(el(
        'span',
        'quiz-count',
        str('quiz.solvedCount', { done: solvedCount, total: items.length })
      ));
      widget.appendChild(header);

      items.forEach(function (item, itemIndex) {
        var solved = progress.completed[item.id] === true;
        var content = item[lang] || item.en;
        var itemEl = el('div', 'quiz-item' + (solved ? ' is-solved' : ''));
        itemEl.setAttribute('data-question-id', item.id);

        var promptRow = el('div', 'quiz-prompt-row');
        promptRow.appendChild(el('p', 'quiz-prompt', (itemIndex + 1) + '. ' + content.prompt));
        if (solved) {
          promptRow.appendChild(el('span', 'quiz-solved-tag', str('quiz.solvedLabel')));
        }
        itemEl.appendChild(promptRow);

        var options = el('div', 'quiz-options');
        content.options.forEach(function (optionText, optionIndex) {
          var optionButton = el('button', 'quiz-option', optionText);
          optionButton.type = 'button';
          optionButton.setAttribute('data-option-index', String(optionIndex));
          if (solved) {
            optionButton.disabled = true;
            if (optionIndex === item.answer) {
              optionButton.classList.add('is-correct');
            }
          } else {
            optionButton.addEventListener('click', function () {
              if (optionIndex === item.answer) {
                markItemComplete(item.id);
                renderQuiz(host, quizId);
              } else {
                options.querySelectorAll('.quiz-option').forEach(function (button) {
                  button.classList.remove('is-incorrect');
                });
                optionButton.classList.add('is-incorrect');
                setFeedback(
                  itemEl,
                  'incorrect',
                  str('quiz.incorrect') + ' ' + str('quiz.tryAgain'),
                  str('quiz.explanation') + ' ' + content.explain
                );
              }
            });
          }
          options.appendChild(optionButton);
        });
        itemEl.appendChild(options);

        var feedback = el('div', 'quiz-feedback');
        feedback.hidden = true;
        if (solved) {
          setFeedbackInto(
            feedback,
            'correct',
            str('quiz.correct'),
            str('quiz.explanation') + ' ' + content.explain
          );
        }
        itemEl.appendChild(feedback);
        widget.appendChild(itemEl);
      });

      var complete = items.length > 0 && solvedCount === items.length;
      widget.appendChild(el(
        'p',
        'quiz-result ' + (complete ? 'is-complete' : 'is-incomplete'),
        complete ? str('quiz.complete') : str('quiz.incomplete')
      ));

      host.appendChild(widget);
    }

    function setFeedbackInto(feedback, kind, titleText, explainText) {
      feedback.hidden = false;
      feedback.className = 'quiz-feedback ' + (kind === 'correct' ? 'is-correct' : 'is-incorrect');
      feedback.textContent = '';
      feedback.appendChild(el('p', 'quiz-feedback-title', titleText));
      feedback.appendChild(el('p', 'quiz-explain', explainText));
    }

    function setFeedback(itemEl, kind, titleText, explainText) {
      var feedback = itemEl.querySelector('.quiz-feedback');
      if (!feedback) {
        feedback = el('div', 'quiz-feedback');
        itemEl.appendChild(feedback);
      }
      setFeedbackInto(feedback, kind, titleText, explainText);
    }

    function renderAllQuizzes() {
      document.querySelectorAll('[data-quiz]').forEach(function (host) {
        renderQuiz(host, host.getAttribute('data-quiz'));
      });
    }

    function resetAll() {
      progress = State.resetProgress(localStorageRef);
      labEntries.forEach(function (entry) {
        entry.showD = false;
        try {
          entry.sim.dispatch({ type: 'reset' });
        } catch (err) {
          // Ignore reset errors from a missing engine.
        }
        renderLab(entry);
      });
      renderAllQuizzes();
      renderProgress();
    }

    function setupResetButtons() {
      document.querySelectorAll('[data-defense-reset]').forEach(function (button) {
        button.textContent = str('reset.button');
        button.addEventListener('click', function () {
          if (typeof window.confirm === 'function' && !window.confirm(str('reset.confirm'))) {
            return;
          }
          resetAll();
        });
      });
    }

    function setupLanguageToggle() {
      document.querySelectorAll('[data-lang-toggle]').forEach(function (link) {
        link.addEventListener('click', function () {
          if (!sessionStorageRef) return;
          try {
            var headings = document.querySelectorAll('.content h1, .content h2');
            var index = 0;
            var i;
            for (i = 0; i < headings.length; i += 1) {
              if (headings[i].getBoundingClientRect().top <= 120) {
                index = i;
              }
            }
            sessionStorageRef.setItem('defense-section-index', String(index));
            sessionStorageRef.setItem('defense-restore-section', '1');
          } catch (err) {
            // Storage can be blocked; navigation still works without restore.
          }
        });
      });
    }

    function restoreSection() {
      if (!sessionStorageRef) return;
      try {
        if (sessionStorageRef.getItem('defense-restore-section') !== '1') return;
        var raw = sessionStorageRef.getItem('defense-section-index');
        sessionStorageRef.removeItem('defense-restore-section');
        sessionStorageRef.removeItem('defense-section-index');
        var index = parseInt(raw, 10);
        var headings = document.querySelectorAll('.content h1, .content h2');
        if (!isNaN(index) && headings[index]) {
          headings[index].scrollIntoView();
        }
      } catch (err) {
        // Ignore blocked storage.
      }
    }

    State.saveLang(localStorageRef, lang);

    document.querySelectorAll('[data-lab]').forEach(function (host) {
      var labId = host.getAttribute('data-lab');
      var sim;
      try {
        sim = Engine.createLab(labId);
      } catch (err) {
        return;
      }
      host.textContent = '';
      var widget = el('div', 'defense-lab-widget');
      widget.setAttribute('data-lab-widget', labId);
      host.appendChild(widget);
      var entry = {
        labId: labId,
        host: host,
        widget: widget,
        sim: sim,
        showD: false
      };
      labEntries.push(entry);
      renderLab(entry);
    });

    renderAllQuizzes();
    renderProgress();
    setupResetButtons();
    setupLanguageToggle();
    restoreSection();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
