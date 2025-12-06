#!/bin/bash

# Script de test de l'API Synonyme & Rime
# Usage: ./test-api.sh

API_URL="http://localhost:3000/api"

echo "🧪 Test de l'API Synonyme & Rime"
echo "================================"
echo ""

# Fonction pour tester un endpoint
test_endpoint() {
    local name=$1
    local url=$2
    
    echo "📍 Test: $name"
    echo "   URL: $url"
    
    response=$(curl -s -w "\n%{http_code}" "$url")
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" -eq 200 ]; then
        echo "   ✅ Status: $http_code"
        echo "   📄 Réponse:"
        echo "$body" | python3 -m json.tool 2>/dev/null | head -20
        if [ $(echo "$body" | wc -l) -gt 20 ]; then
            echo "   ... (tronqué)"
        fi
    else
        echo "   ❌ Status: $http_code"
        echo "   📄 Erreur: $body"
    fi
    echo ""
}

# Test 1: Statistiques
test_endpoint "Statistiques" "$API_URL/mots/stats"

# Test 2: Recherche d'un mot
test_endpoint "Recherche du mot 'jour'" "$API_URL/mots/recherche?mot=jour"

# Test 3: Rimes d'un mot
test_endpoint "Mots qui riment avec 'jour'" "$API_URL/mots/rimes?mot=jour"

# Test 4: Synonymes d'un mot
test_endpoint "Synonymes de 'bonheur'" "$API_URL/mots/synonymes?mot=bonheur"

# Test 5: Mode simple - rimes ET synonymes
test_endpoint "Rimes ET synonymes de 'peur'" "$API_URL/mots/rime-synonyme?mot=peur"

# Test 6: Mode avancé - rimes avec A, synonymes de B
test_endpoint "Rimes avec 'fleur', synonymes de 'peur'" "$API_URL/mots/rime-synonyme?motRime=fleur&motSynonyme=peur"

# Test 7: Mot qui n'existe pas
test_endpoint "Mot inexistant" "$API_URL/mots/recherche?mot=abracadabra"

echo "✅ Tests terminés"
echo ""
echo "💡 Pour tester dans le navigateur:"
echo "   Frontend : http://localhost:5173"
echo "   Backend  : http://localhost:3000/api"
