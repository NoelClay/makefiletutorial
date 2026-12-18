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

  function createLab(labId) {
    if (labId === 'relink') {
      return createRelinkLab();
    }
    throw new Error('Unknown lab: ' + labId);
  }

  return {
    createLab: createLab
  };
});
