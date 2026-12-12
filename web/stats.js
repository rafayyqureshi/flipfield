const Stats = (() => {
  const sum = (x) => x.reduce((t, v) => t + v, 0),
    mean = (x) => sum(x) / x.length,
    std = (x) => {
      const m = mean(x);
      return Math.sqrt(mean(x.map((v) => (v - m) ** 2)));
    };
  function random(s) {
    return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
  }
  function shuffle(x, r) {
    x = x.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  }
  function parseCSV(s, min = 30, max = 4000) {
    const txt = s.trim().split(/\r?\n/).filter(Boolean),
      columns =
        txt
          .shift()
          ?.split(",")
          .map((x) => x.trim()) || [];
    if (
      columns.length < 1 ||
      columns.length > 20 ||
      new Set(columns).size !== columns.length ||
      !columns.every((k) => /^[A-Za-z][a-zA-Z0-9 _.%-]{0,39}$/.test(k))
    )
      throw Error(
        "Use 1–20 unique plain headers starting with a letter. No quoted fields.",
      );
    if (txt.length < min || txt.length > max)
      throw Error("Use " + min + " to " + max + " data rows.");
    const data = txt.map((line, i) => {
      const arr = line.split(",");
      if (
        arr.length !== columns.length ||
        !arr.every(
          (v) => v.trim() !== "" && Number.isFinite(+v) && Math.abs(+v) <= 1e10,
        )
      )
        throw Error(
          "Check row " +
            (i + 2) +
            ". All columns must contain finite numbers up to 10 billion, without gaps.",
        );
      return arr.map(Number);
    });
    return { columns, data };
  }
  function standardize(x) {
    const cols = x[0].map((_, i) => x.map((row) => row[i])),
      centers = cols.map(mean),
      scales = cols.map((c) => std(c) || 1);
    return {
      centers,
      scales,
      apply: (r) => r.map((v, i) => (v - centers[i]) / scales[i]),
    };
  }
  function logistic(x, y, steps = 130, decay = 0.008) {
    const w = Array(x[0].length + 1).fill(0);
    const predict = (row) =>
      1 / (1 + Math.exp(-row.reduce((s, v, i) => s + v * w[i + 1], w[0])));
    for (let t = 0; t < steps; t++) {
      const grad = w.map(() => 0);
      for (let i = 0; i < x.length; i++) {
        const e = predict(x[i]) - y[i];
        grad[0] += e;
        for (let j = 0; j < x[i].length; j++) grad[j + 1] += e * x[i][j];
      }
      for (let j = 0; j < w.length; j++)
        w[j] -= 0.32 * (grad[j] / x.length + (j ? decay * w[j] : 0));
    }
    return { w, predict };
  }
  function roc(pred, actual) {
    const pairs = pred
        .map((v, i) => [v, actual[i]])
        .sort((a, b) => b[0] - a[0]),
      pos = sum(actual),
      neg = actual.length - pos;
    if (!pos || !neg) throw Error("Both classes must be represented.");
    let tp = 0,
      fp = 0,
      auc = 0,
      last = [0, 0],
      points = [last];
    pairs.forEach(([v, y], i) => {
      if (y) tp++;
      else fp++;
      if (pairs[i + 1]?.[0] === v) return;
      const pt = [fp / neg, tp / pos];
      auc += ((pt[0] - last[0]) * (last[1] + pt[1])) / 2;
      points.push(pt);
      last = pt;
    });
    return { points, auc };
  }
  return {
    sum,
    mean,
    std,
    random,
    shuffle,
    parseCSV,
    standardize,
    logistic,
    roc,
  };
})();
if (typeof module !== "undefined") module.exports = Stats;
