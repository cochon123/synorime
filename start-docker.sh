#!/bin/bash

# Script de démarrage rapide avec Docker Compose
# Usage: ./start-docker.sh

set -e

echo "🐳 Démarrage avec Docker Compose"
echo "================================="
echo ""

# Vérifier si Docker est disponible
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker n'est pas en cours d'exécution."
    echo "   Essai avec sudo..."
    USE_SUDO="sudo"
else
    USE_SUDO=""
fi

# Construire les images si nécessaire
echo "🔨 Construction des images Docker..."
$USE_SUDO docker compose build

# Démarrer tous les services
echo "🚀 Démarrage de tous les services..."
$USE_SUDO docker compose up -d

echo ""
echo "⏳ Attente du démarrage des services..."
sleep 10

echo ""
echo "✅ Application démarrée avec Docker !"
echo ""
echo "📍 URLs disponibles :"
echo "   • Frontend : http://localhost:4173"
echo "   • Backend  : http://localhost:3000/api"
echo ""
echo "📊 Vérifier l'état :"
echo "   $USE_SUDO docker compose ps"
echo ""
echo "📝 Voir les logs :"
echo "   $USE_SUDO docker compose logs -f"
echo ""
echo "🛑 Pour arrêter :"
echo "   $USE_SUDO docker compose down"
echo ""
