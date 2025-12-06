#!/bin/bash

# Script de téléchargement des datasets
# Usage: ./download-datasets.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="$SCRIPT_DIR/../data"

mkdir -p "$DATA_DIR"
cd "$DATA_DIR"

echo "📥 Téléchargement des datasets"
echo "=============================="
echo ""

# Lexique.org
echo "1️⃣  Téléchargement de Lexique383.tsv..."
if [ -f "Lexique383.tsv" ]; then
    echo "   ✅ Lexique383.tsv déjà présent"
else
    echo "   📡 Téléchargement depuis lexique.org..."
    # URL directe (peut changer, vérifier sur le site)
    wget -O Lexique383.tsv "http://www.lexique.org/databases/Lexique383/Lexique383.tsv" || {
        echo "   ⚠️  Téléchargement automatique échoué"
        echo "   📝 Téléchargement manuel requis :"
        echo "      1. Aller sur http://www.lexique.org/"
        echo "      2. Section 'Téléchargement'"
        echo "      3. Télécharger 'Lexique383.tsv'"
        echo "      4. Placer dans backend/data/"
        echo ""
    }
fi

# WOLF
echo ""
echo "2️⃣  Téléchargement de WOLF (wolf-1.0b4.xml)..."
if [ -f "wolf-1.0b4.xml" ]; then
    echo "   ✅ wolf-1.0b4.xml déjà présent"
else
    echo "   📡 Téléchargement depuis INRIA..."
    wget -O wolf-1.0b4.xml "http://pauillac.inria.fr/~sagot/wolf-1.0b4.xml" || {
        echo "   ⚠️  Téléchargement automatique échoué"
        echo "   📝 Téléchargement manuel requis :"
        echo "      1. Aller sur https://gforge.inria.fr/frs/?group_id=1880"
        echo "      2. Télécharger 'wolf-1.0b4.xml'"
        echo "      3. Placer dans backend/data/"
        echo ""
    }
fi

echo ""
echo "📊 État des fichiers :"
ls -lh "$DATA_DIR" | grep -E '(Lexique383|wolf-)' || echo "   ⚠️  Aucun fichier téléchargé"

echo ""
echo "✅ Script de téléchargement terminé"
echo ""
echo "📝 Prochaines étapes :"
echo "   1. Vérifier que les fichiers sont présents dans backend/data/"
echo "   2. Lancer : npm run import:lexique"
echo "   3. Lancer : npm run import:wolf"
