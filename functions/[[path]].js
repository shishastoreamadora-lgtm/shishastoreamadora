/* =========================================================
   Páginas reais para o Google (Cloudflare Pages Functions)
   Pega no index.html e entrega cada produto/categoria já com título,
   descrição, texto e dados do produto. Depois o js/app.js toma conta da página.
   - Lê o catálogo do Supabase: preços e produtos mudados no painel aparecem sozinhos (até 1 min).
   - Artigos com tabaco e essências NUNCA são escritos aqui nem entram no sitemap.
   - Só corre nos endereços de _routes.json.
   ========================================================= */
import D from "../js/data.js";
import SEO from "../js/seo.js";

const SB = "https://vvphwodoemybalvvloim.supabase.co";
const KEY = "sb_publishable_rp2pxHK_FU9EytBLWeDjvg_lvz2L1oo"; // a mesma chave pública de js/config.js
const TIPO = { shishas: "shisha", carvao: "carvao", acessorios: "acessorio", packs: "pack" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

async function catalogo() {
  let linhas, vivo = true;
  try {
    const r = await fetch(`${SB}/rest/v1/catalog?select=id,cat,pos,data&cat=neq.essencias&order=pos.asc`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, cf: { cacheTtl: 60, cacheEverything: true }, signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) throw new Error(r.status);
    linhas = (await r.json()).map((x) => ({ ...x.data, id: String(x.id).replace(/[^a-z0-9-]/gi, ""), tipo: TIPO[x.cat] }));
    if (!linhas.length) throw new Error("vazio");
  } catch (e) {
    vivo = false; // sem base de dados: usa o catálogo guardado no site, como faz a loja
    linhas = [[D.SHISHAS, "shisha"], [D.CARVAO, "carvao"], [D.ACESSORIOS, "acessorio"], [D.PACKS, "pack"]].flatMap(([l, tipo]) => l.map((p) => ({ ...p, tipo })));
  }
  const itens = linhas.filter((p) => p.tipo && p.nome && !p.oculto && !D.temTabaco(p));
  itens.forEach((p) => { p.foto = foto(p); });
  return { itens, vivo };
}

// mesma regra de fotos de js/app.js
function foto(p) {
  let f = D.fotoLocal(p.img);
  if (!f && !p.semFoto) {
    if (D.FOTOS.includes(p.id)) f = `img/${p.id}.jpg`;
    else if (D.FOTOS_LIVRES[p.id]) f = `img/stock/${D.FOTOS_LIVRES[p.id]}.webp`;
    else if (p.id === "carv-cocodalya-1kg") f = D.stock("brasas");
    else if (p.id === "carv-cocodalya-4kg") f = D.stock("carvaoFumo");
    else if (p.id === "acc-kaloud") f = D.stock("cabecote");
  }
  if (/^https:\/\/[a-z0-9]+\.supabase\.co\//i.test(f || "")) return f;
  return /^img\//.test(f || "") ? `${SEO.SITE}/${f}` : "";
}

const semStock = (p) => !!p.esgotado || (Array.isArray(p.cores) && p.cores.length > 0 && p.cores.every((c) => c.esgotada));
const lista = (itens) => `<ul>${itens.map((p) => `<li><a href="${SEO.url(p)}">${esc(SEO.nome(p))}</a>${p.preco != null ? ` — ${esc(SEO.eur(p.preco))}` : ""}</li>`).join("")}</ul>`;
const migalhas = (partes) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: partes.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SEO.SITE + path })),
});

function paginaProduto(p, itens) {
  const s = SEO.produto(p), cat = SEO.cat[p.tipo], c = SEO.PAGINAS[cat];
  const outros = itens.filter((x) => x.tipo === p.tipo && x.id !== p.id).slice(0, 8);
  const html = `<section class="container product"><nav class="crumbs"><a href="/">Início</a> / <a href="/${cat}">${esc(c.h1)}</a> / <span>${esc(p.nome)}</span></nav>
    ${p.foto ? `<img src="${esc(p.foto.replace(SEO.SITE, ""))}" alt="${esc(SEO.nome(p))}" width="480">` : ""}
    <h1>${esc(p.nome)}</h1><p>${esc(SEO.texto(p))}</p><p>${p.preco != null ? esc(SEO.eur(p.preco)) : "Sob consulta"}${semStock(p) ? " · Esgotado de momento" : ""}</p>
    ${outros.length ? `<h2>Também podes gostar</h2>${lista(outros)}` : ""}</section>`;
  const dados = [migalhas([["Início", "/"], [c.h1, `/${cat}`], [p.nome, s.caminho]])];
  if (p.preco != null) dados.push({
    "@context": "https://schema.org", "@type": "Product", name: SEO.nome(p), description: SEO.texto(p), sku: p.id, ...(p.foto ? { image: p.foto } : {}),
    ...(p.marca && p.marca !== "Shisha Store" ? { brand: { "@type": "Brand", name: p.marca } } : {}),
    offers: { "@type": "Offer", url: SEO.SITE + s.caminho, price: p.preco, priceCurrency: "EUR", itemCondition: "https://schema.org/NewCondition",
      availability: `https://schema.org/${semStock(p) ? "OutOfStock" : "InStock"}`, seller: { "@type": "Store", name: SEO.NOME } },
  });
  return { ...s, html, dados, imagem: p.foto };
}

