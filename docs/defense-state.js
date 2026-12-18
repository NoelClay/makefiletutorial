(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DefenseState = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STORAGE_KEYS = {
    progress: 'defense-progress-v1',
    lang: 'defense-lang'
  };

  function read(storage, key) {
    if (!storage || typeof storage.getItem !== 'function') return null;
    try {
      return storage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function write(storage, key, value) {
    if (!storage || typeof storage.setItem !== 'function') return false;
    try {
      storage.setItem(key, value);
      return true;
    } catch (err) {
      return false;
    }
  }

  function emptyProgress() {
    return { completed: {} };
  }

  function normalizeProgress(value) {
    var result = emptyProgress();
    var completed;
    var key;

    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return result;
    }
    completed = value.completed;
    if (!completed || typeof completed !== 'object' || Array.isArray(completed)) {
      return result;
    }

    for (key in completed) {
      if (
        Object.prototype.hasOwnProperty.call(completed, key) &&
        completed[key] === true
      ) {
        result.completed[key] = true;
      }
    }
    return result;
  }

  function loadProgress(storage) {
    var raw = read(storage, STORAGE_KEYS.progress);
    if (typeof raw !== 'string' || raw === '') {
      return emptyProgress();
    }
    try {
      return normalizeProgress(JSON.parse(raw));
    } catch (err) {
      return emptyProgress();
    }
  }

  function saveProgress(storage, progress) {
    try {
      return write(
        storage,
        STORAGE_KEYS.progress,
        JSON.stringify(normalizeProgress(progress))
      );
    } catch (err) {
      return false;
    }
  }

  function markCompleted(progress, itemId) {
    var next = normalizeProgress(progress);
    if (typeof itemId === 'string' && itemId.length > 0) {
      next.completed[itemId] = true;
    }
    return next;
  }

  function resetProgress(storage) {
    var empty = emptyProgress();
    if (storage && typeof storage.removeItem === 'function') {
      try {
        storage.removeItem(STORAGE_KEYS.progress);
        return empty;
      } catch (err) {
        // Fall through to writing an empty value when removeItem is blocked.
      }
    }
    saveProgress(storage, empty);
    return empty;
  }

  function computeReadiness(progress, itemIds) {
    var normalized = normalizeProgress(progress);
    var unique = [];
    var seen = {};
    var ids = Array.isArray(itemIds) ? itemIds : [];
    var completedCount = 0;
    var i;
    var id;

    for (i = 0; i < ids.length; i += 1) {
      id = ids[i];
      if (!Object.prototype.hasOwnProperty.call(seen, id)) {
        seen[id] = true;
        unique.push(id);
      }
    }

    for (i = 0; i < unique.length; i += 1) {
      if (normalized.completed[unique[i]] === true) {
        completedCount += 1;
      }
    }

    return {
      completedCount: completedCount,
      totalCount: unique.length,
      percent: unique.length > 0
        ? Math.round((completedCount / unique.length) * 100)
        : 0
    };
  }

  function computeBadges(progress, badgeDefs) {
    var normalized = normalizeProgress(progress);
    var badges = [];
    var defs = Array.isArray(badgeDefs) ? badgeDefs : [];
    var i;
    var j;
    var def;
    var items;
    var earned;

    for (i = 0; i < defs.length; i += 1) {
      def = defs[i];
      if (!def || typeof def.id !== 'string' || !Array.isArray(def.items)) {
        continue;
      }
      earned = true;
      items = def.items;
      for (j = 0; j < items.length; j += 1) {
        if (normalized.completed[items[j]] !== true) {
          earned = false;
          break;
        }
      }
      if (earned) {
        badges.push(def.id);
      }
    }
    return badges;
  }

  function loadLang(storage) {
    var raw = read(storage, STORAGE_KEYS.lang);
    if (raw === 'en' || raw === 'ko') return raw;
    return null;
  }

  function saveLang(storage, lang) {
    if (lang !== 'en' && lang !== 'ko') return false;
    return write(storage, STORAGE_KEYS.lang, lang);
  }

  return {
    STORAGE_KEYS: STORAGE_KEYS,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    markCompleted: markCompleted,
    resetProgress: resetProgress,
    computeReadiness: computeReadiness,
    computeBadges: computeBadges,
    loadLang: loadLang,
    saveLang: saveLang
  };
});
