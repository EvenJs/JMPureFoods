// Build-time prerender: renders each route to static HTML so crawlers that
// don't run JavaScript (most AI crawlers) still see the full page content.
// Runs after `vite build` (client) and `vite build --ssr` (server bundle).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const ssrDir = path.join(root, "dist-ssr");

const routes = ["/", "/about", "/services", "/food-service", "/contact"];

const template = fs.readFileSync(path.join(distDir, "index.html"), "utf-8");
const { render } = await import(
  pathToFileURL(path.join(ssrDir, "entry-server.js")).href
);

// React 19 emits <title>/<meta>/<link> from <Helmet> at the start of the
// output. Split them off so they can be placed in <head>.
const HEAD_TAG = /^(?:<title>[\s\S]*?<\/title>|<meta\b[^>]*\/?>|<link\b[^>]*\/?>)/;

function splitHead(html) {
  const tags = [];
  let rest = html;
  for (let m = rest.match(HEAD_TAG); m; m = rest.match(HEAD_TAG)) {
    tags.push(m[0]);
    rest = rest.slice(m[0].length);
  }
  return { tags, body: rest };
}

for (const url of routes) {
  const { tags, body } = splitHead(await render(url));
  const has = (re) => tags.some((t) => re.test(t));

  let html = template;
  // Page-specific tags replace the template defaults.
  if (has(/^<title>/)) html = html.replace(/<title>[\s\S]*?<\/title>\s*/, "");
  if (has(/name="description"/))
    html = html.replace(/<meta\s+name="description"[^>]*>\s*/, "");

  const headTags = tags
    .map((t) => t.replace(/^<(\w+)/, "<$1 data-prerender"))
    .join("\n    ");
  html = html
    .replace("</head>", `  ${headTags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);

  // /about -> dist/about.html (Netlify serves it at /about without a redirect)
  const file = url === "/" ? "index.html" : `${url.slice(1)}.html`;
  fs.writeFileSync(path.join(distDir, file), html);
  console.log(`prerendered ${url} -> dist/${file}`);
}

// The SPA fallback (/* -> /index.html) serves unknown URLs; keep an
// unrendered shell for it so the 404 page doesn't flash the home content.
fs.writeFileSync(path.join(distDir, "spa.html"), template);
fs.rmSync(ssrDir, { recursive: true, force: true });
