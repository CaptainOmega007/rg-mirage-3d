import { readFile, readdir, writeFile } from "node:fs/promises";

const dist = new URL("./docs/", import.meta.url);
const read = (relative, encoding) => readFile(new URL(relative, dist), encoding);
const page = await read("index.html", "utf8");
const scriptTag = /<script type="module" crossorigin src="([^"]+)"><\/script>/;
const styleTag = /<link rel="stylesheet" crossorigin href="([^"]+)"\s*\/?\s*>/;
const script = page.match(scriptTag);
const style = page.match(styleTag);
if (!script || !style) throw new Error("Expected a single Vite entry and stylesheet");

const assetDirectory = new URL("materials/", dist);
const types = { jpg: "image/jpeg", hdr: "application/octet-stream" };
const assetEntries = await Promise.all(
  (await readdir(assetDirectory)).sort().map(async (name) => {
    const type = types[name.split(".").at(-1)];
    if (!type) throw new Error("Unexpected material format: " + name);
    const bytes = await readFile(new URL(name, assetDirectory));
    return [name, "data:" + type + ";base64," + bytes.toString("base64")];
  }),
);
const [code, css, credits, license] = await Promise.all([
  read(script[1], "utf8"),
  read(style[1], "utf8"),
  read("CREDITS.txt", "utf8"),
  read("THREE-LICENSE.txt", "utf8"),
]);
const inlineScript = code.replace(/<\/script/gi, (tag) => "<\\/" + tag.slice(2));
const materials = JSON.stringify(Object.fromEntries(assetEntries));
const html = page
  .replace(scriptTag, () => `<script id="embedded-materials" type="application/json">${materials}</script>
    <script type="module">${inlineScript}</script>`)
  .replace(styleTag, () => `<style>${css}</style>`)
  .replace("</body>", () => `<!--
${(credits + "\n" + license).replaceAll("--", "—")}
-->
  </body>`);
await writeFile(new URL("./docs/rg-mirage-3d.html", import.meta.url), html);
console.log("Wrote docs/rg-mirage-3d.html (" + Buffer.byteLength(html) + " bytes)");
