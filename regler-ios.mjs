// Réglages du projet Xcode, lancés une seule fois après « npx cap add ios » :
// iPhone seulement, écran vertical, langues, icône, version 1.0 et numéro de build.
//   node regler-ios.mjs        -> build 2
//   node regler-ios.mjs 3      -> build 3 (à augmenter à chaque nouvel envoi à Apple)
import { readFile, writeFile, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const BUILD = String(parseInt(process.argv[2] || "2", 10) || 2);
const PBX = "ios/App/App.xcodeproj/project.pbxproj", PL = "ios/App/App/Info.plist";
if (!existsSync(PBX)) { console.error("Projet iOS introuvable : lance d'abord « npm run ios:creer »."); process.exit(1); }

let p = await readFile(PBX, "utf8");
p = p.replaceAll('TARGETED_DEVICE_FAMILY = "1,2";', 'TARGETED_DEVICE_FAMILY = 1;');
p = p.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${BUILD};`);
p = p.replace(/MARKETING_VERSION = [^;]+;/g, "MARKETING_VERSION = 1.0;");
await writeFile(PBX, p);

let s = await readFile(PL, "utf8");
const arr = (key, vals) => `<key>${key}</key>\n\t<array>\n${vals.map(v => `\t\t<string>${v}</string>`).join("\n")}\n\t</array>`;
s = s.replace(/<key>UISupportedInterfaceOrientations<\/key>\s*<array>[\s\S]*?<\/array>/, arr("UISupportedInterfaceOrientations", ["UIInterfaceOrientationPortrait"]));
s = s.replace(/<key>CFBundleDevelopmentRegion<\/key>\s*<string>[^<]*<\/string>/, "<key>CFBundleDevelopmentRegion</key>\n\t<string>fr</string>");
if (!s.includes("CFBundleLocalizations")) s = s.replace(/<\/dict>\s*<\/plist>\s*$/, "\t" + arr("CFBundleLocalizations", ["fr", "en", "es", "ar"]) + "\n</dict>\n</plist>\n");
await writeFile(PL, s);

const ico = "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png";
if (existsSync("icone-1024.png")) await copyFile("icone-1024.png", ico);
console.log(`✓ projet iOS réglé : iPhone seul, écran vertical, fr/en/es/ar, icône, version 1.0 (build ${BUILD}).`);
