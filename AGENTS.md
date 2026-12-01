# AGENTS.md

Consignes pour les agents de code (Claude Code, Codex, Copilot…) qui travaillent sur Trainerr.
Les règles complètes pour les humains sont dans [CONTRIBUTING.md](CONTRIBUTING.md) : ce fichier les résume et ajoute ce qu'un agent doit savoir en plus. En cas de doute, CONTRIBUTING.md fait foi.

## Le projet en deux phrases

Trainerr est une appli de musculation (Ionic 9 + Vue 3 + Capacitor 8, TypeScript strict) pour Android, avec une base SQLite locale.
Tout reste sur le téléphone : il n'y a ni serveur, ni compte, ni appel à une IA.

## Langue et ton

- Code, noms de variables et commentaires : en anglais, comme le code existant.
- Commits, pull requests, docs (`docs/`, README, ADR) et échanges avec l'auteur : en français.
- Textes de l'appli : tutoiement, phrases courtes et concrètes, jamais culpabilisantes.

## Commandes

```sh
npm ci                     # installe tout (hooks Git et moteur SQLite du navigateur compris)
npm run check              # lint + types + traductions + tests unitaires avec couverture + build
npm run test:e2e           # tests de bout en bout (Playwright)
npm run test:e2e -- --repeat-each=2   # avant de pousser : un test e2e doit passer à chaque fois
```

- Chromium déjà installé ailleurs : `CHROMIUM_PATH=/chemin/vers/chromium npm run test:e2e`.
- Le hook Git lance lint, types, traductions et tests à chaque commit : s'il échoue, corrige, ne le contourne jamais (`--no-verify` interdit).
- Le code Java et Kotlin d'`android/` ne se compile qu'avec le SDK Android. Sans lui, dis-le dans la PR : le job « apk » de la CI le vérifie.

## Où est quoi

| Dossier                         | Contenu                                                                     |
| ------------------------------- | --------------------------------------------------------------------------- |
| `src/domain/`                   | Règles métier pures (charges, séances, conseils), sans Vue ni Capacitor     |
| `src/data/repositories/`        | Seul endroit qui lit et écrit la base                                       |
| `src/data/sqlite/migrations.ts` | Schéma de la base, une migration par version                                |
| `src/data/content/`             | Contenus écrits à l'avance : conseils, sources, nouveautés, séances types   |
| `src/views/`, `src/ui/`         | Écrans : affichent et appellent le domaine ou les dépôts, sans règle métier |
| `src/i18n/locales/`             | Tous les textes, en `fr-FR.json` et `en-US.json`                            |
| `android/`                      | Projet Android et plugins maison (Java/Kotlin)                              |
| `tests/`, `e2e/`                | Tests unitaires (Vitest) et de bout en bout (Playwright)                    |
| `docs/adr/`                     | Décisions d'architecture                                                    |

## Tests : règles non négociables

