#!/bin/bash

# Script d'arrêt pour le projet Synonyme & Rime
# Usage: ./stop.sh

echo "🛑 Arrêt de Synonyme & Rime"
echo "============================"
echo ""

# Arrêter les processus Node.js (backend et frontend)
echo "🔴 Arrêt du backend et frontend..."
pkill -f "nest start" || echo "   Backend déjà arrêté"
pkill -f "vite" || echo "   Frontend déjà arrêté"

# Arrêter Docker Compose
echo "🔴 Arrêt de PostgreSQL..."
docker compose down > /dev/null 2>&1 || sudo docker compose down > /dev/null 2>&1

echo ""
echo "✅ Application arrêtée"
echo ""
