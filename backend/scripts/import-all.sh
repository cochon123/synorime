#!/bin/bash

# Script d'import complet : télécharger et importer tous les datasets
# Usage: ./import-all.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

echo "🚀 Import complet des datasets"
echo "==============================="
echo ""

# Vérifier que PostgreSQL est accessible
echo "🔍 Vérification de PostgreSQL..."
if [ -z "$DATABASE_URL" ]; then
    source .env 2>/dev/null || true
fi

if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL non définie"
    echo "   Vérifier le fichier .env"
    exit 1
fi

# Tester la connexion
npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1 || {
    echo "❌ Impossible de se connecter à PostgreSQL"
    echo "   Vérifier que la base est démarrée : docker compose ps"
    exit 1
}
echo "   ✅ PostgreSQL accessible"
echo ""

# Télécharger les datasets si nécessaire
echo "📥 Téléchargement des datasets..."
bash scripts/download-datasets.sh

echo ""
echo "================================"
echo ""

# Vérifier que les fichiers sont présents
if [ ! -f "data/Lexique383.tsv" ]; then
    echo "❌ Lexique383.tsv manquant dans data/"
    echo "   Téléchargez-le manuellement depuis http://www.lexique.org/"
    exit 1
fi

if [ ! -f "data/wolf-1.0b4.xml" ]; then
    echo "❌ wolf-1.0b4.xml manquant dans data/"
    echo "   Téléchargez-le manuellement depuis https://gforge.inria.fr/frs/?group_id=1880"
    exit 1
fi

echo "✅ Tous les fichiers sont présents"
echo ""

# Import Lexique
echo "📚 Import de Lexique (peut prendre 5-15 minutes)..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
npx ts-node scripts/import-lexique.ts

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Import WOLF
echo "📖 Import de WOLF (peut prendre 10-20 minutes)..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
npx ts-node scripts/import-wolf.ts

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Optimisation
echo "⚡ Optimisation de la base de données..."
psql "$DATABASE_URL" <<EOF
VACUUM ANALYZE "Mot";
VACUUM ANALYZE "Synset";
VACUUM ANALYZE "MotSynset";
EOF
echo "   ✅ Optimisation terminée"
echo ""

# Statistiques finales
echo "📊 Statistiques finales"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
psql "$DATABASE_URL" <<EOF
SELECT 
  (SELECT COUNT(*) FROM "Mot") as "Nombre de mots",
  (SELECT COUNT(*) FROM "Synset") as "Nombre de synsets",
  (SELECT COUNT(*) FROM "MotSynset") as "Nombre de liaisons";
EOF

echo ""
echo "✅ Import complet terminé avec succès !"
echo ""
echo "🎉 L'application est maintenant prête avec les données complètes !"
echo ""
echo "📍 Prochaines étapes :"
echo "   1. Redémarrer le backend : npm run start:dev"
echo "   2. Tester : curl http://localhost:3000/api/mots/stats"
echo "   3. Ouvrir l'interface : http://localhost:5173"
