# Guide de démarrage PostgreSQL pour débutants

## Qu'est-ce que PostgreSQL ?

PostgreSQL est un système de gestion de base de données relationnelle (SGBD) open-source très puissant. Dans ce projet, il stocke :
- Les mots avec leur phonétique
- Les groupes de synonymes (synsets)
- Les relations entre mots et synonymes

## 🐳 Avec Docker (le plus simple)

### Démarrer PostgreSQL

```bash
# Depuis la racine du projet
sudo docker compose up -d postgres
```

Cette commande :
- Télécharge l'image PostgreSQL 16 (première fois seulement)
- Crée un container nommé `synonyme-rime-postgres`
- Démarre PostgreSQL sur le port 5432
- Crée automatiquement la base de données `synonyme_rime`
- Persiste les données dans un volume Docker

### Vérifier que PostgreSQL fonctionne

```bash
# Voir l'état des containers
sudo docker compose ps

# Voir les logs
sudo docker compose logs postgres

# Se connecter à PostgreSQL
sudo docker exec -it synonyme-rime-postgres psql -U postgres -d synonyme_rime
```

### Arrêter PostgreSQL

```bash
sudo docker compose down
```

## 💻 Sans Docker (installation locale)

### Installation sur Ubuntu/Debian

```bash
# Installer PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Démarrer le service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Se connecter
sudo -u postgres psql
```

### Créer la base de données

```sql
-- Dans psql
CREATE DATABASE synonyme_rime;
CREATE USER votre_user WITH PASSWORD 'votre_password';
GRANT ALL PRIVILEGES ON DATABASE synonyme_rime TO votre_user;
\q
```

### Modifier le fichier .env

```env
# backend/.env
DATABASE_URL="postgresql://votre_user:votre_password@localhost:5432/synonyme_rime?schema=public"
```

## 📊 Utiliser Prisma avec PostgreSQL

### Voir la structure de la base

```bash
cd backend
npx prisma studio
```

Cela ouvre une interface graphique dans votre navigateur pour explorer la base.

### Créer les tables

```bash
cd backend
npx prisma migrate dev --name init
```

### Remplir avec les données de démo

```bash
cd backend
npm run seed
```

## 🔍 Commandes PostgreSQL utiles

### Se connecter à la base

```bash
# Avec Docker
sudo docker exec -it synonyme-rime-postgres psql -U postgres -d synonyme_rime

# Sans Docker
psql -U postgres -d synonyme_rime
```

### Commandes SQL de base

```sql
-- Lister les tables
\dt

-- Décrire une table
\d+ "Mot"

-- Compter les mots
SELECT COUNT(*) FROM "Mot";

-- Voir quelques mots
SELECT orthographe, phonetique, "rimeSignature" FROM "Mot" LIMIT 10;

-- Chercher des mots qui riment
SELECT orthographe, "rimeSignature" 
FROM "Mot" 
WHERE "rimeSignature" = 'zur';

-- Quitter
\q
```

## 🆘 Dépannage

### Erreur de connexion

```
Error: Can't reach database server at `localhost:5432`
```

**Solution :**
1. Vérifiez que PostgreSQL est démarré : `sudo docker compose ps`
2. Vérifiez le port : `sudo netstat -plnt | grep 5432`
3. Vérifiez le fichier `.env` dans `backend/`

### Erreur de permissions

```
permission denied for table Mot
```

**Solution avec Docker :**
Les permissions sont automatiquement configurées. Recréez le container :
```bash
sudo docker compose down -v
sudo docker compose up -d postgres
cd backend && npx prisma migrate dev
```

### Base de données corrompue

```bash
# Réinitialiser complètement
cd backend
npx prisma migrate reset

# Recharger les données de démo
npm run seed
```

### Voir les logs des erreurs

```bash
# Backend
tail -f /tmp/backend.log

# PostgreSQL avec Docker
sudo docker compose logs -f postgres
```

## 📁 Où sont stockées les données ?

### Avec Docker
Les données sont dans un volume Docker : `synonyme_rime_postgres_data`

```bash
# Voir les volumes
sudo docker volume ls

# Supprimer le volume (attention : perte de données !)
sudo docker compose down -v
```

### Sans Docker
Dépend de votre installation PostgreSQL, généralement `/var/lib/postgresql/data/`

## 🔐 Sécurité pour la production

**Ne jamais utiliser les credentials par défaut en production !**

1. Créez un mot de passe fort :
```bash
openssl rand -base64 32
```

2. Modifiez `docker-compose.yml` :
```yaml
environment:
  POSTGRES_PASSWORD: votre_mot_de_passe_fort
```

3. Modifiez `backend/.env` :
```env
DATABASE_URL="postgresql://postgres:votre_mot_de_passe_fort@postgres:5432/synonyme_rime?schema=public"
```

## 📚 Ressources

- [Documentation PostgreSQL](https://www.postgresql.org/docs/)
- [Documentation Prisma](https://www.prisma.io/docs/)
- [PostgreSQL Tutorial](https://www.postgresqltutorial.com/)
