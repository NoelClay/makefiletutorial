(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DefenseEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function emptyMetrics() {
    return { compiles: 0, links: 0, archives: 0, relinks: 0 };
  }

  function fileState(exists, mtime) {
    return exists ? { exists: true, mtime: mtime } : { exists: false, mtime: null };
  }

  function log(state, kind, text) {
    state.logs.push({ kind: kind, text: text });
  }

  function createRelinkLab() {
    var now;
    var state;
    var lastLinkSignature;

    function freshState() {
      return {
        labId: 'relink',
        files: {
          'main.c': fileState(true, 1),
          'utils.c': fileState(true, 1),
          'main.o': fileState(false, null),
          'utils.o': fileState(false, null),
          'app': fileState(false, null)
        },
        settings: { phonyName: false },
        logs: [],
        metrics: emptyMetrics(),
        archiveMembers: [],
        dFiles: {},
        staleHeader: false,
        completed: false,
        relinkWarning: false
      };
    }

    function init() {
      now = 1;
      lastLinkSignature = null;
      state = freshState();
    }

    function sourceSignature() {
      return ['main.c', 'utils.c'].map(function (path) {
        var f = state.files[path];
        return path + ':' + (f.exists ? f.mtime : 'missing');
      }).join('|');
    }

    function sourceMissingError(src, obj) {
      log(
        state,
        'error',
        "make: *** No rule to make target '" + src + "', needed by '" + obj + "'.  Stop."
      );
    }

    function compileObject(src, obj) {
      var source = state.files[src];
      if (!source || !source.exists) {
        sourceMissingError(src, obj);
        return false;
      }
      log(state, 'cmd', 'cc -Wall -Wextra -Werror -c ' + src + ' -o ' + obj);
      state.files[obj] = fileState(true, ++now);
      state.metrics.compiles += 1;
      return true;
    }

    function objectNeedsRebuild(src, obj) {
      var source = state.files[src];
      var object = state.files[obj];
      if (!source || !source.exists) return true;
      return !object.exists || source.mtime > object.mtime;
    }

    function linkApp(compilesThisRun) {
      var appExistedBefore = state.files.app.exists;
      var signature = sourceSignature();
      var isRelink =
        appExistedBefore &&
        lastLinkSignature === signature &&
        compilesThisRun === 0;

      log(state, 'cmd', 'cc -Wall -Wextra -Werror main.o utils.o -o app');
      state.files.app = fileState(true, ++now);
      state.metrics.links += 1;
      if (isRelink) {
        state.metrics.relinks += 1;
        state.relinkWarning = true;
      }
      lastLinkSignature = signature;
    }

    function runAll() {
      var pairs = [
        ['main.c', 'main.o'],
        ['utils.c', 'utils.o']
      ];
      var compilesThisRun = 0;
      var i;

      for (i = 0; i < pairs.length; i += 1) {
        if (objectNeedsRebuild(pairs[i][0], pairs[i][1])) {
          if (!compileObject(pairs[i][0], pairs[i][1])) {
            return;
          }
          compilesThisRun += 1;
        }
      }

      var app = state.files.app;
      var needLink =
        !app.exists ||
        state.files['main.o'].mtime > app.mtime ||
        state.files['utils.o'].mtime > app.mtime ||
        state.settings.phonyName === true;
      var didLink = false;

      if (needLink) {
        linkApp(compilesThisRun);
        didLink = true;
      }

      if (!didLink && compilesThisRun === 0) {
        log(state, 'info', "make: Nothing to be done for 'all'.");
        if (state.files.app.exists && state.settings.phonyName !== true) {
          state.completed = true;
        }
      }
    }

    function runClean(removeApp) {
      log(state, 'cmd', 'rm -f main.o utils.o');
      state.files['main.o'] = fileState(false, null);
      state.files['utils.o'] = fileState(false, null);
      if (removeApp) {
        log(state, 'cmd', 'rm -f app');
        state.files.app = fileState(false, null);
      }
    }

    function getState() {
      return clone(state);
    }

    function dispatch(action) {
      action = action || {};
      var target;

      if (action.type === 'make') {
        target = action.target || 'all';
        if (target === 'all') {
          runAll();
        } else if (target === 'clean') {
          runClean(false);
        } else if (target === 'fclean') {
          runClean(true);
        } else if (target === 're') {
          runClean(true);
          runAll();
        }
      } else if (action.type === 'edit') {
        if (Object.prototype.hasOwnProperty.call(state.files, action.file) && state.files[action.file].exists) {
          state.files[action.file] = fileState(true, ++now);
        }
      } else if (action.type === 'delete') {
        if (Object.prototype.hasOwnProperty.call(state.files, action.file)) {
          state.files[action.file] = fileState(false, null);
        }
      } else if (action.type === 'restore') {
        if (Object.prototype.hasOwnProperty.call(state.files, action.file)) {
          state.files[action.file] = fileState(true, ++now);
        }
      } else if (action.type === 'setSetting') {
        if (Object.prototype.hasOwnProperty.call(state.settings, action.key)) {
          state.settings[action.key] = action.value;
        }
      } else if (action.type === 'reset') {
        init();
      }

      return getState();
    }

    init();

    return {
      getState: getState,
      dispatch: dispatch
    };
  }

  function createHeaderLab() {
    var now;
    var state;
    var pendingHeaderEdit;

    function freshState() {
      return {
        labId: 'header',
        files: {
          'main.c': fileState(true, 1),
          'utils.c': fileState(true, 1),
          'main.h': fileState(true, 1),
          'main.o': fileState(false, null),
          'utils.o': fileState(false, null),
          'app': fileState(false, null)
        },
        settings: { depMode: 'mmd-mp' },
        logs: [],
        metrics: emptyMetrics(),
        archiveMembers: [],
        dFiles: {},
        staleHeader: false,
        completed: false,
        relinkWarning: false
      };
    }

    function init() {
      now = 1;
      pendingHeaderEdit = false;
      state = freshState();
    }

    function flagString() {
      var mode = state.settings.depMode;
      if (mode === 'mmd-mp') return '-MMD -MP ';
      if (mode === 'mmd') return '-MMD ';
      return '';
    }

    function compileCommand(src, obj) {
      return 'cc ' + flagString() + '-Wall -Wextra -Werror -c ' + src + ' -o ' + obj;
    }

    function updateStale() {
      var object = state.files['main.o'];
      var header = state.files['main.h'];
      state.staleHeader =
        state.settings.depMode === 'off' &&
        object.exists &&
        header.exists &&
        header.mtime > object.mtime;
    }

    function mainNeedsBuild() {
      var object = state.files['main.o'];
      var source = state.files['main.c'];
      var header = state.files['main.h'];
      var mode = state.settings.depMode;

      if (!object.exists) return true;
      if (source.mtime > object.mtime) return true;
      if (mode !== 'off') {
        if (!header.exists && mode === 'mmd-mp') return true;
        if (header.exists && header.mtime > object.mtime) return true;
      }
      return false;
    }

    function utilsNeedsBuild() {
      var object = state.files['utils.o'];
      var source = state.files['utils.c'];
      return !object.exists || source.mtime > object.mtime;
    }

    function compileMain() {
      var mode = state.settings.depMode;
      log(state, 'cmd', compileCommand('main.c', 'main.o'));
      state.metrics.compiles += 1;
      if (mode === 'mmd-mp' && !state.files['main.h'].exists) {
        log(state, 'error', 'main.c:1:10: fatal error: main.h: No such file or directory');
        log(state, 'error', 'compilation terminated.');
        return false;
      }
      state.files['main.o'] = fileState(true, ++now);
      if (mode === 'mmd' || mode === 'mmd-mp') {
        state.dFiles['main.d'] =
          'main.o: main.c main.h\n' + (mode === 'mmd-mp' ? 'main.h:\n' : '');
      }
      return true;
    }

    function compileUtils() {
      var mode = state.settings.depMode;
      log(state, 'cmd', compileCommand('utils.c', 'utils.o'));
      state.metrics.compiles += 1;
      state.files['utils.o'] = fileState(true, ++now);
      if (mode === 'mmd' || mode === 'mmd-mp') {
        state.dFiles['utils.d'] = 'utils.o: utils.c\n';
      }
    }

    function runAll() {
      var mode = state.settings.depMode;
      var compilesThisRun = 0;
      var mainCompiled = false;

      if (mode === 'mmd' && !state.files['main.h'].exists) {
        log(
          state,
          'error',
          "make: *** No rule to make target 'main.h', needed by 'main.o'.  Stop."
        );
        return;
      }

      if (mainNeedsBuild()) {
        if (!compileMain()) {
          return;
        }
        compilesThisRun += 1;
        mainCompiled = true;
      }

      if (utilsNeedsBuild()) {
        compileUtils();
        compilesThisRun += 1;
      }

      var app = state.files.app;
      var needLink =
        !app.exists ||
        state.files['main.o'].mtime > app.mtime ||
        state.files['utils.o'].mtime > app.mtime;

      if (needLink) {
        log(state, 'cmd', 'cc -Wall -Wextra -Werror main.o utils.o -o app');
        state.files.app = fileState(true, ++now);
        state.metrics.links += 1;
        if (mode === 'mmd-mp' && pendingHeaderEdit && mainCompiled) {
          state.completed = true;
          pendingHeaderEdit = false;
        }
      } else if (compilesThisRun === 0) {
        log(state, 'info', "make: Nothing to be done for 'all'.");
      }
    }

    function runClean(removeApp) {
      log(state, 'cmd', 'rm -f main.o utils.o main.d utils.d');
      state.files['main.o'] = fileState(false, null);
      state.files['utils.o'] = fileState(false, null);
      state.dFiles = {};
      if (removeApp) {
        log(state, 'cmd', 'rm -f app');
        state.files.app = fileState(false, null);
      }
    }

    function getState() {
      return clone(state);
    }

    function dispatch(action) {
      action = action || {};
      var target;

      if (action.type === 'make') {
        target = action.target || 'all';
        if (target === 'all') {
          runAll();
        } else if (target === 'clean') {
          runClean(false);
        } else if (target === 'fclean') {
          runClean(true);
        } else if (target === 're') {
          runClean(true);
          runAll();
        }
      } else if (action.type === 'edit') {
        if (Object.prototype.hasOwnProperty.call(state.files, action.file) && state.files[action.file].exists) {
          state.files[action.file] = fileState(true, ++now);
          if (action.file === 'main.h' && state.settings.depMode === 'mmd-mp') {
            pendingHeaderEdit = true;
          }
        }
      } else if (action.type === 'delete') {
        if (Object.prototype.hasOwnProperty.call(state.files, action.file)) {
          state.files[action.file] = fileState(false, null);
          if (action.file === 'main.h') pendingHeaderEdit = false;
        }
      } else if (action.type === 'restore') {
        if (Object.prototype.hasOwnProperty.call(state.files, action.file)) {
          state.files[action.file] = fileState(true, ++now);
        }
      } else if (action.type === 'setSetting') {
        if (Object.prototype.hasOwnProperty.call(state.settings, action.key)) {
          state.settings[action.key] = action.value;
          if (action.key === 'depMode') pendingHeaderEdit = false;
        }
      } else if (action.type === 'reset') {
        init();
      }

      updateStale();
      return getState();
    }

    init();
    updateStale();

    return {
      getState: getState,
      dispatch: dispatch
    };
  }

  function createLab(labId) {
    if (labId === 'relink') {
      return createRelinkLab();
    }
    if (labId === 'header') {
      return createHeaderLab();
    }
    throw new Error('Unknown lab: ' + labId);
  }

  return {
    createLab: createLab
  };
});
