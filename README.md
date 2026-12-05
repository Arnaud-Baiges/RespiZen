<p align="center">
  <img src="icons/icon-192.png" alt="RespiZen Icon" width="110" height="110" style="border-radius: 24px;" />
</p>

<h1 align="center">RespiZen</h1>

<p align="center">
  <strong>Application PWA de cohérence cardiaque &amp; relaxation pour iPhone, Android et ordinateur</strong><br/>
  Animations zen fluides (60 ips) · Cloches tibétaines synthétisées en temps réel · 100 % hors ligne
</p>

---

## ✨ Fonctionnalités

- **Programmes de cohérence cardiaque** :
  - **Tension & Détente (`4s / 6s`)** : expiration allongée pour stimuler le système parasympathique et favoriser la baisse de la tension artérielle.
  - **Équilibre 365 (`5s / 5s`)** : cohérence cardiaque classique (6 respirations par minute) avec suivi de l'objectif quotidien **3 séances / jour**.
  - **Calme Profond (`4s / 7s / 8s`)** : apaisement profond du système nerveux.
  - **Énergie Douce (`6s / 4s`)** : vitalité calme et clarté mentale.
  - **Personnalisé** : réglage libre de l'inspiration, de la rétention et de l'expiration.
- **Sonorités zen synthétisées en temps réel (Web Audio API)** :
  - **Cloche Tibétaine**, **Bol Chantant**, **Carillon Zen** ou mode **Silencieux**.
  - Synthèse additive d'harmoniques avec battements acoustiques subtils (aucun fichier audio externe requis).
  - Note montante à l'inspiration, note plus grave et apaisante à l'expiration, et accord harmonique en fin de séance.
- **3 animations visuelles fluides (Canvas Retina 60 ips)** :
  - **Bulle Zen** (perle lumineuse type RespiRelax avec vague fluide)
  - **Lotus Sacré** (pétales translucides qui s'ouvrent et se referment au rythme du souffle)
  - **Halo Solaire** (anneaux d'aurore concentriques et particules orbitales)
- **4 ambiances lumineuses** : *Océan Calme*, *Aube Dorée*, *Forêt de Jade* et *Nuit Étoilée*.
- **Expérience native sur iPhone (PWA)** :
  - Installation plein écran sans compte Apple.
  - Fonctionnement **100 % hors ligne** grâce au Service Worker (`sw.js`).
  - Maintien de l'écran allumé pendant la séance (Screen Wake Lock API).

---

## 📱 Installer sur iPhone (sans compte Apple)

1. Ouvrez l'URL GitHub Pages de l'application dans **Safari**.
2. Appuyez sur le bouton **Partager** (carré avec flèche vers le haut).
3. Sélectionnez **« Sur l'écran d'accueil »** puis appuyez sur **Ajouter**.
4. Lancez **RespiZen** directement depuis votre écran d'accueil (plein écran et hors ligne).

---

## 🚀 Déployer sur GitHub Pages

1. Importez tous les fichiers de ce dépôt sur GitHub (branche `main`).
2. Allez dans **Settings → Pages**.
3. Sous **Build and deployment → Branch**, sélectionnez **`main`** et **`/ (root)`**, puis cliquez sur **Save**.
4. Votre application sera accessible en HTTPS à l'adresse :
   `https://<votre-pseudo>.github.io/<nom-du-depot>/`

---

## 💻 Tester en local

Aucune installation ni étape de build n'est nécessaire :

```bash
python3 -m http.server 8080
```

Ouvrez ensuite `http://localhost:8080` dans votre navigateur.

---

## 📂 Structure du projet

```text
RespiZen-PWA/
├── index.html            # Interface principale et feuille de réglages
├── styles.css            # Design iOS en verre dépoli et gestion des safe-areas
├── app.js                # Moteur de cohérence cardiaque, persistance et Wake Lock
├── audio.js              # Synthétiseur Web Audio API (cloches tibétaines & bols chantants)
├── animations.js         # Rendu Canvas 60 ips (Bulle Zen, Lotus Sacré, Halo Solaire)
├── manifest.webmanifest  # Métadonnées PWA (plein écran, icônes, thème)
├── sw.js                 # Service Worker pour le mode 100 % hors ligne
└── icons/                # Icônes fleur de lotus (180px, 192px, 512px, favicon)
```

---

## 📄 Licence & Copyright

© 2026 RespiZen · Tous droits réservés.
