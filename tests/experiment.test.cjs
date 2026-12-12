const test = require("node:test"),
  assert = require("node:assert/strict"),
  C = require("../web/core.js");
test("search crosses threshold", () => {
  let f = (p) => p[0] * 0.5 + 0.5;
  assert.ok(C.search([], f, [-0.3, 0.2], 2).dist <= 0.301);
});
test("locked axis prevents a crossing", () => {
  assert.equal(
    C.search([], (p) => p[0] * 0.5 + 0.5, [-0.3, 0.2], 1),
    null,
  );
});
