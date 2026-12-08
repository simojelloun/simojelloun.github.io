# Geo Quizz - Tour du monde : code + état d'avancement (pour la version Android)

Auteur : simojelloun / Otmane. iOS : com.mb.geoquizz.app (Capacitor 8). Date : 8 déc. 2026.

## Architecture
- Tout le jeu = jeu/index.html (un seul fichier, HTML/CSS/JS) + jeu/config.js (réglages/clés publiques).
- Web/PWA : le même index.html est publié sur https://simojelloun.github.io/geoQuizz/
- iOS : Capacitor (build-www.mjs copie jeu/ vers www/, puis `npx cap sync ios`).
- Données : Firebase Realtime Database (classements, amis, duels). Config dans jeu/config.js.
- Achats de gemmes : RevenueCat (cle publique rcIos / rcAndroid dans config.js). Crédit serveur via worker « geoquizz-gemmes ».
- Vidéo récompensée (bonus) : AdMob, plugin @capacitor-community/admob (adIos / adAndroid dans config.js).
- Notifications de duel : Cloudflare Worker push-worker/worker.js (APNs seulement, token en KV « PUSH »). Secrets (APNS_KEY .p8, KEY_ID, TEAM_ID) = secrets Cloudflare, NON inclus.
- Connexion : Google (googleClientId déjà là) ; Apple natif iOS. Plugin @capgo/capacitor-social-login.
- Heure : tnow() = heure serveur (anti-triche horloge). Premium supprimé (PRM_OFF=true).

## État iOS
- 1.0 en ligne. 1.1 (build 17) envoyée à Apple le 7 déc. 2026 (en attente de vérification) avec 3 packs de gemmes (50/200/500), vidéo bonus, Premium retiré, heure serveur.
- AdMob : app iOS créée, bloc récompensé OK, statut « Examen requis » tant que app-ads.txt n'est pas vérifié (à publier sur simojelloun.github.io).
- À faire iOS : app-ads.txt, coordonnées bancaires AdMob, correctif push « défi ouvert à tous », test achat sandbox, test anti-triche horloge.

## À faire pour Android
1. `npm i` puis `npx cap add android` ; `npx cap sync android` (applicationId : proposer com.mb.geoquizz.app).
2. Google Play Console : créer l'app, produits intégrés (gems 50/200/500, mêmes identifiants gq_gems_50/200/500), fiche, captures, confidentialité, test fermé.
3. RevenueCat : ajouter l'app Android, mettre la clé goog_… dans rcAndroid (config.js).
4. AdMob : créer l'app + bloc récompensé Android, mettre l'ID dans adAndroid ; ajouter l'App ID dans AndroidManifest (meta-data com.google.android.gms.ads.APPLICATION_ID).
5. Push Android : ajouter FCM (google-services.json) et gérer les jetons Android dans push-worker (aujourd'hui APNs seul).
6. Connexion Google Android : client OAuth Android (SHA-1) ; Apple natif désactivé sur Android.
7. Vérifier barre d'état/zone sûre, bouton retour Android, icônes adaptatives.
8. Ne PAS écraser jeu/config.js des clés iOS : adapter seulement rcAndroid/adAndroid/playStore.

## Contenu de ce zip
jeu/ (jeu + config + icônes), push-worker/ (worker.js, wrangler.toml), build-www.mjs, capacitor.config.json, package.json, regler-ios.mjs, cles.mjs, firebase-liens/, LISEZ-MOI*.md. Pas de node_modules, pas de projet ios/, pas de sauvegardes, aucun secret.
