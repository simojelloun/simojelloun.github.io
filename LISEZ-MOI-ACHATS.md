# Geo Quizz : build de test avec les achats

Ce dossier se décompresse **dans** `~/Downloads/geoquizz-ios` (le projet iOS existant). Il ajoute :

- `jeu/` : le jeu avec les achats (`index.html`, `config.js`, icônes) ;
- `cles.mjs` : écrit la clé RevenueCat dans `jeu/config.js`.

## Avant : ce qui doit exister

Sans ces trois éléments, la boutique n'affiche aucun bouton d'achat :

1. App Store Connect › Activité : accord « Apps payantes » à l'état **Actif**.
2. App Store Connect › l'app › Achats intégrés : les produits `gq_gems_50`, `gq_gems_300`, `gq_gems_700` (consommables) et `gq_premium` (non consommable), à l'état « Prêt à soumettre ».
3. RevenueCat : app iOS `com.mb.geoquizz.app`, les 4 produits importés, le droit `premium` attaché à `gq_premium`, une offre contenant les 4 produits. Clé publique `appl_…`.

## Commandes

```
cd ~/Downloads/geoquizz-ios
npm install @revenuecat/purchases-capacitor@^15
node cles.mjs appl_XXXXXXXXXXXX
node build-www.mjs jeu
npx cap sync ios
node regler-ios.mjs 4
```

`build-www.mjs jeu` prend le jeu dans le dossier `jeu/` au lieu du site : le site public n'est pas modifié. Ne lance pas `npm run ios:maj`, qui reprendrait la version du site, sans achats.

Puis dans Xcode : cible App › Signing & Capabilities › « + Capability » › In-App Purchase, Product › Archive, et envoi sur TestFlight.

## Test sur iPhone

Boutique › onglet Gemmes : « Passer à Premium » et les trois paquets de gemmes apparaissent avec leur prix. Dans une app TestFlight, l'achat passe par l'environnement Sandbox et n'est pas débité.

Si la boutique affiche « L'achat n'est pas encore disponible sur cet appareil », RevenueCat n'a renvoyé aucun produit : vérifier les trois points du début.

Ce build sert à tester. Il ne doit pas remplacer le build de la version 1.0 envoyée à Apple, dont la fiche déclare « aucun achat ».
