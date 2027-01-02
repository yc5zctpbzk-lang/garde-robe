# Style (ancien nom : Ma garde-robe)

L’adresse reste `/garde-robe/` : le widget, l’Echo, le planner et le planning du dimanche s’en servent.

Page statique (HTML, CSS et JavaScript sans dépendance), hébergée sur GitHub Pages.

- `index.html` : toute l'appli
- `sw.js` : fonctionnement hors connexion (changer le nom `gr-vN` à chaque mise à jour importante)
- `img/` : photos (`img/big/` pour la vue agrandie)

Les données personnelles (planning, tenues portées, modifications) ne sont pas ici : elles sont dans Firestore, derrière la connexion Google.

Le lien avec Claude (`/mcp`, `/oauth`) reste sur le site Netlify `ma-garde-robe-sb`. Ne pas redéployer ce site sans ses fonctions.

## Vignettes et widget

- `img/autocollants/` : pièces détourées, même fond et même échelle. Après avoir refait une photo, augmenter sa version dans `AV` (`index.html`).
- `widget.js` : modèle du widget Scriptable. L'appli y met le lien secret au moment de le copier, il n'est jamais enregistré ici.

Règle Firestore du widget, à placer dans `match /databases/{database}/documents { … }` :

```
match /widget/{id} {
  allow get: if id.size() == 64;
  allow create: if request.auth != null && id.size() == 64
    && request.resource.data.uid == request.auth.uid;
  allow update: if request.auth != null
    && resource.data.uid == request.auth.uid
    && request.resource.data.uid == request.auth.uid;
  allow delete: if request.auth != null && resource.data.uid == request.auth.uid;
}
```

## Echo Show

`echo.html` : tenue du jour en grand pour le navigateur Silk (`index.html` y renvoie tout seul, sauf avec `?complet`). L'écran affiche un code ; l'appli connectée (Réglages › Echo Show) dépose le lien de lecture à `widget/{sha256(code)}`, puis l'efface. Même règle Firestore que le widget.

L'écran tourne : jour, demain, défilé, semaine, horloge (blagues dans `B`, `CRIS` et `DEF`). Police Lilita One, licence OFL dans `media/`.

`media/` : son muet et vidéo vide, pour que l'Echo Show ne ferme pas Silk (bouton « garder à l'écran »).

## Tests

`python3 tests/robuste.py 40` ouvre l'appli avec des données abîmées au hasard et vérifie qu'elle démarre toujours. À lancer avant chaque mise en ligne.
