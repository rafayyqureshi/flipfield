let dataset = Arena.sample(),
  result,
  idx = 2,
  mode = "surface",
  opts,
  row = 0,
  ranges;
const palette = ["#f4b875", "#bda2ff", "#79dfcb"],
  names = ["Logistic", "Tree", "KNN"],
  ctx = $("plot").getContext("2d");
const pct = (x) => (100 * x).toFixed(1) + "%",
  cut = () => +$("cut").value,
  met = (m) => Arena.metrics(m.scores, result.labels, cut());
function train(data) {
  const config = Object.fromEntries(
    ["ratio", "k", "depth", "seed"].map((id) => [id, +$(id).value]),
  );
  const run = Arena.run(data, config);
  dataset = data;
  result = run;
  opts = config;
  row = 0;
  const cols = dataset.columns.slice(0, -1);
  ranges = cols.slice(0, 2).map((_, j) => {
    const arr = dataset.data.map((r) => r[j]),
      a = Math.min(...arr),
      b = Math.max(...arr),
      extra = (b - a) * 0.04 || 1;
    return [a - extra, b + extra];
  });
  $("inputs").innerHTML = cols
    .map(
      (c, i) =>
        `<label class="label">${escapeHTML(c)}<input type="number" step="any" required id="v${i}" min="-10000000000" max="10000000000"></label>`,
    )
    .join("");
  $("split").textContent =
    "Train " +
    result.train.length +
    "  ·  Test " +
    result.test.length +
    "  ·  Seed " +
    opts.seed;
  loadRow();
  render();
}
function setValues(xs) {
  xs.forEach((x, i) => ($("v" + i).value = x));
  score();
}
function loadRow() {
  setValues(result.test[row].slice(0, -1));
}
function score() {
  const r = dataset.columns.slice(0, -1).map((_, i) => +$("v" + i).value);
  $("out").innerHTML =
    result.models
      .map(
        (m, i) =>
          `<div class="row"><span style="color:${palette[i]}">${m.name}</span><b>${pct(m.predict(r))} · Class ${+(m.predict(r) >= cut())}</b></div>`,
      )
      .join("") +
    "<small>Scores correspond to class 1. They are uncalibrated.</small>";
}
function render() {
  $("models").innerHTML = result.models
    .map(
      (m, i) =>
        `<button data-i="${i}" class="${idx === i ? "on" : ""}" style="--c:${palette[i]}"><span><i></i>${m.name}</span><b>${pct(met(m).accuracy)}</b><small>Accuracy · AUC ${m.auc.toFixed(3)} · Brier ${m.brier.toFixed(3)}</small></button>`,
    )
    .join("");
  const m = met(result.models[idx]);
  $("cutText").textContent = cut().toFixed(2);
  $("type").textContent = names[idx];
  $("conf").innerHTML = [
    ["True negative", m.tn],
    ["False positive", m.fp],
    ["False negative", m.fn],
    ["True positive", m.tp],
  ]
    .map(
      ([s, n], i) =>
        `<div class="${i % 3 ? "" : "hit"}"><span>${s}</span><b>${n}</b></div>`,
    )
    .join("");
  $("metrics").innerHTML = ["Precision", "Recall", "F1"]
    .map(
      (t) =>
        `<div class="row"><span>${t}</span><b>${pct(m[t.toLowerCase()])}</b></div>`,
    )
    .join("");
  $("surface").className = mode === "surface" ? "active" : "";
  $("roc").className = mode === "roc" ? "active" : "";
  plot();
  score();
}
function surface(x, y) {
  const r = result.scaler.centers.slice();
  r[0] = ranges[0][0] + x * (ranges[0][1] - ranges[0][0]);
  r[1] = ranges[1][0] + y * (ranges[1][1] - ranges[1][0]);
  return r;
}
function plot() {
  const w = 1300,
    h = 680,
    model = result.models[idx];
  ctx.fillStyle = "#10151e";
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#202938";
  for (let i = 1; i <= 9; i++) {
    ctx.beginPath();
    ctx.moveTo((w * i) / 10, 0);
    ctx.lineTo((w * i) / 10, h);
    ctx.moveTo(0, (h * i) / 10);
    ctx.lineTo(w, (h * i) / 10);
    ctx.stroke();
  }
  if (mode === "surface") {
    $("chartName").textContent = "Decision surface";
    const nx = 78,
      ny = 44;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const p = model.predict(surface((i + 0.5) / nx, 1 - (j + 0.5) / ny));
        ctx.fillStyle = p >= cut() ? "#42dbbb" : "#a57bee";
        ctx.globalAlpha = 0.12 + 0.34 * Math.abs(p - cut());
        ctx.fillRect((w * i) / nx, (h * j) / ny, w / nx + 1, h / ny + 1);
      }
    ctx.globalAlpha = 1;
    const coord = (r, j) =>
      (r[j] - ranges[j][0]) / (ranges[j][1] - ranges[j][0]);
    result.test.forEach((r, i) => {
      const x = w * coord(r, 0),
        y = h * (1 - coord(r, 1));
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, 2 * Math.PI);
      ctx.fillStyle = r.at(-1) ? "#75efd0" : "#c598ff";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle =
        +(model.scores[i] >= cut()) === r.at(-1) ? "#11151b" : "#ffb26c";
      ctx.stroke();
    });
    $("plotinfo").textContent =
      "X = " +
      dataset.columns[0] +
      ", Y = " +
      dataset.columns[1] +
      ". Other features held at training means for the background. Test points use their full inputs. Violet is 0, mint is 1. Orange outlines indicate mistakes. Click to score a location.";
  } else {
    $("chartName").textContent = "ROC curves";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w, 0);
    ctx.strokeStyle = "#5f6c84";
    ctx.stroke();
    ctx.setLineDash([]);
    result.models.forEach((m, j) => {
      ctx.lineWidth = idx === j ? 8 : 4;
      ctx.beginPath();
      m.points.forEach(([fp, tp], i) =>
        ctx[i ? "lineTo" : "moveTo"](6 + fp * (w - 12), h - 6 - tp * (h - 12)),
      );
      ctx.strokeStyle = palette[j];
      ctx.stroke();
    });
    const s = met(model);
    ctx.beginPath();
    ctx.arc(
      6 + ((w - 12) * s.fp) / (s.fp + s.tn),
      h - 6 - (h - 12) * s.recall,
      13,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = "#fff";
    ctx.fill();
    $("plotinfo").textContent =
      "False positive rate on X and true positive rate on Y, both from 0 to 1. The white dot is the selected operating point. Card colors identify each curve.";
  }
}
$("plot").onclick = (e) => {
  if (mode !== "surface") return;
  const r = e.target.getBoundingClientRect();
  setValues(
    surface(
      (e.clientX - r.left) / r.width,
      1 - (e.clientY - r.top) / r.height,
    ).map((x) => +x.toPrecision(5)),
  );
  $("out").scrollIntoView({ block: "nearest" });
};
$("models").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) {
    idx = +b.dataset.i;
    render();
  }
};
$("cut").oninput = render;
$("roc").onclick = () => {
  mode = "roc";
  render();
};
$("surface").onclick = () => {
  mode = "surface";
  render();
};
$("predict").onsubmit = (e) => {
  e.preventDefault();
  score();
};
$("example").onclick = () => {
  row = (row + 1) % result.test.length;
  loadRow();
};
$("train").onsubmit = (e) => {
  e.preventDefault();
  train(dataset);
  notice("Evaluation updated.");
};
$("data").onchange = (e) => {
  if (e.target.value !== "custom") train(Arena.sample(e.target.value));
};
$("help").onclick = () =>
  dialog(
    "A fair model comparison",
    "<p>All models share a stratified test split. The training split supplies feature averages and scales. Try Rings, then the Linear sample. Compare a fitted linear boundary to tree splits and neighbor votes.</p><p>The decision threshold changes the positive prediction rule. AUC measures ranking over thresholds. Brier score averages squared probability errors and lower is better. Undefined precision or recall displays as zero.</p><p>If you use this holdout to choose a model, reserve a separate untouched set for final validation.</p>",
  );
