// ============================================================
//  1. Barra en bloques de código: lenguaje + botón "Copiar".
//  2. Filtros de la lista de writeups (sistema y dificultad).
//  Sin dependencias. Si JS está desactivado, el sitio funciona igual.
// ============================================================
(function () {
  "use strict";

  // ---------- 1. Bloques de código ----------
  document.querySelectorAll(".post-content .highlight").forEach(function (block) {
    var code = block.querySelector("code");
    if (!code) return;
    var lang = code.getAttribute("data-lang") || "";

    var bar = document.createElement("div");
    bar.className = "code-bar";
    var label = document.createElement("span");
    label.className = "code-lang";
    label.textContent = lang;
    bar.appendChild(label);

    if (navigator.clipboard) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy";
      btn.textContent = "Copiar";
      btn.addEventListener("click", function () {
        // Con numeración de líneas, Hugo mete los números en otra celda: copiamos solo el código.
        var src = block.querySelector("td:last-child code") || code;
        navigator.clipboard.writeText(src.innerText.replace(/\n$/, "")).then(function () {
          btn.textContent = "Copiado";
          btn.classList.add("is-done");
          setTimeout(function () {
            btn.textContent = "Copiar";
            btn.classList.remove("is-done");
          }, 1600);
        });
      });
      bar.appendChild(btn);
    }
    block.insertBefore(bar, block.firstChild);
  });

  // ---------- 2. Filtros de writeups ----------
  var filters = document.querySelector(".writeups .filters");
  if (!filters) return;
  var rows = Array.prototype.slice.call(document.querySelectorAll(".writeups .wu"));
  var status = filters.querySelector(".filter-status");
  var empty = document.querySelector(".writeups .filter-empty");
  var state = { os: "", diff: "" };

  function apply() {
    var shown = 0;
    rows.forEach(function (row) {
      var ok = (!state.os || row.dataset.os === state.os) &&
               (!state.diff || row.dataset.diff === state.diff);
      row.hidden = !ok;
      if (ok) shown++;
    });
    status.textContent = shown === rows.length
      ? rows.length + " writeups"
      : shown + " de " + rows.length + " writeups";
    empty.hidden = shown !== 0;
  }

  filters.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    var key = btn.dataset.filter;
    state[key] = btn.dataset.value;
    filters.querySelectorAll('button[data-filter="' + key + '"]').forEach(function (b) {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    apply();
  });

  filters.hidden = false;
})();
