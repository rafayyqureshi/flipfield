const $ = (id) => document.getElementById(id);
function svg(name, size = 18) {
  return `<svg class="icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] || ""}</svg>`;
}
function escapeHTML(v) {
  return String(v).replace(
    /[&<>"']/g,
    (k) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[
        k
      ],
  );
}
let timeout;
function notice(m) {
  clearTimeout(timeout);
  $("msg").textContent = m;
  $("msg").className = "show";
  timeout = setTimeout(() => ($("msg").className = ""), 4500);
}
function dialog(title, content) {
  $("modal").innerHTML =
    `<div class="row"><h2>${escapeHTML(title)}</h2><button class="mini" aria-label="Close" onclick="$('modal').close()">${svg("x")}</button></div>${content}`;
  $("modal").showModal();
}
function saveFile(name, content, type = "application/json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function kpis(items) {
  $("kpis").innerHTML = items
    .map(([k, v]) => `<div class="card kpi"><span>${k}</span><b>${v}</b></div>`)
    .join("");
}
document
  .querySelectorAll("[data-ico]")
  .forEach((el) =>
    el.insertAdjacentHTML(
      "afterbegin",
      svg(el.dataset.ico, el.tagName === "I" ? 23 : 17),
    ),
  );
