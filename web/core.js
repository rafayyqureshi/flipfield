const Core = (() => {
  function search(scores, predict, point, lock) {
    const [x, y] = point,
      positive = predict(point) >= 0.5;
    let dist = Infinity,
      found = null;
    function visit(a, b, s) {
      let d = Math.hypot(x - a, y - b);
      if (d >= dist || a < -1 || b < -1 || a > 1 || b > 1) return;
      if ((s ?? predict([a, b])) >= 0.5 !== positive) {
        dist = d;
        found = [a, b];
      }
    }
    for (let i = 0; i <= 70; i++) {
      let v = i / 35 - 1;
      if (lock === 1) visit(x, v);
      else if (lock === 2) visit(v, y);
      else
        for (let j = 0; j <= 70; j++) visit(j / 35 - 1, v, scores[i * 71 + j]);
    }
    if (!found) return null;
    let [a, b] = found;
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++)
        visit(lock === 1 ? x : a + i / 210, lock === 2 ? y : b + j / 210);
    return { found, dist, score: predict(found) };
  }
  return { search };
})();
if (typeof module !== "undefined") module.exports = Core;
