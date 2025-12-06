# Guide de déploiement sur Hostinger

Ce guide vous accompagne étape par étape pour déployer l'application Synonyme & Rime sur un VPS Hostinger.

## 📋 Prérequis

- Un compte Hostinger avec un VPS
- Accès SSH au VPS
- Un nom de domaine (optionnel mais recommandé)

## 🚀 Étape 1 : Commander et configurer le VPS

### Sur Hostinger

1. Connectez-vous à [Hostinger](https://www.hostinger.fr)
2. Allez dans **VPS** → **Ajouter un VPS**
3. Choisissez un plan (le plan KVM 2 est suffisant pour commencer)
4. Sélectionnez **Ubuntu 22.04** comme système d'exploitation
5. Configurez le nom d'hôte et le mot de passe root

### Première connexion SSH

```bash
# Remplacez par votre IP VPS
ssh root@VOTRE_IP_VPS

# À la première connexion, acceptez la clé
yes
```

## 🔧 Étape 2 : Installer les dépendances

### Mettre à jour le système

```bash
apt update && apt upgrade -y
```

### Installer Docker

```bash
# Installer Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Vérifier l'installation
docker --version
docker compose version
```

### Installer Node.js (pour les builds locaux si nécessaire)

```bash
# Installer Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Vérifier
node --version
npm --version
```

### Installer Git

```bash
apt install -y git
```

## 📦 Étape 3 : Déployer l'application

### Cloner le projet

```bash
# Créer un répertoire pour les applications
mkdir -p /var/www
cd /var/www

# Cloner votre repository
git clone https://github.com/votre-username/Synonyme_rime.git
cd Synonyme_rime
```

### Configurer les variables d'environnement

```bash
# Backend
cd backend
cp .env.example .env
nano .env
```

Modifiez les valeurs :
```env
DATABASE_URL="postgresql://postgres:VOTRE_MOT_DE_PASSE_SECURISE@postgres:5432/synonyme_rime?schema=public"
PORT=3000
NODE_ENV=production
```

```bash
# Frontend
cd ../frontend
cp .env.example .env
nano .env
```

Modifiez :
```env
# Si vous avez un domaine
VITE_API_URL=https://votre-domaine.com/api

# Sinon, utilisez l'IP
VITE_API_URL=http://VOTRE_IP_VPS:3000/api
```

### Construire et démarrer avec Docker

```bash
cd /var/www/Synonyme_rime

# Construire les images
docker compose build

# Démarrer tous les services
docker compose up -d

# Vérifier que tout fonctionne
docker compose ps
docker compose logs
```

### Initialiser la base de données

```bash
# Attendre que PostgreSQL soit prêt (30 secondes)
sleep 30

# Accéder au container backend
docker compose exec backend sh

# Dans le container
npx prisma migrate deploy
npm run seed
exit
```

## 🌐 Étape 4 : Configurer Nginx (reverse proxy)

### Installer Nginx

```bash
apt install -y nginx
```

### Créer la configuration

```bash
nano /etc/nginx/sites-available/synonyme-rime
```

Contenu :
```nginx
server {
    listen 80;
    server_name votre-domaine.com www.votre-domaine.com;

    # Frontend
    location / {
        proxy_pass http://localhost:4173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3000/api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Activer le site

```bash
# Créer le lien symbolique
ln -s /etc/nginx/sites-available/synonyme-rime /etc/nginx/sites-enabled/

# Tester la configuration
nginx -t

# Redémarrer Nginx
systemctl restart nginx
systemctl enable nginx
```

## 🔒 Étape 5 : Configurer HTTPS avec Let's Encrypt

### Installer Certbot

```bash
apt install -y certbot python3-certbot-nginx
```

### Obtenir un certificat SSL

```bash
# Remplacez par votre domaine
certbot --nginx -d votre-domaine.com -d www.votre-domaine.com

# Suivez les instructions
# Choisissez l'option pour rediriger HTTP vers HTTPS
```

### Renouvellement automatique

```bash
# Tester le renouvellement
certbot renew --dry-run

# Le renouvellement est automatique avec un cron job
```

## 🔥 Étape 6 : Configurer le pare-feu

```bash
# Installer UFW (Uncomplicated Firewall)
apt install -y ufw

# Autoriser les connexions nécessaires
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS

# Activer le pare-feu
ufw enable

# Vérifier
ufw status
```

## 🔄 Étape 7 : Automatiser le démarrage

### Créer un service systemd

```bash
nano /etc/systemd/system/synonyme-rime.service
```

Contenu :
```ini
[Unit]
Description=Synonyme & Rime Application
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/var/www/Synonyme_rime
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

### Activer le service

```bash
systemctl daemon-reload
systemctl enable synonyme-rime
systemctl start synonyme-rime
```

## 📊 Étape 8 : Monitoring et logs

### Voir les logs

```bash
# Tous les services
docker compose logs -f

# Seulement le backend
docker compose logs -f backend

# Seulement PostgreSQL
docker compose logs -f postgres

# Nginx
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Vérifier l'état

```bash
# Docker containers
docker compose ps

# Services système
systemctl status nginx
systemctl status synonyme-rime

# Utilisation des ressources
docker stats
```

## 🔄 Mise à jour de l'application

```bash
cd /var/www/Synonyme_rime

# Récupérer les dernières modifications
git pull

# Reconstruire et redémarrer
docker compose down
docker compose build
docker compose up -d

# Appliquer les migrations si nécessaire
docker compose exec backend npx prisma migrate deploy
```

## 🆘 Dépannage

### L'application ne démarre pas

```bash
# Vérifier les logs
docker compose logs

# Vérifier que tous les containers sont up
docker compose ps

# Redémarrer
docker compose restart
```

### Problème de connexion à la base de données

```bash
# Vérifier que PostgreSQL est accessible
docker compose exec postgres psql -U postgres -d synonyme_rime -c "SELECT 1;"

# Réinitialiser PostgreSQL
docker compose down postgres
docker compose up -d postgres
sleep 30
docker compose exec backend npx prisma migrate deploy
```

### Nginx retourne 502 Bad Gateway

```bash
# Vérifier que les services sont démarrés
docker compose ps

# Vérifier les ports
netstat -tlnp | grep -E '3000|4173'

# Vérifier la configuration Nginx
nginx -t
```

### Erreur de certificat SSL

```bash
# Renouveler le certificat
certbot renew --force-renewal

# Redémarrer Nginx
systemctl restart nginx
```

## 🔐 Sécurité

### Changer les mots de passe par défaut

```bash
# Générer un mot de passe fort
openssl rand -base64 32

# Modifier backend/.env
nano backend/.env
# Changez POSTGRES_PASSWORD

# Modifier docker-compose.yml
nano docker-compose.yml
# Changez POSTGRES_PASSWORD dans la section postgres
```

### Configurer des sauvegardes

```bash
# Créer un script de backup
nano /usr/local/bin/backup-synonyme-rime.sh
```

Contenu :
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/synonyme-rime"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Sauvegarder la base de données
docker compose exec -T postgres pg_dump -U postgres synonyme_rime | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Nettoyer les vieux backups (garder 7 jours)
find $BACKUP_DIR -name "db_*.sql.gz" -mtime +7 -delete

echo "Backup créé: $BACKUP_DIR/db_$DATE.sql.gz"
```

```bash
# Rendre exécutable
chmod +x /usr/local/bin/backup-synonyme-rime.sh

# Ajouter au crontab (tous les jours à 2h du matin)
crontab -e
# Ajouter la ligne :
0 2 * * * /usr/local/bin/backup-synonyme-rime.sh
```

## ✅ Checklist finale

- [ ] VPS commandé et accessible via SSH
- [ ] Docker installé et fonctionnel
- [ ] Application clonée et configurée
- [ ] Base de données initialisée et seedée
- [ ] Nginx configuré et fonctionnel
- [ ] SSL/HTTPS activé (si domaine)
- [ ] Pare-feu configuré
- [ ] Service systemd activé
- [ ] Sauvegardes automatiques configurées
- [ ] Monitoring en place

## 📚 Ressources

- [Documentation Hostinger VPS](https://www.hostinger.fr/tutoriels/vps)
- [Docker Documentation](https://docs.docker.com/)
- [Nginx Documentation](https://nginx.org/en/docs/)
- [Let's Encrypt](https://letsencrypt.org/getting-started/)

---

Pour toute question, consultez les logs ou contactez le support Hostinger.
