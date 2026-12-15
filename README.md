# Pour toi · 117 langues

Une rose en trois dimensions composée de **22 000 expressions d’amour**. L’introduction rassemble les mots, ouvre le bouton et traverse la fleur en gros plan avant de révéler la rose entière. Après la dédicace, fais glisser pour tourner, pince ou utilise la molette pour zoomer. Les boutons permettent de rejouer, de recentrer, de gérer la rotation et de passer en plein écran si le navigateur le permet.

## Lancer le site

Node.js 22.12 ou plus récent est requis.

```sh
npm ci
npm run dev
```

Ouvre l’adresse indiquée par Vite. Pour vérifier la compilation et simuler le sous-chemin GitHub Pages, lance ces commandes et ouvre **http://127.0.0.1:4173/love-rose/**.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --base /love-rose/
```

## Personnaliser

Modifie [src/config.js](src/config.js). Les champs `recipient` et `sender` affichent le prénom du destinataire et la signature quand ils sont renseignés. `introMessage` et `finalMessage` définissent les deux messages. `petalColor` et `leafColor` acceptent des couleurs hexadécimales à six chiffres. `duration` change la durée en secondes et `rotationSpeed` fixe la rotation en radians par seconde.

Pour ajouter ta musique, place ton fichier dans `public/assets/audio/`. Active `music.enabled` et indique le chemin relatif dans `music.file`, par exemple `assets/audio/melodie.mp3`. La lecture commence au clic sur « Découvrir ». La configuration initiale est silencieuse.

## Publier sur GitHub Pages

1. Ouvre **Settings → Pages** dans le dépôt GitHub.
2. Dans **Build and deployment → Source**, sélectionne **GitHub Actions**.
3. Ajoute les fichiers du site au dépôt, crée un commit puis pousse-le sur `main`. Le workflow [GitHub Pages](.github/workflows/deploy.yml) installe les dépendances, exécute les tests unitaires, compile le site et publie `dist/`.
4. Dans l’onglet **Actions**, ouvre l’exécution **GitHub Pages**. Le lien de l’environnement apparaît après le déploiement. Pour ce dépôt, l’adresse attendue est **https://elasriy.github.io/love-rose/**.

Le workflow se lance ensuite à chaque push sur `main`. Les répertoires locaux `reference/` et `references/` sont ignorés par Git et restent hors du dossier de publication. [Guide GitHub Pages de Vite](https://vite.dev/guide/static-deploy.html#github-pages)

## Vérifier

```sh
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

Playwright utilise la version compilée sous `/love-rose/` avec Chromium ordinateur, Chromium émulant un Pixel 7 et WebKit émulant un iPhone 13. Les captures sont dans `test-results/`. L’émulation ne mesure pas les performances de Safari sur un iPhone physique. Le site requiert WebGL 2. Lorsque la préférence système pour la réduction des animations est activée, « Découvrir » ouvre directement la rose interactive.

## Construction et ressources

Les 36 pétales sont distribués sur six couronnes. La tige incurvée et les quatre feuilles complètent les surfaces paramétriques échantillonnées par `roseGeometry.js`. Les expressions sont rendues dans un atlas Canvas 2D, puis chaque occurrence est dessinée dans le plan tangent à sa surface. Le shader anime les 22 000 instances en un seul appel de dessin. Le niveau de qualité adapte la résolution et l’éclat des mots en vol selon le débit d’images.

Les traductions dans [src/languages.js](src/languages.js) retiennent chacune une formulation courante. Certaines langues emploient des formes différentes selon le genre, le registre et la région. Les 117 identifiants sont uniques et chaque langue apparaît 188 ou 189 fois. Les phrases arabes et hébraïques sont mises en forme en contexte de droite à gauche dans l’atlas. [Omniglot](https://www.omniglot.com/language/phrases/iloveyou.htm) · [Le mur des je t’aime](https://lesjetaime.com/english/donner.html) · [Terraverba](https://terraverba.org/words/iloveyou/)

Les sous-ensembles de polices Noto sont servis localement et accompagnés de leurs licences. [Documentation Noto](https://notofonts.github.io/noto-docs/website/use/) · [Licences](public/assets/fonts/OFL.txt)
