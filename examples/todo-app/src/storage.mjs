import { decodeBackup } from './backup.mjs';

export const listKey = 'xiaoqingdan.v1';

function readList(raw) {
  if (raw === null) return { tasks: [], theme: 'light', density: 'room' };
  const tasks = decodeBackup(raw);
  const meta = JSON.parse(raw);
  return {
    tasks,
    theme: meta.theme === 'dark' ? 'dark' : 'light',
    density: meta.density === 'compact' ? 'compact' : 'room'
  };
}

export function openList(getStorage = () => window.localStorage) {
  let raw;
  let data = readList(null);
  let mode = 'saved';

  function load(next) {
    raw = next;
    try {
      data = readList(next);
      mode = 'saved';
    } catch {
      mode = 'damaged';
    }
  }

  try {
    const storage = getStorage();
    load(storage.getItem(listKey));
    if (raw === null) {
      // Some browsers allow reads but deny writes in private mode.
      const probeKey = listKey + '.probe';
      storage.setItem(probeKey, '1');
      storage.removeItem(probeKey);
    }
  } catch {
    mode = 'temporary';
  }

  function sync() {
    if (mode !== 'saved') return false;
    try {
      const next = getStorage().getItem(listKey);
      if (next === raw) return false;
      load(next);
      return true;
    } catch {
      mode = 'temporary';
      return false;
    }
  }

  function write(next) {
    const storage = getStorage();
    const current = storage.getItem(listKey);
    if (current !== raw && !(raw === undefined && current === null)) return false;
    const encoded = JSON.stringify({ version: 1, ...next });
    storage.setItem(listKey, encoded);
    raw = encoded;
    mode = 'saved';
    return true;
  }

  return {
    get data() { return data; },
    get mode() { return mode; },
    get original() { return raw; },
    sync,
    save(next) {
      if (mode === 'saved') {
        try {
          if (!write(next)) {
            sync();
            return false;
          }
        } catch {
          mode = 'temporary';
        }
      }
      data = next;
      return true;
    },
    recover() {
      try {
        return write(data);
      } catch {
        return false;
      }
    }
  };
}
