// Prépare le dossier www/ de l'app iOS : le jeu + tout ce qu'il charge d'habitude sur internet
// (drapeaux, carte du monde, polices), pour que l'app fonctionne sans connexion.
//
//   node build-www.mjs                 -> prend le jeu en ligne (adresse SITE ci-dessous)
//   node build-www.mjs ../mon-dossier  -> prend le jeu dans un dossier de ton Mac
import { mkdir, writeFile, readFile, rm, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const SITE = process.env.GQ_SITE || "https://simojelloun.github.io/geoQuizz/";
const FLAGS = process.env.GQ_FLAGS || "https://flagcdn.com/";
const SRC = process.argv[2] || "";
const OUT = "www";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

async function get(url, as = "buffer") {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return as === "text" ? await r.text() : Buffer.from(await r.arrayBuffer());
    } catch (e) { if (i === 2) throw new Error(`Téléchargement impossible : ${url} (${e.message})`); }
  }
}
const game = async (name, as) => SRC ? (as === "text" ? await readFile(path.join(SRC, name), "utf8") : await readFile(path.join(SRC, name))) : await get(SITE + name, as);

await rm(OUT, { recursive: true, force: true });
for (const d of ["", "flags", "data", "fonts"]) await mkdir(path.join(OUT, d), { recursive: true });

// 1. le jeu
const html = await game("index.html", "text");
if (!html.includes("GQ_NATIVE")) throw new Error("Ce index.html n'est pas la version prête pour iOS (il manque GQ_NATIVE). Mets d'abord le nouveau index.html en ligne.");
await writeFile(path.join(OUT, "index.html"), html);
await writeFile(path.join(OUT, "config.js"), await game("config.js"));
for (const f of ["icon.svg", "icon-180.png", "icon-192.png", "icon-512.png", "accueil.jpg"]) { try { await writeFile(path.join(OUT, f), await game(f)); } catch (e) { if (f !== "accueil.jpg") console.warn("  (absent : " + f + ")"); } }
console.log("✓ jeu copié depuis " + (SRC || SITE));

// 2. les drapeaux (la liste des pays est lue dans le jeu)
const data = (html.match(/const DATA="([^"]+)"/) || [])[1];
if (!data) throw new Error("Liste des pays introuvable dans index.html");
const codes = [...new Set(data.split(";").map(x => x.split("|")[0].toLowerCase()).filter(c => /^[a-z]{2}$/.test(c)))];
const afUrl = (html.match(/af:"(https:\/\/upload\.wikimedia\.org[^"]+)"/) || [])[1];
let n = 0;
for (let i = 0; i < codes.length; i += 12) {
  await Promise.all(codes.slice(i, i + 12).map(async c => {
    if (c === "af" && afUrl) { await writeFile(path.join(OUT, "flags", "af.png"), await get(process.env.GQ_AF || afUrl)); }
    else await writeFile(path.join(OUT, "flags", c + ".svg"), await get(FLAGS + c + ".svg"));
    n++;
  }));
}
if (!afUrl && codes.includes("af")) await writeFile(path.join(OUT, "flags", "af.svg"), await get(FLAGS + "af.svg"));
console.log(`✓ ${n} drapeaux`);

// 3. la carte du monde
const mapUrl = (html.match(/https:\/\/cdn\.jsdelivr\.net\/npm\/world-atlas@[^"]+\.json/) || [])[0];
if (!mapUrl) throw new Error("Adresse de la carte introuvable dans index.html");
await writeFile(path.join(OUT, "data", "countries-50m.json"), await get(process.env.GQ_MAP || mapUrl));
console.log("✓ carte du monde");

// 4. les polices
const cssUrl = (html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"']+/) || [])[0];
if (!cssUrl) throw new Error("Adresse des polices introuvable dans index.html");
let css = await get(process.env.GQ_FONTS || cssUrl, "text");
const urls = [...new Set([...css.matchAll(/url\((https?:[^)]+)\)/g)].map(m => m[1]))];
let k = 0;
for (const u of urls) { const name = "f" + (k++) + path.extname(new URL(u).pathname || ".woff2"); await writeFile(path.join(OUT, "fonts", name), await get(u)); css = css.split(u).join(name); }
await writeFile(path.join(OUT, "fonts", "fonts.css"), css);
console.log(`✓ ${urls.length} fichiers de polices`);

// 5. l'icône, si le projet iOS existe déjà
const ico = "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png";
if (existsSync("icone-1024.png") && existsSync(path.dirname(ico))) { await copyFile("icone-1024.png", ico); console.log("✓ icône"); }
console.log("\nDossier www/ prêt.");
