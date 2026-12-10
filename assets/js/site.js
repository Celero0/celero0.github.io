// ============================================================
//  1. Barra en bloques de código: lenguaje + botón "Copiar".
//  2. Filtros de la lista de writeups (sistema y dificultad).
//  3. Índice de secciones: resalta la sección actual al hacer scroll.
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

  // ---------- 3. Índice: resaltar la sección actual al hacer scroll ----------
  (function () {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.toc-side a[href^="#"], .toc-inline a[href^="#"]'));
    if (!links.length) return;

    // Encabezados que aparecen en el índice, en orden del documento.
    var seen = {};
    var headings = [];
    links.forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      if (seen[id]) return;
      seen[id] = true;
      var h = document.getElementById(id);
      if (h) headings.push(h);
    });
    if (!headings.length) return;
    headings.sort(function (x, y) {
      return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    var side = document.querySelector(".toc-side");
    var current = null;
    var OFFSET = 120; // px desde el borde superior en que una sección pasa a ser la "actual"

    function setActive(id) {
      if (id === current) return;
      current = id;
      links.forEach(function (a) {
        var on = decodeURIComponent(a.getAttribute("href").slice(1)) === id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
      // Mantener visible el ítem activo dentro del índice lateral si es más alto que la pantalla.
      // Se ajusta scrollTop del aside (scrollIntoView movería también la página).
      if (side && side.scrollHeight > side.clientHeight) {
        var act = side.querySelector("a.is-active");
        if (act) {
          var top = act.offsetTop - side.offsetTop;
          if (top < side.scrollTop + 40 || top > side.scrollTop + side.clientHeight - 60) {
            side.scrollTop = top - side.clientHeight / 3;
          }
        }
      }
    }

    function update() {
      var active = headings[0];
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= OFFSET) active = headings[i];
        else break;
      }
      // Al llegar al final de la página, marcar la última sección aunque sea corta.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        active = headings[headings.length - 1];
      }
      setActive(active.id);
    }

    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        update();
        ticking = false;
      });
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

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
