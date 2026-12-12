const t = require("node:test"),
  a = require("node:assert/strict"),
  M = require("../web/engine"),
  S = require("../web/stats");
t("same split and holdout membership", () => {
  let x = M.sample(),
    r = M.run(x),
    q = M.run(x);
  a.deepEqual(r.test, q.test);
  a.equal(r.train.length + r.test.length, 600);
  a.ok(r.test.every((p) => !r.train.includes(p)));
});
t("perfect and opposite rankings", () => {
  a.equal(S.roc([0.1, 0.7], [0, 1]).auc, 1);
  a.equal(S.roc([1, 0], [0, 1]).auc, 0);
});
t("rings favor neighbors", () => {
  let r = M.run(M.sample());
  a.ok(r.models[2].auc > 0.94);
  a.ok(r.models[2].auc > r.models[0].auc);
});
t("standardization handles constant columns", () =>
  a.deepEqual(
    S.standardize([
      [4, 2],
      [4, 3],
    ]).apply([4, 2]),
    [0, -1],
  ),
);
t("true positive boundary and counts", () =>
  a.deepEqual(M.metrics([0.5, 0.4, 0.2, 0.6], [1, 0, 1, 0], 0.5), {
    tp: 1,
    tn: 1,
    fn: 1,
    fp: 1,
    precision: 0.5,
    recall: 0.5,
    f1: 0.5,
    accuracy: 0.5,
  }),
);
t("input validation rejects invalid labels", () =>
  a.throws(() => M.run({ data: [[1, 2, 3]], columns: ["a", "b", "y"] })),
);
