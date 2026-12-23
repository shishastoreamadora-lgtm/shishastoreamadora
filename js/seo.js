/* =========================================================
   Endereços, títulos e descrições de cada página (para o Google).
   Usado em dois sítios, para dizerem sempre o mesmo:
   - no navegador (js/app.js)
   - no Cloudflare (functions/[[path]].js), que entrega cada página já escrita
   Só factos do catálogo: nada de "melhor preço" nem promoções.
   ========================================================= */
const SEO = (() => {
  const SITE = "https://shishastoreamadora.pt";
  const NOME = "Shisha Store Amadora";
  const LEVANTA = "Reserva online e levanta na loja, na Venda Nova, Amadora.";
  const PAGINAS = {
    home: { titulo: `${NOME} — Shishas, Carvão e Acessórios`, desc: "Loja de shishas, carvão e acessórios na Venda Nova, Amadora. Reserva online e levanta na loja. Só para maiores de 18 anos." },
    shishas: { h1: "Shishas", titulo: `Shishas na Amadora — Amy Deluxe, Adalya, Wookah | ${NOME}`, desc: `Shishas Amy Deluxe, Adalya, Wookah, Crystalia, Toro e outras marcas, de viagem até às grandes. ${LEVANTA} +18.` },
    carvao: { h1: "Carvão", titulo: `Carvão para shisha na Amadora | ${NOME}`, desc: `Carvão de coco Coco Dalya e forno elétrico para carvão de shisha. ${LEVANTA} +18.` },
    acessorios: { h1: "Acessórios", titulo: `Acessórios para shisha na Amadora — Kaloud, cabeçotes, mangueiras | ${NOME}`, desc: `Kaloud, cabeçotes, mangueiras, boquilhas 3D, pinças, bases e LED para shisha. ${LEVANTA} +18.` },
    packs: { h1: "Packs", titulo: `Packs de shisha | ${NOME}`, desc: `Packs de shisha com acessórios. ${LEVANTA} +18.` },
    loja: { h1: "Loja física", titulo: `Loja de shishas na Venda Nova, Amadora — morada e horário | ${NOME}`, desc: "Morada, horário e contactos da Shisha Store: Rua João Hogan, nº 6A, Venda Nova, Amadora. WhatsApp 910 614 646." },
    opinioes: { h1: "Opiniões", titulo: `Opiniões de clientes | ${NOME}`, desc: "Opiniões de clientes da Shisha Store, na Venda Nova, Amadora." },
    privacidade: { h1: "Política de privacidade", titulo: `Política de privacidade | ${NOME}`, desc: "Política de privacidade da Shisha Store Amadora." },
    termos: { h1: "Termos e condições", titulo: `Termos e condições | ${NOME}`, desc: "Termos e condições da Shisha Store Amadora." },
    essencias: { h1: "Essências", titulo: `Essências | ${NOME}`, desc: "Secção reservada a maiores de 18 anos.", noindex: true },
  };
  const ESTILO = { moderno: "moderno", tradicional: "tradicional", led: "com LED", portatil: "portátil" };
  const cat = { shisha: "shishas", carvao: "carvao", acessorio: "acessorios", pack: "packs", essencia: "essencias" };
  const eur = (v) => v.toLocaleString("pt-PT", { style: "currency", currency: "EUR", minimumFractionDigits: v % 1 ? 2 : 0 });
  const semEspacos = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const url = (p) => `/produto/${p.id}`;

  // nome completo: marca (se ainda não estiver no nome) + altura
  function nome(p) {
    const n = semEspacos(p.nome), m = semEspacos(p.marca);
    const marca = m && m !== "Shisha Store" && !n.toLowerCase().includes(m.toLowerCase()) ? `${m} ` : "";
    return `${marca}${n}${p.tipo === "shisha" && p.altura ? ` ${p.altura} cm` : ""}`;
  }
  // frase que aparece na página do produto (visitante e Google leem a mesma)
  function texto(p) {
    const n = nome(p), inclui = semEspacos([].concat(p.inclui || []).join(", ")).toLowerCase();
    if (p.tipo === "shisha") return `Shisha ${n.replace(/^shisha /i, "")}${ESTILO[p.estilo] ? `, estilo ${ESTILO[p.estilo]}`.replace("estilo com LED", "com LED") : ""}.${inclui ? ` Inclui ${inclui}.` : ""} ${LEVANTA}`;
    if (p.tipo === "pack") return `${n}.${inclui ? ` Inclui ${inclui}.` : ""} ${LEVANTA}`;
    return `${n}${p.tipo === "acessorio" && !/shisha/i.test(n) ? ", acessório para shisha" : ""}. ${LEVANTA}`;
  }
  function produto(p) {
    const n = nome(p), tipo = p.tipo === "shisha" && !/shisha/i.test(n) ? "Shisha " : "";
    return { titulo: `${tipo}${n} | ${NOME}`, desc: `${texto(p)}${p.preco != null && !p.esgotado ? ` ${eur(p.preco)}.` : ""} +18.`, caminho: url(p) };
  }
  return { SITE, NOME, PAGINAS, cat, eur, url, nome, texto, produto };
})();
if (typeof module !== "undefined") module.exports = SEO;
