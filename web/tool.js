panel(
  "Decision surface",
  "",
  btn("take", "Move to flip", true) +
    btn("reset", "Center probe") +
    btn("save", "↓  Probe data"),
  '<h2>Search constraints</h2><label>Training data<select id="dataset"><option value="rings">Rings</option><option value="xor">Crossed quadrants</option><option value="linear">Linear</option></select></label><label>Model<select id="model"><option>Logistic regression</option><option selected>Decision tree</option><option>Nearest neighbors</option></select></label><label>Allowed moves<select id="lock"><option>Both axes</option><option>Keep X fixed</option><option>Keep Y fixed</option></select></label>' +
    stat("Nearest tested flip") +
    '<p class="note">Tap the surface to place a probe. The line points to a sample on the other side of the model’s decision threshold.</p>',
);
let pointNow = [0.08, 0.16],
  data,
  models,
  scores,
  answer;
function train() {
  data = Arena.sample(el("dataset").value);
  models = Arena.run(data).models;
  paint();
}
function paint() {
  let model = models[el("model").selectedIndex];
  scores = seq(5041, (i) =>
    model.predict([(i % 71) / 35 - 1, Math.floor(i / 71) / 35 - 1]),
  );
  draw();
}
function draw() {
  clear();
  let model = models[el("model").selectedIndex],
    xy = ([x, y]) => [270 + x * 219, 250 - y * 219];
  scores.forEach((s, i) => {
    let [x, y] = xy([(i % 71) / 35 - 1, Math.floor(i / 71) / 35 - 1]);
    rect(x - 3.2, y - 3.2, 6.7, 6.7, s >= 0.5 ? "#443566" : "#134c48");
  });
  for (let [x, y, l] of data.data)
    dot(...xy([x, y]), 2.3, l ? accent : "#72e6c3");
  answer = Core.search(
    scores,
    model.predict,
    pointNow,
    el("lock").selectedIndex,
  );
  let p = xy(pointNow);
  if (answer) {
    let q = xy(answer.found);
    line([p, q], "white", 3);
    dot(...q, 12, "white");
    dot(...q, 8, "#17191b");
  }
  dot(...p, 11, "white");
  label(
    "PROBE   /   " + pointNow.map((v) => v.toFixed(2)).join(", "),
    550,
    76,
    accent,
    23,
  );
  models.forEach((m, i) => {
    let score = m.predict(pointNow),
      y = 150 + i * 96;
    label(m.name, 550, y, "white", 21);
    rect(550, y + 18, 345, 12, "#293036");
    rect(550, y + 18, 345 * score, 12, score >= 0.5 ? accent : "#72e6c3");
    rect(721, y + 14, 2, 20, "white");
    label(fmt(score * 100) + "%", 903, y, accent, 19, "right");
  });
  label("Class 1 score   /   threshold 50%", 550, 443, "#b1b5bf", 18);
  text("status", "Class " + Number(model.predict(pointNow) >= 0.5));
  text("result", answer ? answer.dist.toFixed(3) + " units" : "No flip found");
  text(
    "detail",
    answer
      ? "Proposal (" + answer.found.map((v) => v.toFixed(3)).join(", ") + ")"
      : "Try allowing both axes.",
  );
  el("take").disabled = !answer;
}
pointer((x, y) => {
  if (x < 500) {
    pointNow = [clip((x - 270) / 219, -1, 1), clip((250 - y) / 219, -1, 1)];
    draw();
  }
});
el("take").onclick = () => {
  pointNow = answer.found;
  draw();
};
el("reset").onclick = () => {
  pointNow = [0, 0];
  draw();
};
el("dataset").onchange = train;
el("model").onchange = paint;
el("lock").onchange = draw;
el("save").onclick = () =>
  save(
    "flip.json",
    JSON.stringify(
      {
        model: el("model").value,
        data: el("dataset").value,
        probe: pointNow,
        answer,
      },
      null,
      2,
    ),
  );
train();
