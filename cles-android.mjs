// Écrit les clés ANDROID. Ne touche à aucune clé iOS.
// Donne les valeurs dans n'importe quel ordre, une ou plusieurs à la fois :
//   node cles-android.mjs goog_XXXX…                  -> rcAndroid (clé publique RevenueCat de l'app Android)
//   node cles-android.mjs ca-app-pub-…/…              -> adAndroid (bloc AdMob « Avec récompense », avec une barre)
//   node cles-android.mjs ca-app-pub-…~…              -> identifiant AdMob de l'app (avec un tilde), rangé dans android-cles.json
//   node cles-android.mjs https://play.google.com/…   -> playStore (lien de l'app sur Google Play)
import { readFile, writeFile } from "node:fs/promises";
const F = "jeu/config.js", K = "android-cles.json";
const args = process.argv.slice(2);
if (!args.length) { console.error("Donne au moins une valeur : goog_…, ca-app-pub-…/…, ca-app-pub-…~… ou le lien Google Play."); process.exit(1); }
let s = await readFile(F, "utf8"), k = {};
try { k = JSON.parse(await readFile(K, "utf8")); } catch (e) {}
const set = (key, v) => { const re = new RegExp("\\b" + key + ':"[^"]*"'); if (!re.test(s)) throw new Error("Clé « " + key + " » introuvable dans " + F); s = s.replace(re, key + ':"' + v + '"'); };
const fait = [];
for (const a of args) {
  if (/^goog_[A-Za-z0-9]{10,}$/.test(a)) { set("rcAndroid", a); fait.push("rcAndroid"); }
  else if (/^ca-app-pub-\d+\/\d+$/.test(a)) { set("adAndroid", a); fait.push("adAndroid"); }
  else if (/^ca-app-pub-\d+~\d+$/.test(a)) { k.admobAppId = a; fait.push("identifiant AdMob de l'app"); }
  else if (/^https:\/\/play\.google\.com\/store\/apps\/details\?id=[\w.]+$/.test(a)) { set("playStore", a); fait.push("playStore"); }
  else if (/^appl_/.test(a)) { console.error("« appl_… » est une clé iPhone : ce script ne règle que l'Android."); process.exit(1); }
  else { console.error("Valeur non reconnue : " + a); process.exit(1); }
}
await writeFile(F, s);
if (k.admobAppId) await writeFile(K, JSON.stringify(k, null, 2) + "\n");
console.log("✓ écrit : " + fait.join(", ") + ". Lance maintenant : npm run android:maj");
