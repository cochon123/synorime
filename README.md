# Synonyme & Rime 🎭

Application web pour trouver des mots qui **riment** et qui sont **synonymes** - parfait pour l'écriture de poèmes !

## 🎯 Fonctionnalités

### Mode Simple
Entrez un mot et trouvez tous les mots qui :
- Riment avec ce mot
- Sont synonymes de ce mot

**Exemple :** "amour" → trouve des mots qui riment avec "amour" ET qui sont des synonymes de "amour"

### Mode Avancé
Entrez deux mots et trouvez tous les mots qui :
- Riment avec le premier mot
- Sont synonymes du second mot

**Exemple :** Rime avec "jour", synonyme de "amour" → trouve des mots comme "toujours" qui riment avec "jour" et sont liés à l'amour

## 🏗️ Architecture

### Backend (NestJS + Prisma + PostgreSQL)
- **NestJS** : Framework backend moderne et structuré
- **Prisma** : ORM pour gérer la base de données PostgreSQL
- **PostgreSQL** : Base de données relationnelle pour stocker le lexique et les synonymes

### Frontend (SvelteKit)
- **Svelte** : Framework JavaScript moderne et réactif
- Interface utilisateur simple et élégante

### Données
- **Lexique.org** : Base de données lexicale française avec phonétique
- **WOLF** (WordNet Libre du Français) : Réseau sémantique de synonymes

## 🚀 Installation et démarrage

### Prérequis
- Node.js 18+ 
- PostgreSQL 16 (ou Docker)
- npm ou yarn

### ⚡ Démarrage rapide (recommandé)

```bash
# Option 1 : Avec Docker Compose (tout automatique)
./start-docker.sh

# Option 2 : Développement local (PostgreSQL avec Docker)
./start.sh

# Pour arrêter
./stop.sh
```

### Option 1 : Avec Docker (complet)

```bash
# Si vous n'avez pas les permissions Docker, utilisez sudo
sudo docker compose up -d

# Attendre que les services démarrent
# Backend : http://localhost:3000
# Frontend : http://localhost:4173
# PostgreSQL : localhost:5432

# Vérifier l'état
sudo docker compose ps

# Voir les logs
sudo docker compose logs -f

# Arrêter
sudo docker compose down
```

### Option 2 : Installation locale

#### 1. Backend

```bash
cd backend

# Installer les dépendances
npm install

# Configurer PostgreSQL
# Créer une base de données nommée "synonyme_rime"
# Vérifier le fichier .env (copier depuis .env.example si nécessaire)

# Générer le client Prisma
npx prisma generate

# Créer les tables de la base de données
npx prisma migrate dev --name init

# Remplir la base avec les données de démonstration
npm run seed

# Démarrer le serveur en mode développement
npm run start:dev
```

Le backend sera disponible sur `http://localhost:3000`

#### 2. Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Vérifier le fichier .env (copier depuis .env.example si nécessaire)
# VITE_API_URL=http://localhost:3000/api

# Démarrer le serveur de développement
npm run dev
```

Le frontend sera disponible sur `http://localhost:5173`

## 📊 Utilisation de la base de données PostgreSQL

### Commandes Prisma utiles

```bash
# Générer le client Prisma après modification du schéma
npx prisma generate

# Créer une migration après modification du schéma
npx prisma migrate dev --name nom_de_la_migration

# Appliquer les migrations en production
npx prisma migrate deploy

# Ouvrir Prisma Studio (interface graphique pour explorer la DB)
npx prisma studio

# Réinitialiser la base de données
npx prisma migrate reset

# Remplir la base avec les données de démonstration
npm run seed
```

### Se connecter à PostgreSQL directement

```bash
# Avec Docker
docker exec -it synonyme-rime-postgres psql -U postgres -d synonyme_rime

# Localement (si PostgreSQL installé)
psql -U postgres -d synonyme_rime

# Commandes SQL utiles
\dt          # Lister les tables
\d+ Mot      # Décrire la table Mot
SELECT COUNT(*) FROM "Mot";  # Compter les mots
```

## 🧪 Tester l'API

### Endpoints disponibles

