# Geo Quizz – fabriquer l'app iPhone (kit du 05/12/2026)

Identifiant de l'app : `com.mb.geoquizz.app` (compte Apple Developer d'Otmane). Version 1.0, build 2.
Ce dossier reste sur le Mac : ne l'envoie pas sur GitHub.

## Créer le projet (une seule fois)
Dans le Terminal, depuis ce dossier :

    npm install
    npm run ios:creer
    npm run ios:ouvrir

`ios:creer` télécharge le jeu depuis https://simojelloun.github.io/geoQuizz/, range dans l'app les drapeaux, la carte et les polices, crée le projet Xcode et le règle (iPhone seul, écran vertical, icône, build 2).

Dans Xcode : App › Signing & Capabilities › Team = Otmane SQUALLI HOUSSAINI. Puis « Any iOS Device » › Product › Archive › Distribute App › App Store Connect.

## Envoyer une nouvelle version plus tard
Mets d'abord le nouveau `index.html` en ligne, puis :

    npm run ios:maj
    node regler-ios.mjs 3

Le chiffre est le numéro de build : augmente-le de 1 à chaque envoi à Apple (3, puis 4…). Ensuite Product › Archive dans Xcode.

## Ce que ce kit ne contient pas
Pubs (AdMob), achats de gemmes (RevenueCat) et connexion Apple/Google : leurs clés sont vides dans `config.js`, donc leurs boutons sont cachés dans l'app. Pour les activer, suivre le guide « connexion Google / Apple et achats » avant d'ajouter leurs composants.
