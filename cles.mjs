// Écrit les clés dans jeu/config.js.
//   node cles.mjs appl_XXXXXXXX                      -> active les achats (clé publique RevenueCat pour iOS)
//   node cles.mjs appl_XXXXXXXX ca-app-pub-…/…       -> active aussi les vidéos (bloc AdMob « Avec récompense »)
//   (3e identifiant facultatif)                      -> bloc AdMob « Interstitiel » (publicité plein écran)
import { readFile, writeFile } from "node:fs/promises";
const [rc = "", ad = "", inter = ""] = process.argv.slice(2);
if (!/^appl_[A-Za-z0-9]{10,}$/.test(rc)) { console.error("Clé RevenueCat attendue : elle commence par appl_ (RevenueCat › Project settings › API keys › clé publique de l'app iOS)."); process.exit(1); }
if ([ad, inter].some(x => x && !/^ca-app-pub-\d+\/\d+$/.test(x))) { console.error("Identifiant AdMob attendu : ca-app-pub-…/… (avec une barre, pas un tilde)."); process.exit(1); }
const F = "jeu/config.js";
let s = await readFile(F, "utf8");
const set = (k, v) => { const re = new RegExp(k + ':"[^"]*"'); if (!re.test(s)) throw new Error("Clé « " + k + " » introuvable dans " + F); s = s.replace(re, k + ':"' + v + '"'); };
set("rcIos", rc);
if (ad) set("adIos", ad);
if (inter) set("adInterIos", inter);
await writeFile(F, s);
console.log("✓ rcIos écrit dans " + F + (ad ? " ; adIos aussi" : "") + ". Lance maintenant : node build-www.mjs jeu && npx cap sync ios");