```bash
# Statistiques de la base
curl http://localhost:3000/api/mots/stats

# Rechercher un mot
curl http://localhost:3000/api/mots/recherche?mot=amour

# Trouver les rimes d'un mot
curl http://localhost:3000/api/mots/rimes?mot=amour

# Trouver les synonymes d'un mot
curl http://localhost:3000/api/mots/synonymes?mot=amour

# Mode simple : mots qui riment ET sont synonymes
curl http://localhost:3000/api/mots/rime-synonyme?mot=amour

# Mode avancé : mots qui riment avec A et sont synonymes de B
curl "http://localhost:3000/api/mots/rime-synonyme?motRime=jour&motSynonyme=amour"
```

## 📦 Déploiement sur Hostinger

### Préparer les images Docker

```bash
# Build des images
docker-compose build

# Tester localement
docker-compose up
```

### Déployer sur Hostinger

1. **Créer un VPS sur Hostinger** avec Docker installé

2. **Transférer les fichiers**
```bash
# Via Git (recommandé)
ssh user@votre-serveur
git clone <votre-repo>
cd Synonyme_rime
```

3. **Configurer les variables d'environnement**
```bash
# Modifier backend/.env
DATABASE_URL="postgresql://postgres:VOTRE_MOT_DE_PASSE@postgres:5432/synonyme_rime?schema=public"
PORT=3000

# Modifier frontend/.env
VITE_API_URL=https://votre-domaine.com/api
```

4. **Lancer avec Docker Compose**
```bash
docker-compose up -d
```

5. **Configurer un proxy reverse (Nginx)**
```nginx
# /etc/nginx/sites-available/synonyme-rime
server {
    listen 80;
    server_name votre-domaine.com;

    location / {
        proxy_pass http://localhost:4173;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://localhost:3000/api;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

6. **Obtenir un certificat SSL avec Let's Encrypt**
```bash
sudo certbot --nginx -d votre-domaine.com
```

## 🔧 Configuration PostgreSQL

### Variables d'environnement importantes

```env
# Dans backend/.env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"

# Format complet
# postgresql://[utilisateur]:[mot_de_passe]@[hôte]:[port]/[nom_base]?schema=public

# Exemple local
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/synonyme_rime?schema=public"

# Exemple Docker
DATABASE_URL="postgresql://postgres:postgres@postgres:5432/synonyme_rime?schema=public"

# Exemple production
DATABASE_URL="postgresql://prod_user:secure_password@db.example.com:5432/synonyme_rime?schema=public"
```

## 📚 Structure du projet

```
Synonyme_rime/
├── backend/                 # API NestJS
│   ├── src/
│   │   ├── main.ts         # Point d'entrée
│   │   ├── app.module.ts
│   │   ├── prisma/         # Service Prisma
│   │   └── mots/           # Module de recherche
│   ├── prisma/
│   │   ├── schema.prisma   # Schéma de la base
│   │   └── seed.ts         # Données de démonstration
│   ├── Dockerfile
│   └── package.json
├── frontend/               # Interface Svelte
│   ├── src/
│   │   └── routes/
│   │       └── +page.svelte
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml      # Orchestration Docker
```

## 🎨 Algorithme de rime

L'algorithme utilise la phonétique pour détecter les rimes :

1. **Extraction de la phonétique** : Utilise les données de Lexique.org (transcription phonétique)
2. **Calcul de la signature de rime** : Prend le suffixe phonétique (derniers phonèmes)
3. **Comparaison** : Deux mots riment s'ils ont la même signature de rime

Exemple : "amour" → phonétique "amuR" → signature "uR"

## 📝 Données de démonstration

Le script de seed (`prisma/seed.ts`) contient :
- ~45 mots avec leur phonétique
- 10 synsets (groupes de synonymes)
- Familles de rimes : -our, -ie, -eur, -eau, -ière, etc.

Pour charger de vraies données complètes, voir les sections suivantes.

## 🔜 Améliorations futures

- [ ] Importer le lexique complet de Lexique.org (~140k mots)
- [ ] Intégrer WOLF complet (~59k synsets)
- [ ] Ajouter filtres avancés (catégorie grammaticale, nombre de syllabes)
- [ ] Historique des recherches
- [ ] Export des résultats (TXT, JSON)
- [ ] API publique avec authentification
- [ ] Support multilingue

## 📄 Licences

- **Lexique.org** : Données libres pour la recherche
- **WOLF** : Licence CeCILL-C (compatible LGPL)
- **Code** : MIT

## 🤝 Contribution

Les contributions sont bienvenues ! N'hésitez pas à ouvrir une issue ou une pull request.

## 📧 Contact

Pour toute question ou suggestion, ouvrez une issue sur GitHub.

---

Fait avec ❤️ pour les poètes et amateurs de mots
