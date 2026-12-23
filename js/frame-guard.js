// Anti-clickjacking portátil: impede que a loja seja mostrada dentro de um iframe de outro site.
// Funciona em qualquer alojamento (o Cloudflare também envia X-Frame-Options: DENY).
(function () {
  if (window.top === window.self) return;
  document.documentElement.style.display = "none";
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* iframe com sandbox: fica escondida */ }
})();
// Cópia técnica no GitHub → o endereço oficial (um só site, com os mesmos dados legais)
if (/\.github\.io$/.test(location.hostname)) location.replace("https://shishastoreamadora.pt/" + (/admin/.test(location.pathname) ? "admin" : "") + location.hash);
// Link de recuperação da palavra-passe do dono que caia na loja → painel
else if (/type=recovery/.test(location.hash) && !/admin/.test(location.pathname)) location.replace("/admin" + location.hash);
