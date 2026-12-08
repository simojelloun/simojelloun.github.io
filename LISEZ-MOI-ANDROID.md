# Geo Quizz – fabriquer l'app Android (préparé le 08/12/2026)

Identifiant de l'app : `com.mb.geoquizz.app` (le même que sur iPhone). Produits : `gq_gems_50`, `gq_gems_200`, `gq_gems_500`.
Il faut Android Studio 2025.2.1 ou plus récent (il apporte le JDK 21).

## Créer le projet (une seule fois)
Dans le Terminal, depuis ce dossier :

    npm install
    npm run android:creer
    npm run android:ouvrir

`android:creer` prend le jeu dans `jeu/`, crée le projet Android et le règle : écran vertical, icône, démarrage bleu, version 1.1 (versionCode 1).
Dans Android Studio : Build › Generate Signed App Bundle › Android App Bundle. La clé de signature créée à cette étape est à garder précieusement, avec son mot de passe.

## Renseigner les clés Android
Dans n'importe quel ordre, une ou plusieurs à la fois (aucune clé iPhone n'est modifiée) :

    node cles-android.mjs goog_XXXX                 (RevenueCat, clé publique de l'app Android)
    node cles-android.mjs ca-app-pub-XXXX/XXXX      (AdMob, bloc « Avec récompense »)
    node cles-android.mjs ca-app-pub-XXXX~XXXX      (AdMob, identifiant de l'app)

Notifications : pose `google-services.json` (console Firebase › app Android) à la racine de ce dossier.
Puis : `npm run android:maj`

## Envoyer une nouvelle version
    npm run android:maj
    node regler-android.mjs 2

Le chiffre est le versionCode : augmente-le de 1 à chaque envoi à Google Play. Pour changer aussi la version affichée : `node regler-android.mjs 2 1.2`.

## Notifications (Worker Cloudflare)
`push-worker/worker.js` envoie maintenant aux iPhone (APNs, inchangé) et aux Android (FCM). Depuis `push-worker/` :

    npx wrangler secret put FCM_SA      (coller le contenu du fichier JSON du compte de service Firebase)
    npx wrangler deploy

Sans le secret `FCM_SA`, les iPhone continuent de recevoir leurs notifications ; seuls les Android n'en reçoivent pas.

## Ce qui a changé dans le jeu (`jeu/index.html`)
- Bouton retour Android : ferme la fenêtre ouverte, sinon revient à l'écran précédent, sinon met l'app en arrière-plan.
- Connexion Google sur Android : la liste « scopes » n'est plus envoyée (le composant Android la refuse) ; iPhone inchangé.
