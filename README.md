# AppelDirect — Déploiement Netlify

Frontend statique + registre serverless, 100 % sur Netlify (gratuit).

## Structure du projet

```
appeldirect/
├── appel-rural.html          ← application principale
├── manifest.json             ← PWA manifest
├── sw.js                     ← Service Worker
├── package.json              ← dépendance @netlify/blobs
├── netlify.toml              ← configuration Netlify
└── netlify/
    └── functions/
        └── registre.mjs      ← API serverless (register / lookup / unregister)
```

## Déploiement en 4 étapes

### Étape 1 — Créer un dépôt GitHub

Mettez tous ces fichiers dans un repo GitHub (public ou privé).

### Étape 2 — Connecter à Netlify

1. Aller sur [app.netlify.com](https://app.netlify.com)
2. **Add new site → Import an existing project**
3. Choisir **GitHub** → sélectionner votre repo
4. Laisser les paramètres par défaut (Netlify lit `netlify.toml` automatiquement)
5. Cliquer **Deploy site**

### Étape 3 — Activer Netlify Blobs

Netlify Blobs est automatiquement disponible dès que le site est déployé.
Aucune configuration manuelle requise.

### Étape 4 — (Optionnel) Domaine personnalisé

Dans **Site settings → Domain management**, vous pouvez ajouter votre propre domaine.

---

## Fonctionnement de l'API

La fonction `netlify/functions/registre.mjs` répond sur `/api/registre/*` :

| Méthode | URL | Corps | Réponse |
|---------|-----|-------|---------|
| POST | `/api/registre/register` | `{ code, peerId }` | `{ ok, code }` |
| GET | `/api/registre/lookup/1234` | — | `{ peerId }` |
| POST | `/api/registre/unregister` | `{ code }` | `{ ok }` |
| GET | `/api/registre/health` | — | `{ ok, backend }` |

Le stockage utilise **Netlify Blobs** (clé-valeur persistant, gratuit).
Les entrées expirent automatiquement après 4 heures d'inactivité.

---

## Limites du plan gratuit Netlify

| Ressource | Limite gratuite |
|-----------|----------------|
| Bande passante | 100 GB/mois |
| Invocations de fonctions | 125 000/mois |
| Netlify Blobs | 1 GB stockage |

Largement suffisant pour AppelDirect en usage personnel ou communautaire.
