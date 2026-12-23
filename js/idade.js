/* Aviso +18 logo ao abrir: as páginas já trazem o produto escrito, por isso
   o aviso não pode esperar pelo catálogo. Depois o js/app.js trata do resto. */
(() => {
  let ok = false;
  try { ok = localStorage.getItem("ss_age") === "true"; } catch (e) {}
  if (ok) return;
  const g = document.getElementById("ageGate");
  g.hidden = false; document.body.style.overflow = "hidden";
  document.getElementById("ageYes").onclick = () => {
    try { localStorage.setItem("ss_age", "true"); } catch (e) { return; }
    g.hidden = true; document.body.style.overflow = "";
  };
})();