function paginaFixa(rota, itens) {
  const s = SEO.PAGINAS[rota], tipo = TIPO[rota], meus = tipo ? itens.filter((p) => p.tipo === tipo) : [];
  return {
    ...s, caminho: `/${rota}`, noindex: s.noindex || (tipo && !meus.length),
    html: `<section class="container section"><nav class="crumbs"><a href="/">Início</a> / <span>${esc(s.h1)}</span></nav><h1>${esc(s.h1)}</h1><p>${esc(s.desc)}</p>${meus.length ? lista(meus) : ""}</section>`,
    dados: [migalhas([["Início", "/"], [s.h1, `/${rota}`]])],
  };
}

function sitemap(itens) {
  const cats = Object.keys(TIPO).filter((r) => itens.some((p) => p.tipo === TIPO[r]));
  const urls = ["/", ...cats.map((r) => `/${r}`), "/loja", "/opinioes"].map((u) => `<url><loc>${SEO.SITE}${u}</loc></url>`);
  itens.forEach((p) => urls.push(`<url><loc>${SEO.SITE}${SEO.url(p)}</loc></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

export async function onRequest({ request, env, next }) {
  const partes = new URL(request.url).pathname.split("/").filter(Boolean);
  const rota = partes[0] || "";
  if (rota === "sitemap.xml") return new Response(sitemap((await catalogo()).itens), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
  const eProduto = rota === "produto";
  if (!eProduto && !(Object.hasOwn(SEO.PAGINAS, rota) && partes.length === 1)) return next();

  const base = await env.ASSETS.fetch(new URL("/", request.url));
  const { itens, vivo } = await catalogo();
  let pag, status = 200;
  if (eProduto) {
    const p = partes.length === 2 && itens.find((x) => x.id === partes[1]);
    if (p) pag = paginaProduto(p, itens);
    else {
      // não existe, está escondido ou tem tabaco: a loja decide o que mostrar, o Google não indexa
      const essencia = /^(ad|ess)-/.test(partes[1] || "");
      status = !vivo ? 503 : essencia ? 200 : 404;
      pag = { titulo: SEO.NOME, desc: SEO.PAGINAS.home.desc, caminho: "/", html: "", dados: [], noindex: true };
    }
  } else pag = paginaFixa(rota, itens);

  const url = SEO.SITE + pag.caminho;
  const meta = (html, attr, nome, valor) => html.replace(new RegExp(`(<meta ${attr}="${nome}" content=")[^"]*`), (_, a) => a + esc(valor));
  let h = await base.text();
  h = h.replace(/<title>[^<]*/, () => `<title>${esc(pag.titulo)}`);
  h = meta(h, "name", "description", pag.desc);
  h = meta(h, "property", "og:title", pag.titulo);
  h = meta(h, "property", "og:description", pag.desc);
  if (pag.imagem) h = meta(h, "property", "og:image", pag.imagem);
  if (pag.noindex) h = meta(h, "name", "robots", "noindex, follow");
  h = h.replace(/<link rel="canonical"[^>]*>/, () => pag.noindex ? "" : `<link rel="canonical" href="${esc(url)}">\n  <meta property="og:url" content="${esc(url)}">`);
  h = h.replace("</head>", () => `${pag.dados.map((d) => `<script type="application/ld+json">${json(d)}</script>`).join("\n")}\n</head>`);
  h = h.replace('<main id="app"></main>', () => `<main id="app">${pag.html}</main>`);

  const headers = new Headers(base.headers);
  ["etag", "content-length", "last-modified", "content-encoding"].forEach((k) => headers.delete(k));
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-cache");
  return new Response(h, { status, headers });
}
