#!/bin/bash

# Script de démarrage pour le projet Synonyme & Rime
# Usage: ./start.sh

set -e

echo "🚀 Démarrage de Synonyme & Rime"
echo "================================"
echo ""

# Vérifier si Docker est en cours d'exécution
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker n'est pas en cours d'exécution."
    echo "   Veuillez démarrer Docker ou utiliser 'sudo' pour lancer ce script."
    exit 1
fi

# Démarrer PostgreSQL avec Docker Compose
echo "📦 Démarrage de PostgreSQL..."
docker compose up -d postgres

# Attendre que PostgreSQL soit prêt
echo "⏳ Attente de PostgreSQL..."
sleep 5

# Vérifier si les migrations sont à jour
echo "🔄 Vérification des migrations..."
cd backend
npx prisma migrate deploy > /dev/null 2>&1 || echo "   Migrations déjà à jour"

# Démarrer le backend
echo "🖥️  Démarrage du backend (port 3000)..."
cd backend
npm run start:dev > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
cd ..

# Attendre que le backend soit prêt
echo "⏳ Attente du backend..."
sleep 8

# Démarrer le frontend
echo "🎨 Démarrage du frontend (port 5173)..."
cd frontend
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"
cd ..

echo ""
echo "✅ Application démarrée avec succès !"
echo ""
echo "📍 URLs disponibles :"
echo "   • Frontend : http://localhost:5173"
echo "   • Backend  : http://localhost:3000/api"
echo "   • Prisma Studio : npx prisma studio (depuis backend/)"
echo ""
echo "📝 Logs :"
echo "   • Backend  : tail -f backend.log"
echo "   • Frontend : tail -f frontend.log"
echo ""
echo "🛑 Pour arrêter :"
echo "   ./stop.sh"
echo ""
