/**
 * Local simulation history. Completed runs stay in this browser after refresh.
 */
(function (root) {
  const KEY = "quakeshield.history.v1";
  const MAX_RUNS = 15;

  function isEntry(entry) {
    return Boolean(
      entry &&
      typeof entry.id === "string" &&
      typeof entry.savedAt === "string" &&
      isFinite(entry.intensity) &&
      isFinite(entry.pga) &&
      isFinite(entry.duration) &&
      isFinite(entry.convMaxDisp) &&
      isFinite(entry.isoMaxDisp) &&
      isFinite(entry.convPeakAcc) &&
      isFinite(entry.isoPeakAcc)
    );
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter(isEntry);
    } catch (err) {
      return [];
    }
  }

  function write(list) {
    localStorage.setItem(KEY, JSON.stringify(list));
  }

  function withoutSeries(entry) {
    const copy = Object.assign({}, entry);
    delete copy.series;
    return copy;
  }

  function add(entry) {
    const list = load();
    list.unshift(entry);
    if (list.length > MAX_RUNS) list.length = MAX_RUNS;
    try {
      write(list);
      return list;
    } catch (err) {
      try {
        write(list.map(withoutSeries));
        const error = new Error("History was saved without time-history charts because browser storage is full.");
        error.partial = true;
        throw error;
      } catch (inner) {
        if (inner.partial) throw inner;
        throw new Error("The browser could not store this run.");
      }
    }
  }

  function clear() {
    localStorage.removeItem(KEY);
  }

  root.QuakeStore = {
    load: load,
    add: add,
    clear: clear
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
