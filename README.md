# Ma garde-robe

Page statique (HTML, CSS et JavaScript sans dépendance), hébergée sur GitHub Pages.

- `index.html` : toute l'appli
- `sw.js` : fonctionnement hors connexion (changer le nom `gr-vN` à chaque mise à jour importante)
- `img/` : photos (`img/big/` pour la vue agrandie)

Les données personnelles (planning, tenues portées, modifications) ne sont pas ici : elles sont dans Firestore, derrière la connexion Google.

Le lien avec Claude (`/mcp`, `/oauth`) reste sur le site Netlify `ma-garde-robe-sb`. Ne pas redéployer ce site sans ses fonctions.