$("import").onclick = () =>
  dialog(
    "Numeric training data",
    '<p>Choose an unquoted CSV with plain headers. Use 40–2,000 complete rows, 2–12 numeric features and a final column of 0 or 1 with at least ten examples of each class. Your data stays in this browser.</p><div class="tools"><button onclick="exampleCsv()">Sample CSV</button><button class="primary" onclick="$(\'file\').click()">Choose file</button></div>',
  );
function exampleCsv() {
  const d = Arena.sample();
  saveFile(
    "rings.csv",
    [d.columns, ...d.data].map((r) => r.join(",")).join("\n"),
    "text/csv",
  );
}
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  $("modal").close();
  try {
    if (f.size > 1500000) throw Error("Maximum file size is 1.5 MB.");
    train(Stats.parseCSV(await f.text(), 40, 2000));
    $("data").querySelector('[value="custom"]')?.remove();
    $("data").add(new Option(f.name, "custom", false, true));
  } catch (err) {
    notice(err.message);
  }
  e.target.value = "";
};
$("export").onclick = () =>
  saveFile(
    "arena-metrics.json",
    JSON.stringify(
      {
        dataset: $("data").selectedOptions[0].textContent,
        columns: dataset.columns,
        train: result.train.length,
        test: result.test.length,
        threshold: cut(),
        opts,
        models: result.models.map((m) => ({
          name: m.name,
          auc: m.auc,
          brier: m.brier,
          ...met(m),
        })),
      },
      null,
      2,
    ),
  );
train(dataset);
