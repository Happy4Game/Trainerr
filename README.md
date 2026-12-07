<div align="center">

# 🏋️ Trainerr

**Ton coach de muscu de poche.**
L'appli te dit quelle séance faire, quelle charge mettre sur chaque machine,
et ajuste la suite à chaque série. Tout reste sur ton téléphone.

[Fonctionnalités](#-fonctionnalités) ·
[Installer](#-installer-et-lancer) ·
[iOS](#-construire-pour-ios) ·
[Contribuer](CONTRIBUTING.md) ·
[Sources et crédits](#-sources-et-crédits) ·
[Licence](#-licence)

<br>

<img src="docs/screenshots/aujourdhui.png" width="160" alt="Écran Aujourd'hui : la séance du jour, ses exercices, charges, durée et les muscles qu'elle rattrape">
<img src="docs/screenshots/serie.png" width="160" alt="Une série en cours : charge et reps pré-remplies dans leurs cartes, ressenti">
<img src="docs/screenshots/machine-suivante.png" width="160" alt="Changement de machine : repos, exercice terminé, machine suivante">
<img src="docs/screenshots/catalogue.png" width="160" alt="Catalogue : mes machines et ma charge sur chacune">
<img src="docs/screenshots/stats.png" width="160" alt="Statistiques : synthèse, évolution de la force">
<img src="docs/screenshots/fin-de-seance.png" width="160" alt="Fin de séance : bravo, séries, charge soulevée, badges">

</div>

---

## ✨ Fonctionnalités

### À la salle

- **Une séance prête chaque jour** selon ton objectif, ton rythme et tes machines favorites. Pas assez de favoris ? L'appli propose une **pré-séance** avec des machines courantes.
- **Aperçu avant de partir** : exercices, séries, charges, durée estimée et où tu montes en charge. **« Pas en forme »** garde toutes les séries prévues mais bloque la hausse de charge, au lieu de sauter la séance ; pendant la séance, un rappel le dit à côté du compte des séries, avec **« Je me sens mieux : la charge peut monter »** pour revenir à la normale.
- **Séances types à copier et modifier** (Push, Pull, Jambes…) pour en faire les tiennes.
- **Échauffement articulaire guidé, conseillé à chaque séance** : avant la première machine, environ 5 min de mouvements articulaires pour tout le corps, de la tête aux chevilles, un par un comme la séance, avec un minuteur qui enchaîne tout seul (bip à chaque changement) et le dessin du mouvement quand une source libre en a un (Everkinetic). Pas d'étirement tenu longtemps, qui fait perdre de la force (Behm & Chaouachi 2011) ; les séries d'approche de la première machine finissent l'échauffement. Jamais obligatoire : « Passer l'échauffement guidé » à tout moment, ou l'interrupteur **« Je préfère m'échauffer seul, sans l'appli »** sur l'écran de départ (et dans Réglages).
- **Abdos avant et après les machines** : l'échauffement guidé se termine par deux mouvements doux qui réveillent le tronc (crunch croisé lent, planche latérale), et quand les machines sont finies, un circuit d'abdos au sol, sans banc ni matériel, d'une dizaine de minutes est proposé avant « Terminer la séance » (**« Commencer les abdos »** ou **« Pas aujourd'hui »**). Trois circuits tournent, faits des quatre mouvements au sol qu'Everkinetic dessine (crunch croisé, crunch vélo, relevé de bassin, planche latérale) et du gainage planche (sans dessin libre : la carte des muscles le remplace), avec 5 niveaux : quand toutes les séries atteignent le haut de la fourchette, le niveau monte (2 reps ou 5 s de plus). Les séries comptent dans la semaine et la progression, comme les autres. Si seuls les abdos restent, la clôture automatique attend leur durée en plus des 10 min. Dans **Réglages › Abdos** : où les proposer (avant, après, les deux, jamais) et ton propre circuit, modifiable à tout moment, avec retour au programme prévu. Les abdos à la fin parce que le tronc tient le dos sur les gros exercices (ACSM 2009), planche et planche latérale tirées des conseils de McGill ; l'appli rappelle que des abdos visibles dépendent surtout de la graisse du ventre (Vispute 2011).
- **Ta propre série d'échauffement, sans la compter** : avant la première série d'une machine, le bouton **« C'était une série d'échauffement »** (là même quand l'appli propose ses séries d'approche) garde la série dans la séance et lance le repos comme après une série normale, mais elle ne compte ni dans les séries prévues (l'appli ne te fait pas changer de machine trop tôt), ni dans la charge proposée, les records ou les progrès. Une série déjà notée par erreur comme vraie série se corrige avec l'interrupteur **« Série d'échauffement »**, dans la séance en cours (Corriger la série) ou dans l'historique. Les séries d'approche proposées par l'appli se passent une par une (**« Passer cette série »**) ou toutes d'un coup (**« Passer l'échauffement »**), et ce choix tient même après avoir fermé l'appli.
- **Étirements guidés, à tout moment** : 8 étirements tenus pour tout le corps (≈ 8 min), lancés depuis **Aujourd'hui** ou depuis l'écran de fin de séance, sans dépendre d'une séance et sans rien enregistrer. Même minuteur que l'échauffement, 60 s par muscle (30 s par côté, bip pour changer de côté) comme le conseille l'ACSM (Garber 2011). Pour limiter les sources, une seule pour les images : les dessins au trait de Vidralta sur Wikimedia Commons (CC BY 3.0, crédités sous chaque dessin et dans Crédits), pour le triceps, le talon à la fesse, les ischios et le mollet ; les autres étirements montrent la carte du corps des muscles étirés. Jamais d'image faite par une IA. L'appli dit aussi ce que ça ne fait pas : ça entretient la souplesse (Afonso 2021) mais n'évite pas les courbatures (revue Cochrane, Herbert 2022), et pas juste avant la muscu (Behm & Chaouachi 2011).
- **Le bon poids à chaque série** : « La dernière fois : 20 kg × 10 » puis un conseil clair (monte la charge, vise une rep de plus, garde, allège) et sa raison. Les paliers réels de chaque machine sont respectés, sans plafond pour les plus forts. Tu t'entraînes déjà ? Note tes **charges habituelles** au lieu de faire des séries test.
- **Pendant l'effort** : objectif de progression, disques à mettre de chaque côté de la barre, temps écoulé, minuteur de repos visible écran verrouillé. Les tractions assistées se comptent à l'envers (moins d'aide = progrès).
- **Saisie en deux gestes** : charge et reps déjà remplies, un gros bouton **« Série faite »** enregistre la série et lance le repos, et un petit bouton **« Trop léger »** monte la charge dès la série suivante. Comme avec un coach, ce sont les reps qui décident de la charge (double progression, recommandée par l'ACSM en 2009) : au-dessus de ta fourchette elle monte, en dessous elle baisse. Seule la série test demande « Trop léger ? ». Les reps en réserve restent possibles, en option, dans « Préciser la série ». Le repos ne dépend que de l'exercice (plus long sur les gros mouvements, d'après Singer et al. 2024) : il s'affiche sous les boutons, et le chrono orange montre sa durée totale. Un petit tableau met chaque série du jour à côté de la même série la dernière fois et l'avant-dernière, avec une flèche verte quand tu fais mieux ; juste dessous, « Tout l'historique de cet exercice » montre toutes tes séances passées, série par série. La fiche de chaque machine montre aussi ses 3 dernières séances et tout son historique. **Aller à l'échec n'est pas puni** : avec des reps dans ta fourchette, la charge reste la même ; elle ne baisse que sous la fourchette.
- **Rien n'est figé** : corriger une série validée trop vite, revenir à l'exercice précédent, ajouter une série, ajouter un exercice depuis le **programme de la séance**, changer l'ordre, séparer un superset.
- **Même séance d'une fois sur l'autre** : chaque type de séance (Push A, Pull B…) reprend les mêmes exercices, dans le même ordre que la dernière fois, pour que tes charges se comparent à place égale (un exercice fait plus tard donne moins de reps, Simão 2005 et 2007). Seule une machine retirée, une zone à ménager ou un mouvement en double change une place. **« Recalculer la séance »** apparaît quand une version avec tes machines actuelles est différente.
- **Jamais deux fois le même mouvement** : développé couché barre, haltères et machine comptent comme un seul mouvement (même travail des pecs, Saeterbakken 2011). Après l'un, l'appli propose des dips, un développé épaules ou un développé incliné ; un mouvement ne revient que si rien d'autre ne remplit la séance.
- **Tous les muscles sur la semaine** : quand une séance est construite ou recalculée, elle choisit en priorité les exercices des muscles qui ont eu moins de 10 séries sur les 7 derniers jours, et l'aperçu dit lesquels elle rattrape.
- **Machines très proches** : depuis l'aperçu, remplace une machine par une autre du même mouvement (le choix est gardé pour les séances suivantes) ; pendant la séance, le bouton **⇄ Changer** à côté du nom de la machine (à chaque série, et sur l'écran « Machine suivante ») ouvre les machines du même mouvement, et les plus proches sont proposées sous l'exercice avant la première série.
- **Une machine, un suivi** : les machines qui se ressemblent mais dont les kilos ne se comparent pas sont des exercices séparés, chacun avec son historique : presse à cuisses **inclinée 45°** et **horizontale**, tirage horizontal **à la poulie** et **à la machine**. Quand une mise à jour sépare une machine en deux, l'appli demande une fois sur laquelle tu faisais tes séries, et y range ton historique, ta charge habituelle et tes réglages.
- **Changer de machine** : « Machine occupée » et « Changer » ouvrent le même menu, avec deux choix en haut : « Occupée, j'y reviens » (une autre machine maintenant, la première est reproposée juste après) ou « Remplacer pour toute la séance ». Chaque machine proposée a son aperçu (dessin, muscles, charge). Rien ne change tant qu'on n'a pas choisi : « Annuler » ou un glissement vers le bas ferme le menu, et il se ferme aussi tout seul si la séance passe à un autre exercice. Dans « Voir le programme de la séance », la machine occupée apparaît juste après l'exercice en cours et se déplace avec les flèches comme les autres (déplacée, elle redevient un exercice normal).
- **Corrections précises** : une série déjà validée se corrige à la valeur exacte (charge, demi-reps, reps en réserve, note). Le repos continue même après une fermeture forcée de l'appli, et le repos réellement pris entre deux séries est toujours enregistré (affiché en petit, avec le repos moyen en fin de séance, si « Afficher le repos pris » est coché dans Réglages). Il figure toujours dans le partage avec un coach et dans l'export CSV.
- **Fourchette de reps réglable** (Réglages) : celle de l'appli, adaptée à chaque exercice, ou la tienne pour tous (8 à 12 par défaut). Et **par machine**, sur sa fiche (12–20 à la presse, par exemple).
- **Changement de machine visible** : « ✓ Terminé · Machine suivante » avec le dessin du mouvement.
- **Calendrier des séances** (Planning) : toutes les séances faites, mois par mois ou semaine par semaine ; en vue mois, le nom de chaque séance est écrit dans la case de son jour (en vert comme « Faite ») ; en vue semaine, chaque jour en ligne comme « Ta semaine ». Un appui sur une séance l'ouvre en entier.
- **Disponibilités au choix** (Planning) : six créneaux par jour, de 6 h à 23 h 30 (tôt, matin, midi, après-midi, soir, tard), un appui sur un créneau le coche toute la semaine, et des **créneaux précis** à l'heure près (7 h 15–8 h 30…). Deux créneaux qui se suivent forment une seule plage.
- **Rappels utiles, jamais envahissants** (Réglages, chacun se coupe) : 1 h avant la séance (la veille à 20 h pour une séance tôt le matin), ta semaine le lundi matin, une relance douce si le rythme glisse, la pesée de la semaine, la photo du mois et le conseil du dimanche. Au maximum 2 par jour, jamais entre 22 h et 8 h ; un appui ouvre le bon écran.
- **Supersets en option**, séance express, séance à la maison, **séances personnalisées**.

### Pour progresser

- **Catalogue de 480 exercices** avec dessins du mouvement (un appui sur un dessin ouvre la fiche, partout dans l'appli), muscles travaillés, consignes en français, **recherche par zone du corps** et ta charge sur chaque machine.
- **Statistiques** : régularité, évolution de la force (1RM estimé), séries par muscle, records.
- **Séance clôturée toute seule** : une fois la dernière série du dernier exercice faite, la séance se clôture d'elle-même après **10 minutes sans aucune action** (série, note, exercice ajouté…), exactement comme avec « Terminer la séance » ; l'heure de clôture s'affiche sur la carte « Tous les exercices sont faits ». Appli en arrière-plan ou fermée par Android : une notification « Séance clôturée » arrive à l'heure prévue, et la séance est enregistrée dès la réouverture, avec une durée qui s'arrête à ta dernière action. Un cardio prévu après la muscu est attendu en plus.
- **Récap de fin de séance** : volume gagné depuis la dernière fois, durée, records, et une image à partager.
- **Historique modifiable**, avec trophées sur les records. Téléphone oublié ? **Ajoute après coup une séance faite sans l'appli** : elle compte dans les stats et le cycle.
- **Navigation en 5 onglets** : Aujourd'hui, Séance, Planning, Catalogue et Progrès (séances passées, stats et corps).
- **Suivi du corps** (Progrès, segment Corps) : pesée du jour ou d'une date passée, courbe sur 3 mois et tendance par semaine, mensurations et photos. Les photos se prennent **dans l'appli** : aperçu dans un cadre, cinq poses à tenir (face, profil, dos, biceps de face, biceps de dos) avec leur silhouette dessinée sur la caméra et comment se placer, caméra avant ou arrière, retardateur, et la dernière photo de la même pose en transparence pour se placer au même endroit. Les photos restent dans la base de l'appli et **ne quittent jamais le téléphone** : ni Google Photos, ni sauvegarde Google (seulement le fichier que tu exportes toi-même). Chaque photo **s'ouvre en grand** (flèches, glissement, zoom), et la page **Comparer** met deux photos de la même pose côte à côte, avec un curseur ou en fondu, avec les semaines, les séances et l'écart de poids entre les deux (raccourcis « il y a 1, 3, 6 mois »). Sur Android, **« Importer depuis Health Connect »** récupère les pesées de ta balance connectée, de Samsung Health ou de Google Fit (lecture seule, [docs/health-connect.md](docs/health-connect.md)) ; sinon, elles s'importent en CSV ([docs/import.md](docs/import.md#mes-pesées)).
- Badges, récap du mois à partager.
- **Conseil de la semaine** sur Aujourd'hui : écrit à l'avance et sourcé, sans IA. Il relance après une semaine sans séance, signale un exercice qui stagne, salue la régularité, ou sinon montre une des 22 fiches **Bien débuter** (chacune avec sa source). Aucun serveur, aucun compte : rien ne quitte le téléphone, à part la recherche de mises à jour sur GitHub.

### Pour tous

- **Hors ligne d'abord** : base SQLite sur le téléphone, aucune donnée envoyée sans action de ta part (RGPD).
- **Français et anglais**, kilos ou livres, thème clair et sombre, grandes zones tactiles.
- **Une appli vivante** : transitions douces entre les écrans, chiffres qui défilent, minuteur qui passe au vert à la fin du repos, et une **mascotte** qui t'encourage pendant le repos, te donne le conseil du jour et vient te féliciter avec un trophée quand tu finis une séance ou bats un record. Tout le décor se coupe dans les Réglages, et rien ne bouge si le téléphone demande moins d'animations.
- **Sauvegarde Google de la progression** (Android, désactivée tant que tu n'as pas dit oui) : séances, charges et programme vont dans la sauvegarde Android de ton compte Google, chiffrée de bout en bout avec le verrouillage du téléphone. Seul toi y as accès, jamais le développeur. Jamais de photo, de pesée ni de mensuration. Sur un nouveau téléphone, l'appli propose de reprendre ta progression ([docs/android.md](docs/android.md#sauvegarde-google)).
- Export (via le menu Partager d'Android), import (Strong, Hevy, tes séances, tes charges ou tes pesées en CSV : [docs/import.md](docs/import.md)), sauvegarde chiffrée et suppression complète en un bouton.
- **Mises à jour intégrées** sur Android : l'appli trouve toute seule la nouvelle version (au démarrage et quand tu y reviens) et l'installe avec ton accord ([docs/mises-a-jour.md](docs/mises-a-jour.md)). La page **Nouveautés** des Réglages dit ce qui change à chaque version.
- **Envoyer un retour** depuis les Réglages : ça ouvre ton appli mail avec un message prérempli (version de l'appli, téléphone, langue). Rien n'est envoyé sans toi.

## 🚀 Installer et lancer

Prérequis : [Node.js](https://nodejs.org) 24 ou plus récent.

```sh
npm install
npm run dev
```

Vite affiche deux adresses :

- **Local** (`http://localhost:5173`) pour l'ordinateur ;
- **Network** (par exemple `http://192.168.1.20:5173`) pour le **téléphone**, connecté au même Wi-Fi. Ouvre-la dans Chrome ou Safari.

## 📱 Installer sur Android

**La version publiée** : chaque merge sur `main` publie un APK signé dans les [Releases GitHub](https://github.com/Happy4Game/Trainerr/releases/latest) (workflow **Publier l'APK**). Installe-le une fois ; ensuite l'appli te propose elle-même les nouvelles versions.

**Un APK de test sans rien installer** : le workflow **Android APK** construit aussi un APK de debug à chaque push, dans l'onglet **Actions**, artefact `trainerr-debug-apk`.

### Générer l'APK sur ton ordinateur

1. Installe le **JDK 21** ([Temurin](https://adoptium.net)) et le **SDK Android 36** (via [Android Studio](https://developer.android.com/studio), ou les outils en ligne de commande : voir [docs/android.md](docs/android.md)).
2. Indique où ils sont :

   ```sh
   export JAVA_HOME=~/.local/jdk-21        # dossier du JDK 21
   export ANDROID_HOME=~/Android/Sdk       # dossier du SDK Android
   echo "sdk.dir=$ANDROID_HOME" > android/local.properties
   ```

3. Génère l'APK :

   ```sh
   npm run android:export
   ```

   La commande compile l'appli, la copie dans le projet Android, construit l'APK et le dépose dans **`exports/trainerr-<version>-debug.apk`**.

4. Installe-le sur le téléphone : envoie le fichier (mail, cloud, câble) et ouvre-le en autorisant l'installation depuis cette source, ou, téléphone branché en débogage USB :

   ```sh
   $ANDROID_HOME/platform-tools/adb install -r exports/trainerr-*-debug.apk
   ```

Autres commandes : `npm run android:apk` (APK dans `android/app/build/outputs/apk/debug/`), `npm run android:sync` (met à jour le projet Android après un changement), `npx cap open android` (ouvre Android Studio).

> C'est un APK **de test**, signé avec une clé de debug. Pour le Play Store, il faut une clé de signature personnelle : la marche à suivre est dans [docs/android.md](docs/android.md#version-de-production-play-store).

## 🍎 Construire pour iOS

L'appli se compile aussi pour iPhone, **sans compte Apple Developer payant** (elle n'est pas sur l'App Store). Le workflow **iOS** tourne sur un Mac de GitHub Actions, gratuit pour un dépôt public, à chaque push et pull request. Dans l'onglet **Actions**, il dépose deux artefacts :

- `trainerr-ios-simulator` : l'appli pour le simulateur d'iPhone d'Xcode ;
- `trainerr-ios-unsigned-ipa` : un `.ipa` **non signé**, à signer avant de l'installer sur un iPhone.

Pour l'installer sur ton iPhone avec un compte Apple gratuit (via Xcode sur un Mac, à refaire tous les 7 jours) et voir ce qui diffère d'Android : [docs/ios.md](docs/ios.md). Commandes : `npm run ios:sync` (met à jour le projet iOS), `npx cap open ios` (ouvre Xcode).

## 🧪 Tests et qualité

| Commande                | Ce qu'elle vérifie                                                 |
| ----------------------- | ------------------------------------------------------------------ |
| `npm test`              | Tests unitaires : règles métier, migrations de la base             |
| `npm run test:coverage` | Pareil, avec la couverture (seuil : 90 % des lignes du domaine)    |
| `npm run test:e2e`      | Parcours complets dans un vrai navigateur (Playwright)             |
| `npm run lint`          | Style et erreurs courantes (ESLint, Prettier)                      |
| `npm run typecheck`     | Types TypeScript                                                   |
| `npm run check:i18n`    | Traductions : mêmes clés dans chaque langue, aucune clé inutilisée |
| `npm run check`         | Tout ce qui précède sauf les tests de bout en bout                 |

Playwright peut utiliser un Chromium déjà installé : `CHROMIUM_PATH=/usr/bin/brave npm run test:e2e`. Sinon, `npx playwright install chromium` télécharge le sien.

Un hook Git (Husky) lance le lint, les types, les traductions et les tests avant chaque commit, et la CI GitHub Actions refait tout, tests de bout en bout compris, à chaque pull request.

## 🧱 Comment c'est construit

[Ionic](https://ionicframework.com) + [Vue 3](https://vuejs.org) + [Capacitor](https://capacitorjs.com), TypeScript strict, SQLite sur le téléphone. Les projets natifs sont dans `android/` et `ios/`.

| Dossier                 | Contenu                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/domain/`           | Règles métier en TypeScript pur : progression, planning, stats… Aucune dépendance à Vue, Ionic, SQLite. |
| `src/data/`             | Base SQLite, migrations, catalogue, traductions des consignes.                                          |
| `src/views/`, `src/ui/` | Écrans et composants Vue / Ionic, sans règle métier. Pièces communes listées dans CONTRIBUTING.md.      |
| `src/i18n/`             | Textes de l'interface, un fichier par langue.                                                           |
| `tests/`, `e2e/`        | Tests unitaires (Vitest) et de bout en bout (Playwright).                                               |
| `docs/adr/`             | Les décisions techniques et leurs raisons.                                                              |

Tu codes avec un agent (Claude Code, Codex, Copilot…) ? Ses consignes sont dans [AGENTS.md](AGENTS.md).

Pour aller plus loin : le cahier des charges [SPEC.md](SPEC.md), l'avancement [PROGRESS.md](PROGRESS.md) et les [décisions techniques](docs/adr/).

## 📚 Sources et crédits

Tout ce que l'appli embarque a une licence connue ; la page **Crédits** de l'appli liste chaque ressource, chaque auteur et le texte de chaque licence.

| Ressource                                                                                                | Usage                                                                                  | Licence                                              |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db)                                          | Catalogue : exercices, muscles, consignes                                              | Domaine public (Unlicense)                           |
| [Everkinetic](https://github.com/everkinetic/data)                                                       | Dessins du mouvement (départ et arrivée), échauffement compris                         | CC BY-SA 4.0                                         |
| [Vidralta sur Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Souplesse_exercice_de_bras.png) | Dessins de 4 étirements guidés (détail dans `src/data/catalog/stretching-images.json`) | CC BY 3.0                                            |
| [wger](https://wger.de)                                                                                  | Quelques dessins complémentaires                                                       | CC BY-SA (auteur noté sur chaque fiche)              |
| Dessins IA (Claude)                                                                                      | Machines cardio, sans dessin libre ailleurs                                            | Licence de Trainerr, signalés « Dessiné par une IA » |
| Mascotte, dessin IA (Claude)                                                                             | Décor : félicitations, encouragements, conseil du jour (jamais un geste à imiter)      | Licence de Trainerr, signalée dans les Crédits       |
| [MuscleMapJS](https://github.com/abdofallah/MuscleMapJS)                                                 | Silhouettes des muscles                                                                | MIT                                                  |
| [Lucide](https://lucide.dev)                                                                             | Icônes et logo de l'appli (l'haltère)                                                  | ISC                                                  |
| Ionic, Vue, Capacitor et les autres bibliothèques                                                        | Code de l'appli                                                                        | MIT, ISC, BSD, Apache 2.0                            |

Les règles d'entraînement (fourchettes de reps, volume par muscle, progression, repos, échauffement) s'appuient sur des publications citées dans l'appli (onglet **Bien débuter**) et dans [SPEC.md](SPEC.md). Les consignes traduites sont une traduction automatique, signalée comme telle sur chaque fiche, avec le texte original à la demande.

Les captures d'écran ci-dessus contiennent des dessins Everkinetic (CC BY-SA 4.0).

## 🤝 Contribuer

Les contributions sont les bienvenues : lis [CONTRIBUTING.md](CONTRIBUTING.md) pour l'installation, les règles de code, les tests attendus et le déroulé d'une pull request. Une pull request qui change ce que voit l'utilisateur ajoute une ligne à la page Nouveautés ([src/data/content/changelog.ts](src/data/content/changelog.ts), textes dans `changelog.items` des traductions).

## ⚖️ Licence

Le code de Trainerr est publié sous la licence [PolyForm Noncommercial 1.0.0](LICENSE.md) :

- ✅ tu peux **lire, utiliser, modifier et partager** le code, et faire un fork, pour un usage personnel, l'étude, la recherche, une association ou un établissement d'enseignement ;
- ❌ tu ne peux **pas t'en servir commercialement** : vendre l'appli ou un fork, la publier payante ou avec de la publicité, l'intégrer à un produit ou un service payant ;
- chaque copie doit garder le fichier [LICENSE.md](LICENSE.md) et sa ligne `Required Notice`.

Ce n'est donc pas une licence « open source » au sens de l'OSI, mais un code ouvert à usage non commercial. Pour un usage commercial, contacte l'auteur.

Les ressources tierces gardent leur propre licence (voir [Sources et crédits](#-sources-et-crédits)) : les dessins Everkinetic et wger restent sous CC BY-SA, le catalogue free-exercise-db dans le domaine public.