- **Ne modifie jamais un test pour le faire passer au vert** s'il décrit un comportement logique. Un test rouge signale d'abord un bug dans le code : corrige le code. Un test ne change que si le comportement attendu change volontairement (décision de l'auteur), et la PR le dit en clair, avec la raison.
- Ne supprime pas, ne saute pas (`.skip`, `.only`, `test.fixme`) et n'affaiblis pas un test (assertion retirée, délai allongé, valeur attendue recopiée depuis le résultat obtenu).
- **Écris le plus de tests possible** : chaque fonction ajoutée ou modifiée a ses tests, avec les cas normaux, les cas limites (zéro, vide, valeurs extrêmes, passage à minuit) et les cas d'erreur. Chaque bug corrigé reçoit d'abord un test qui le reproduit.
- **Avant de pousser, vérifie que tout fonctionne** : `npm run check` et `npm run test:e2e -- --repeat-each=2` au vert, puis l'écran concerné lancé et regardé (`npm run dev`). Si une vérification n'a pas pu être faite (par exemple le code Android sans SDK), dis-le dans la PR.

## Règles du code

- TypeScript strict : pas de `any`, pas de `as never` pour faire taire le compilateur.
- Une règle qui décide quelque chose va dans `src/domain/`, avec ses tests (au moins 90 % des lignes du domaine couvertes).
- Les tests d'abord : écris le test qui échoue, puis le code.
- Aucun texte en dur : tout passe par `t('…')`, dans les deux langues.
- Le schéma ne change que par une **nouvelle** migration, jamais en modifiant une ancienne, avec un test qui migre une base existante sans perte.
- Lis le code autour avant d'écrire, et suis son style. Les commentaires disent pourquoi, pas quoi.

## Ne pas dupliquer le code

- **Avant d'écrire une fonction, un composant ou un style, cherche s'il existe déjà** (`grep -rn` sur le nom et sur ce qu'il fait, dans `src/domain/`, `src/ui/` et `src/theme/`). S'il existe, réutilise-le ; s'il fait presque la même chose, élargis-le plutôt que d'en écrire un second.
- **Évite au maximum de cloner du code** : pas de copier-coller d'un bloc d'un fichier à l'autre. Dès qu'un bloc sert deux fois, il devient une fonction, un composable ou un composant commun.
- **Préfère les composants génériques réutilisables** : une fenêtre passe par `AppModal`, un réglage on/off par `SettingToggle`, une date par `useDayFormat`, un style répété va dans `src/theme/utilities.css`, pas dans le `<style>` de chaque écran. La liste des pièces communes est dans CONTRIBUTING.md (« Réutilise avant d'écrire ») : tiens-la à jour quand tu en crées une.
- Les composants Ionic sont déclarés une fois dans `src/ui/ionicComponents.ts` : ne les importe pas dans les écrans (sauf pour un `ref` dans le script). Un composant Ionic nouveau s'ajoute à cette liste.
- **Moins de lignes, mêmes fonctionnalités** : un changement ne doit pas faire grossir le code sans raison. Un nouveau fichier reste sous 400 lignes environ ; un gros fichier existant se découpe quand on le modifie beaucoup.
- Nouvelle dépendance : seulement si elle est vraiment utile, version figée, licence MIT, ISC, BSD, Apache 2.0 ou domaine public.

## Vie privée : règles non négociables

- **Les photos ne quittent jamais le téléphone**, ni vers la sauvegarde Google, ni vers Google Photos, ni ailleurs. Elles ne partent que dans un export que l'utilisateur fait lui-même.
- La sauvegarde Google (sauvegarde automatique d'Android) est coupée par défaut. Elle ne contient que la progression (séances, charges, programme), seulement avec l'accord de l'utilisateur, et seulement chiffrée de bout en bout : le développeur n'y a jamais accès. Les règles sont dans `android/app/src/main/res/xml/` : ne les élargis jamais.
- Aucun appel réseau nouveau sans l'accord écrit de l'auteur. Aujourd'hui, le seul est la vérification des mises à jour sur GitHub.
- Pas d'IA dans l'appli : les conseils sont écrits à l'avance, chacun avec sa source dans `src/data/content/sources.ts`.
- Pas de données de santé (poids, mensurations, gênes) dans les journaux, les messages d'erreur ou les exports non demandés.

## Images et contenus

- Jamais d'image sans licence connue, ni d'image faite par une IA. Exceptions décidées par l'auteur, signalées dans l'appli et les Crédits : les dessins des machines cardio et la mascotte.
- Ordre des sources pour les dessins : Everkinetic d'abord. Une autre source seulement si un dessin manque vraiment, et avec l'accord de l'auteur.
- Un conseil santé ou entraînement cite une source officielle ou une étude. Pas de diagnostic : en cas de douleur qui dure, consulter ; douleur à la poitrine avec essoufflement, appeler le 15.

## Accessibilité

- Zones tactiles d'au moins 48 px, jamais la couleur seule, un nom accessible pour chaque bouton-icône.
- Couleurs par les variables du thème, vérifiées en clair et en sombre, et à 360 px de large.
- Animations : 300 ms au plus, et rien quand le téléphone demande moins d'animations.

## Pull requests

- Une branche par sujet, jamais de commit direct sur `main`. Commits au format Conventional Commits (`feat(session): …`).
- **Avant d'ouvrir une PR, envoie un résumé à l'auteur et attends son accord.** Ne fusionne jamais sans son accord explicite : chaque fusion sur `main` publie une version de l'appli.
- Pour tout changement visible : une entrée dans `src/data/content/changelog.ts` (page Nouveautés, en français et en anglais) et des captures dans la PR.
- Si la PR change beaucoup de choses (fonctionnalités, installation, architecture) : mets à jour le README.md dans la même PR, et PROGRESS.md si une fonctionnalité change.
- Un choix structurant (bibliothèque, format de données, architecture) : ajoute un ADR dans `docs/adr/`.

## Pièges connus

- Tests e2e : des appuis se perdent pendant les redessins d'Ionic. Attends un état visible (`expect(...).toBeVisible()`, `expect.poll`, `expect(...).toPass()`) plutôt qu'un délai fixe, et cible par rôle et nom accessible.
- Tests e2e : des sélecteurs visent des noms de classe (`.overview`…). En déplaçant un style vers une classe commune, garde l'ancien nom de classe sur l'élément.
- Un composable (`useI18n`, `useExerciseName`, `useDayFormat`…) s'appelle dans `setup`, jamais dans une fonction appelée plus tard (un clic) : sinon il plante.
- Tests e2e : un texte de la mascotte ne doit pas contenir un texte de l'écran, sinon `getByText` trouve deux éléments.
- Un conteneur qui déborde exprès (les vagues font 200 % de large) : `overflow: clip`, pas `overflow: hidden`, sinon il devient défilable.
