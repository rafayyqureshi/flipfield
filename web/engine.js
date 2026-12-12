const Arena = (() => {
  const S = typeof module !== "undefined" ? require("./stats") : Stats;
  function sample(mode = "rings") {
    const rand = S.random(437),
      data = Array.from({ length: 600 }, () => {
        const x = rand() * 2 - 1,
          y = rand() * 2 - 1,
          noise = (rand() - 0.5) * 0.25;
        const b =
          mode === "rings"
            ? Math.hypot(x, y) - 0.66
            : mode === "xor"
              ? x * y
              : x + 0.65 * y;
        return [+x.toFixed(4), +y.toFixed(4), +(b + noise > 0)];
      });
    return { data, columns: ["x", "y", "label"] };
  }
  function tree(x, y, depth) {
    function train(ids, d) {
      const ones = ids.reduce((n, i) => n + y[i], 0),
        n = ids.length;
      const leaf = { value: (ones + 1) / (n + 2), n };
      if (!d || n < 10 || ones === 0 || ones === n) return leaf;
      let best = null,
        loss = (ones * (n - ones)) / n;
      for (let k = 0; k < x[0].length; k++) {
        const idx = [...ids].sort((a, b) => x[a][k] - x[b][k]);
        let a = 0;
        for (let m = 1; m < n; m++) {
          a += y[idx[m - 1]];
          const b = ones - a;
          if (m < 4 || n - m < 4 || x[idx[m - 1]][k] === x[idx[m]][k]) continue;
          const v = (a * (m - a)) / m + (b * (n - m - b)) / (n - m);
          if (v < loss) {
            loss = v;
            best = { k, t: (x[idx[m - 1]][k] + x[idx[m]][k]) / 2 };
          }
        }
      }
      if (!best) return leaf;
      const { k, t } = best,
        L = [],
        R = [];
      for (const i of ids) (x[i][k] <= t ? L : R).push(i);
      if (!L.length || !R.length) return leaf;
      return { k, t, n, left: train(L, d - 1), right: train(R, d - 1) };
    }
    const root = train(
      x.map((_, i) => i),
      depth,
    );
    function predict(row) {
      let node = root;
      while (node.left) node = row[node.k] <= node.t ? node.left : node.right;
      return node.value;
    }
    return { predict, root };
  }
  function knn(x, y, k) {
    function predict(row) {
      const neighbors = [];
      for (let i = 0; i < x.length; i++) {
        let dist = 0;
        for (let j = 0; j < row.length; j++) dist += (x[i][j] - row[j]) ** 2;
        if (neighbors.length === k && dist >= neighbors[k - 1].d) continue;
        let pos = neighbors.length;
        while (pos && neighbors[pos - 1].d > dist) pos--;
        neighbors.splice(pos, 0, { d: dist, v: y[i] });
        if (neighbors.length > k) neighbors.pop();
      }
      return S.mean(neighbors.map((n) => n.v));
    }
    return { predict, k };
  }
  function run(dataset, opts = {}) {
    const { data, columns } = dataset,
      { seed = 23, k = 9, depth = 5, ratio = 0.25 } = opts;
    if (
      columns.length < 3 ||
      columns.length > 13 ||
      data.some((r) => ![0, 1].includes(r.at(-1)))
    )
      throw Error("Supply 2–12 features followed by a binary 0/1 label.");
    const rng = S.random(seed),
      train = [],
      test = [];
    for (let c of [0, 1]) {
      let rows = S.shuffle(
        data.filter((r) => r.at(-1) === c),
        rng,
      );
      if (rows.length < 10) throw Error("Each class needs at least 10 rows.");
      test.push(...rows.splice(0, Math.round(rows.length * ratio)));
      train.push(...rows);
    }
    const tr = S.shuffle(train, rng),
      tx = tr.map((r) => r.slice(0, -1)),
      y = tr.map((r) => r.at(-1)),
      labels = test.map((r) => r.at(-1));
    const scaler = S.standardize(tx),
      x = tx.map(scaler.apply);
    const models = [S.logistic(x, y, 180), tree(x, y, depth), knn(x, y, k)].map(
      (m, i) => {
        const predict = (r) => m.predict(scaler.apply(r));
        const scores = test.map((r) => predict(r.slice(0, -1)));
        const brier = S.mean(scores.map((v, j) => (v - labels[j]) ** 2));
        return {
          name: ["Logistic regression", "Decision tree", "k-nearest neighbors"][
            i
          ],
          ...m,
          predict,
          scores,
          brier,
          ...S.roc(scores, labels),
        };
      },
    );
    return { models, labels, train: tr, test, scaler };
  }
  function metrics(p, y, t) {
    let fp = 0,
      tn = 0,
      fn = 0,
      tp = 0;
    p.forEach((q, i) => {
      if (q >= t) {
        if (y[i]) tp++;
        else fp++;
      } else if (y[i]) fn++;
      else tn++;
    });
    return {
      tp,
      tn,
      fp,
      fn,
      accuracy: (tp + tn) / y.length,
      precision: tp / (tp + fp || 1),
      recall: tp / (tp + fn || 1),
      f1: (2 * tp) / (2 * tp + fp + fn || 1),
    };
  }
  return { sample, tree, knn, run, metrics };
})();
if (typeof module !== "undefined") module.exports = Arena;
