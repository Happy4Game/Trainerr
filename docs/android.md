# Trainerr sur Android

Trainerr est une appli web (Ionic + Vue) emballée pour Android par [Capacitor](https://capacitorjs.com). Le projet Android natif est dans `android/`.

## Récupérer l'APK sans rien installer

À chaque push sur `main` et à chaque pull request, GitHub Actions construit un APK de test (workflow **Android APK**). Ouvre l'exécution dans l'onglet **Actions** du dépôt, puis télécharge l'artefact `trainerr-debug-apk`.

À chaque push sur `main`, le workflow **Publier l'APK** publie aussi un APK signé dans les **Releases** du dépôt ; l'appli installée le propose ensuite elle-même. Mise en place (clé de signature, secrets GitHub) : [docs/mises-a-jour.md](mises-a-jour.md).

## Construire l'APK soi-même

### Prérequis

| Outil                                 | Version    | Où le trouver                                                                              |
| ------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| Node.js                               | 24 ou plus | [nodejs.org](https://nodejs.org)                                                           |
| JDK                                   | 21         | [Adoptium Temurin](https://adoptium.net) (ou celui fourni avec Android Studio)             |
| SDK Android (plateforme, build-tools) | 36         | [Android Studio](https://developer.android.com/studio), ou les outils en ligne de commande |

Avec les seuls outils en ligne de commande, une fois `cmdline-tools` dézippés dans `~/Android/Sdk/cmdline-tools/latest` :

```sh
export JAVA_HOME=~/.local/jdk-21          # dossier du JDK 21
export ANDROID_HOME=~/Android/Sdk
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"

sdkmanager --licenses                       # lire et accepter la licence du SDK Android
sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
```

### Construire

```sh
npm run android:export   # APK copié dans exports/trainerr-<version>-debug.apk
# ou
npm run android:apk      # APK laissé dans android/app/build/outputs/apk/debug/
```

La commande compile l'appli web, la copie dans le projet Android (`cap sync`) puis construit l'APK de debug :

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## Installer sur un téléphone

1. Sur le téléphone : **Paramètres → À propos → Numéro de build**, toucher 7 fois pour activer les options développeur, puis activer **Débogage USB**.
2. Brancher le téléphone en USB et accepter l'ordinateur.
3. Installer :

   ```sh
   ~/Android/Sdk/platform-tools/adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```

Sans câble : envoie le fichier `app-debug.apk` sur le téléphone (mail, cloud…), ouvre-le et autorise l'installation depuis cette source.

> L'APK de debug sert aux tests. Il est signé avec une clé de debug générée automatiquement : il n'est pas destiné au Play Store.

## Développer avec le téléphone

- `npm run android:sync` après chaque changement du code web, puis relancer l'appli.
- `npx cap open android` ouvre le projet dans Android Studio (logs, débogueur, émulateur).
- Pour inspecter l'appli : sur l'ordinateur, Chrome → `chrome://inspect`, téléphone branché.

## Version de production (Play Store)

Elle demande une **clé de signature** qui t'appartient et ne doit jamais être perdue ni publiée (sans elle, plus de mise à jour possible sur le Play Store) :

1. Créer la clé, une seule fois, et la garder hors du dépôt :

   ```sh
   keytool -genkey -v -keystore ~/trainerr-release.jks -alias trainerr \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Construire un bundle signé depuis Android Studio (**Build → Generate Signed App Bundle**), ou configurer `signingConfigs` dans `android/app/build.gradle` en lisant le mot de passe dans des variables d'environnement.
3. Avant la publication : numéro de version (`versionCode`, `versionName`), fiche Play Store et politique de confidentialité.

## Icône et écran de démarrage

Le logo est l'haltère de [Lucide](https://lucide.dev/license) (ISC) en blanc sur l'indigo du thème. `npm run icons` régénère toutes les tailles Android (icônes classique, ronde, adaptative et monochrome pour Android 13), les écrans de démarrage et le favicon du web. Il faut `rsvg-convert` (paquet `librsvg`) et ImageMagick.

## Bon à savoir

- **Permissions** : Internet (serveur optionnel des défis et conseils, recherche de mises à jour), notifications et alarmes exactes (rappels, notification de séance et fin du repos), installation de paquets (mises à jour, toujours confirmées par Android). Le module SQLite déclare aussi la biométrie, utilisée seulement si on chiffre la base.
- **Données** : la base SQLite native reste dans le stockage privé de l'appli. Une désinstallation l'efface : pense à la sauvegarde Google, à l'export ou à la sauvegarde chiffrée (Réglages → Mes données).
- **Partage de fichiers** (`res/xml/file_paths.xml`) : le FileProvider n'ouvre que trois dossiers, les exports (`cache/exports`), la mise à jour téléchargée (`cache/updates`) et les photos que l'appareil photo prend pour le sélecteur de fichiers (`Pictures` du stockage de l'appli, vidé à chaque lancement).

## Sauvegarde Google

La [sauvegarde automatique d'Android](https://developer.android.com/identity/data/autobackup) copie une fois par jour environ certains fichiers de l'appli dans le Google Drive de l'utilisateur, quand le téléphone charge en Wi-Fi. Trainerr la limite à **un seul fichier**, `files/backup/progression.json` :

- `res/xml/data_extraction_rules.xml` (Android 12 et plus) et `res/xml/backup_rules.xml` (Android 11 et moins) n'incluent que ce fichier. Avec un `<include>`, Android ne sauvegarde rien d'autre, donc jamais la base (photos, pesées, mensurations).
- `disableIfNoEncryptionCapabilities="true"` (Android 12+) et `requireFlags="clientSideEncryption"` (Android 9 à 11) : rien ne part si le téléphone ne peut pas chiffrer de bout en bout (il faut un verrouillage d'écran). Google ne peut pas lire la sauvegarde, le développeur non plus.
- L'appli n'écrit le fichier que si l'utilisateur a dit oui (carte sur Aujourd'hui, interrupteur dans Réglages), et le supprime sinon. Il contient la progression seulement (`exportProgress`) : séances, séries, cardio, charges, planning et réglages, sans photo de plaque, ni pesée, ni gêne. Il est réécrit au lancement et quand l'appli passe en arrière-plan.
- Sur un nouveau téléphone, Android remet le fichier à l'installation ; le questionnaire de départ propose alors de reprendre la progression.
- Limite : 25 Mo par appli. La progression seule pèse quelques centaines de Ko.

Ne jamais élargir ces règles (voir AGENTS.md).

- **Serveur optionnel** : depuis l'appli Android, l'origine est `https://localhost` ; elle fait partie des origines autorisées par défaut du serveur ([server/README.md](../server/README.md)), qui doit être en HTTPS.
