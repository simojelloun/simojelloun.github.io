// Règle le projet Android créé par Capacitor : écran vertical, icône, écran de démarrage bleu, identifiant AdMob,
// fichier Firebase (notifications) et numéro de version. Peut être relancé autant de fois que nécessaire.
//
//   node regler-android.mjs            -> garde le numéro de version actuel
//   node regler-android.mjs 3          -> versionCode 3 (à augmenter de 1 à chaque envoi à Google Play)
//   node regler-android.mjs 3 1.1      -> versionCode 3, version affichée 1.1
import { readFile, writeFile, copyFile, mkdir, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const RES = "android/app/src/main/res", MAN = "android/app/src/main/AndroidManifest.xml", GRA = "android/app/build.gradle";
const BLEU = "#0b3c6f";
// Identifiant d'application AdMob de démonstration (Google) : évite que l'app plante au démarrage tant que le vrai n'est pas renseigné.
const ADMOB_TEST = "ca-app-pub-3940256099942544~3347511713";
if (!existsSync(MAN)) { console.error("Projet Android introuvable : lance d'abord « npm run android:creer »."); process.exit(1); }
const [code, name] = process.argv.slice(2);
if (code && !/^\d+$/.test(code)) { console.error("Numéro de version attendu : un entier (1, 2, 3…)."); process.exit(1); }
if (name && !/^\d+(\.\d+){0,2}$/.test(name)) { console.error("Version affichée attendue : par exemple 1.1"); process.exit(1); }

// 1. identifiant AdMob de l'app (écrit par cles-android.mjs dans android-cles.json)
let admob = "";
try { admob = JSON.parse(await readFile("android-cles.json", "utf8")).admobAppId || ""; } catch (e) {}
const vraiAdmob = /^ca-app-pub-\d+~\d+$/.test(admob);

// 2. AndroidManifest : écran vertical + identifiant AdMob
let m = await readFile(MAN, "utf8");
if (!m.includes("android:screenOrientation")) m = m.replace('android:name=".MainActivity"', 'android:name=".MainActivity"\n            android:screenOrientation="portrait"');
const meta = `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${vraiAdmob ? admob : ADMOB_TEST}"/>`;
if (m.includes("com.google.android.gms.ads.APPLICATION_ID")) m = m.replace(/<meta-data android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*\/>/, meta);
else m = m.replace(/(\n\s*)<activity/, `$1${meta}\n$1<activity`);
await writeFile(MAN, m);

// 3. numéro de version
let g = await readFile(GRA, "utf8");
if (code) g = g.replace(/versionCode \d+/, "versionCode " + code);
if (name) g = g.replace(/versionName "[^"]*"/, `versionName "${name}"`);
await writeFile(GRA, g);
const vc = (g.match(/versionCode (\d+)/) || [])[1], vn = (g.match(/versionName "([^"]*)"/) || [])[1];

// 4. icône (dossier android-res/) et couleur de fond
let n = 0;
if (existsSync("android-res")) for (const d of await readdir("android-res")) {
  if (!d.startsWith("mipmap-")) continue;
  await mkdir(path.join(RES, d), { recursive: true });
  for (const f of await readdir(path.join("android-res", d))) { await copyFile(path.join("android-res", d, f), path.join(RES, d, f)); n++; }
}
await writeFile(path.join(RES, "values/ic_launcher_background.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BLEU}</color>\n</resources>\n`);

// 5. écran de démarrage : fond bleu du jeu + icône (à la place de l'image Capacitor par défaut)
let s = await readFile(path.join(RES, "values/styles.xml"), "utf8");
s = s.replace(/<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/, `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>\n        <item name="android:background">@color/ic_launcher_background</item>\n    </style>`);
await writeFile(path.join(RES, "values/styles.xml"), s);
for (const d of await readdir(RES)) if (/^drawable(-land|-port)?-/.test(d) || d === "drawable") await rm(path.join(RES, d, "splash.png"), { force: true }).catch(() => {});

// 6. Firebase (notifications) : google-services.json posé à la racine de ce dossier
const gs = existsSync("google-services.json");
if (gs) {
  const j = JSON.parse(await readFile("google-services.json", "utf8"));
  const ids = (j.client || []).map(c => c.client_info && c.client_info.android_client_info && c.client_info.android_client_info.package_name);
  if (!ids.includes("com.mb.geoquizz.app")) { console.error("google-services.json ne contient pas l'app com.mb.geoquizz.app : retélécharge-le depuis la console Firebase."); process.exit(1); }
  await copyFile("google-services.json", "android/app/google-services.json");
}

console.log(`✓ projet Android réglé : écran vertical, ${n} images d'icône, démarrage bleu, version ${vn} (versionCode ${vc}).`);
console.log(vraiAdmob ? "✓ identifiant AdMob de l'app : " + admob : "⚠ identifiant AdMob de l'app absent : identifiant de démonstration utilisé (à remplacer avant la mise en vente : node cles-android.mjs ca-app-pub-…~…).");
console.log(gs ? "✓ google-services.json copié (notifications)." : "⚠ google-services.json absent : pas de notifications tant qu'il n'est pas posé à la racine de ce dossier.");
