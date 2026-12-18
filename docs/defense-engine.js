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
      state.relinkWarning = false;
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
      state.relinkWarning = false;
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

  function createBonusLab() {
    var now;
    var state;
    var lastLinkSignature;
    var hasSuccessfulBonusRun;

    function freshState() {
      return {
        labId: 'bonus',
        files: {
          'main.c': fileState(true, 1),
          'bonus.c': fileState(true, 1),
          'main.o': fileState(false, null),
          'bonus.o': fileState(false, null),
          'app': fileState(false, null)
        },
        settings: { bonusMode: 'guarded' },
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
      hasSuccessfulBonusRun = false;
      state = freshState();
    }

    function sourceSignature() {
      return ['main.c', 'bonus.c'].map(function (path) {
        var f = state.files[path];
        return path + ':' + (f.exists ? f.mtime : 'missing');
      }).join('|');
    }

    function objectNeedsBuild(src, obj) {
      var source = state.files[src];
      var object = state.files[obj];
      if (!source || !source.exists) return true;
      return !object.exists || source.mtime > object.mtime;
    }

    function compileObject(src, obj) {
      var source = state.files[src];
      if (!source || !source.exists) {
        log(
          state,
          'error',
          "make: *** No rule to make target '" + src + "', needed by '" + obj + "'.  Stop."
        );
        return false;
      }
      log(state, 'cmd', 'cc -Wall -Wextra -Werror -c ' + src + ' -o ' + obj);
      state.files[obj] = fileState(true, ++now);
      state.metrics.compiles += 1;
      return true;
    }

    function linkApp(prereqs, compilesThisRun) {
      var appExistedBefore = state.files.app.exists;
      var signature = sourceSignature();
      var isRelink =
        appExistedBefore &&
        lastLinkSignature === signature &&
        compilesThisRun === 0;

      log(
        state,
        'cmd',
        'cc -Wall -Wextra -Werror ' + prereqs.join(' ') + ' -o app'
      );
      state.files.app = fileState(true, ++now);
      state.metrics.links += 1;
      if (isRelink) {
        state.metrics.relinks += 1;
        state.relinkWarning = true;
      }
      lastLinkSignature = signature;
    }

    function runAll() {
      state.relinkWarning = false;
      var compilesThisRun = 0;

      if (objectNeedsBuild('main.c', 'main.o')) {
        if (!compileObject('main.c', 'main.o')) return;
        compilesThisRun += 1;
      }

      var app = state.files.app;
      var needLink = !app.exists || state.files['main.o'].mtime > app.mtime;
      if (needLink) {
        linkApp(['main.o'], compilesThisRun);
      } else if (compilesThisRun === 0) {
        log(state, 'info', "make: Nothing to be done for 'all'.");
      }
    }

    function runBonus() {
      state.relinkWarning = false;
      var compilesThisRun = 0;

      if (objectNeedsBuild('main.c', 'main.o')) {
        if (!compileObject('main.c', 'main.o')) return;
        compilesThisRun += 1;
      }
      if (objectNeedsBuild('bonus.c', 'bonus.o')) {
        if (!compileObject('bonus.c', 'bonus.o')) return;
        compilesThisRun += 1;
      }

      if (state.settings.bonusMode === 'guarded') {
        var app = state.files.app;
        var needLink =
          !app.exists ||
          state.files['main.o'].mtime > app.mtime ||
          state.files['bonus.o'].mtime > app.mtime;

        if (needLink) {
          linkApp(['main.o', 'bonus.o'], compilesThisRun);
        } else if (compilesThisRun === 0) {
          log(state, 'info', "make[1]: 'app' is up to date.");
          if (hasSuccessfulBonusRun) {
            state.completed = true;
          }
        }
        hasSuccessfulBonusRun = true;
      } else {
        linkApp(['main.o', 'bonus.o'], compilesThisRun);
      }
    }

    function runClean(removeApp) {
      state.relinkWarning = false;
      log(state, 'cmd', 'rm -f main.o bonus.o');
      state.files['main.o'] = fileState(false, null);
      state.files['bonus.o'] = fileState(false, null);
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
        } else if (target === 'bonus') {
          runBonus();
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
          if (action.key === 'bonusMode') {
            hasSuccessfulBonusRun = false;
          }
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

  function createArchiveLab() {
    var now;
    var state;

    function freshState() {
      return {
        labId: 'archive',
        files: {
          'ft_isalpha.c': fileState(true, 1),
          'ft_bonus.c': fileState(true, 1),
          'ft_isalpha.o': fileState(false, null),
          'ft_bonus.o': fileState(false, null),
          'libft.a': fileState(false, null)
        },
        settings: {},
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
      state = freshState();
    }

    function objectNeedsBuild(src, obj) {
      var source = state.files[src];
      var object = state.files[obj];
      if (!source || !source.exists) return true;
      return !object.exists || source.mtime > object.mtime;
    }

    function compileObject(src, obj) {
      var source = state.files[src];
      if (!source || !source.exists) {
        log(
          state,
          'error',
          "make: *** No rule to make target '" + src + "', needed by '" + obj + "'.  Stop."
        );
        return false;
      }
      log(state, 'cmd', 'cc -Wall -Wextra -Werror -c ' + src + ' -o ' + obj);
      state.files[obj] = fileState(true, ++now);
      state.metrics.compiles += 1;
      return true;
    }

    function runAr(memberObjects) {
      log(state, 'cmd', 'ar rcs libft.a ' + memberObjects.join(' '));
      state.files['libft.a'] = fileState(true, ++now);
      state.metrics.archives += 1;
      memberObjects.forEach(function (member) {
        if (state.archiveMembers.indexOf(member) === -1) {
          state.archiveMembers.push(member);
        }
      });
    }

    function runAll() {
      var compilesThisRun = 0;

      if (objectNeedsBuild('ft_isalpha.c', 'ft_isalpha.o')) {
        if (!compileObject('ft_isalpha.c', 'ft_isalpha.o')) return;
        compilesThisRun += 1;
      }

      var archive = state.files['libft.a'];
      var needAr =
        !archive.exists ||
        state.files['ft_isalpha.o'].mtime > archive.mtime;

      if (needAr) {
        runAr(['ft_isalpha.o']);
      } else if (compilesThisRun === 0) {
        log(state, 'info', "make: Nothing to be done for 'all'.");
        if (archive.exists) {
          state.completed = true;
        }
      }
    }

    function runBonus() {
      var compilesThisRun = 0;

      if (objectNeedsBuild('ft_isalpha.c', 'ft_isalpha.o')) {
        if (!compileObject('ft_isalpha.c', 'ft_isalpha.o')) return;
        compilesThisRun += 1;
      }
      if (objectNeedsBuild('ft_bonus.c', 'ft_bonus.o')) {
        if (!compileObject('ft_bonus.c', 'ft_bonus.o')) return;
        compilesThisRun += 1;
      }

      var archive = state.files['libft.a'];
      var needAr =
        !archive.exists ||
        state.files['ft_isalpha.o'].mtime > archive.mtime ||
        state.files['ft_bonus.o'].mtime > archive.mtime;

      if (needAr) {
        runAr(['ft_isalpha.o', 'ft_bonus.o']);
      } else if (compilesThisRun === 0) {
        log(state, 'info', "make[1]: 'libft.a' is up to date.");
        if (archive.exists) {
          state.completed = true;
        }
      }
    }

    function runClean(removeArchive) {
      log(state, 'cmd', 'rm -f ft_isalpha.o ft_bonus.o');
      state.files['ft_isalpha.o'] = fileState(false, null);
      state.files['ft_bonus.o'] = fileState(false, null);
      if (removeArchive) {
        log(state, 'cmd', 'rm -f libft.a');
        state.files['libft.a'] = fileState(false, null);
        state.archiveMembers = [];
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
        } else if (target === 'bonus') {
          runBonus();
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
    if (labId === 'header') {
      return createHeaderLab();
    }
    if (labId === 'bonus') {
      return createBonusLab();
    }
    if (labId === 'archive') {
      return createArchiveLab();
    }
    throw new Error('Unknown lab: ' + labId);
  }

  return {
    createLab: createLab
  };
});
