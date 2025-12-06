# Guide : Importer les données complètes

Ce guide explique comment passer des 45 mots de démonstration à une base complète avec Lexique.org et WOLF.

## 📦 Étape 1 : Obtenir les données

### Lexique.org

1. **Télécharger la base**
   - Aller sur http://www.lexique.org/
   - Section "Téléchargement"
   - Fichier recommandé : `Lexique383.tsv` (version 3.83)
   - Format : TSV (Tab-Separated Values)

2. **Structure du fichier**
   ```
   ortho    phon    lemme    cgram    genre    nombre    freqlemfilms2    freqlemlivres    nbhomogr    nbhomoph    ...
   ```

   Colonnes importantes :
   - `ortho` : Forme orthographique (ex: "amour")
   - `phon` : Transcription phonétique (ex: "amuR")
   - `cgram` : Catégorie grammaticale (NOM, VER, ADJ, etc.)
   - `nbsyll` : Nombre de syllabes
   - `freqlemfilms2` : Fréquence dans les films
   - `freqlemlivres` : Fréquence dans les livres

3. **Placer le fichier**
   ```bash
   mkdir -p backend/data
   # Copier Lexique383.tsv dans backend/data/
   ```

### WOLF (Wordnet Libre du Français)

1. **Télécharger WOLF**
   - URL : https://almanach.inria.fr/software_and_resources/WOLF-en.html
   - Version recommandée : 1.0b4
   - Format : XML WordNet ou format texte

2. **Alternative : Open Multilingual WordNet**
   - URL : http://compling.hss.ntu.edu.sg/omw/
   - Français (fra) disponible
   - Format : SQLite ou TAB

3. **Placer le fichier**
   ```bash
   # Exemple pour wolf-1.0b4.xml
   cp wolf-1.0b4.xml backend/data/
   ```

## 🔧 Étape 2 : Script d'import Lexique complet

Créer `backend/prisma/import-lexique.ts` :

```typescript
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

// Calculer la signature de rime depuis la phonétique
function calculerRimeSignature(phon: string): string {
  const phonClean = phon
    .replace(/[0-9@~]/g, '') // Enlever accents et numéros
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase();
  
  // Derniers 2-3 phonèmes = signature de rime
  return phonClean.slice(-3) || phonClean;
}

// Normaliser la catégorie grammaticale
function normaliserCategorie(cgram: string): string {
  const mapping: Record<string, string> = {
    'NOM': 'NOM',
    'VER': 'VER',
    'ADJ': 'ADJ',
    'ADV': 'ADV',
    'ART': 'ART',
    'PRO': 'PRO',
    'PRE': 'PRE',
    'CON': 'CON',
    'ONO': 'ONO',
    'AUX': 'VER',
  };
  return mapping[cgram] || 'AUT';
}

async function importerLexique() {
  console.log('🚀 Import du Lexique complet...\n');

  const lexiquePath = path.join(__dirname, '../data/Lexique383.tsv');
  
  if (!fs.existsSync(lexiquePath)) {
    console.error(`❌ Fichier non trouvé : ${lexiquePath}`);
    console.error('   Téléchargez Lexique383.tsv depuis http://www.lexique.org/');
    process.exit(1);
  }

  console.log('📖 Lecture du fichier...');
  const content = fs.readFileSync(lexiquePath, 'utf-8');
  const lines = content.split('\n');
  const headers = lines[0].split('\t');

  console.log(`   ${lines.length - 1} lignes à traiter\n`);

  // Trouver les indices des colonnes
  const idxOrtho = headers.indexOf('ortho');
  const idxPhon = headers.indexOf('phon');
  const idxCgram = headers.indexOf('cgram');
  const idxNbsyll = headers.indexOf('nbsyll');
  const idxFreqFilms = headers.indexOf('freqlemfilms2');
  const idxFreqLivres = headers.indexOf('freqlemlivres');

  console.log('🧹 Nettoyage de la base...');
  await prisma.mot.deleteMany();
  console.log('   ✅ Base nettoyée\n');

  console.log('📝 Insertion des mots...');
  let count = 0;
  let skipped = 0;
  const batchSize = 1000;
  let batch: any[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cols = line.split('\t');
    
    const ortho = cols[idxOrtho]?.toLowerCase();
    const phon = cols[idxPhon];
    const cgram = cols[idxCgram];
    const nbsyll = parseInt(cols[idxNbsyll]) || 1;
    const freqFilms = parseFloat(cols[idxFreqFilms]) || 0;
    const freqLivres = parseFloat(cols[idxFreqLivres]) || 0;

    // Filtres de qualité
    if (!ortho || !phon || ortho.length < 2) {
      skipped++;
      continue;
    }

    // Filtrer les mots très rares (optionnel)
    // const freqTotale = freqFilms + freqLivres;
    // if (freqTotale < 0.01) continue;

    const rimeSignature = calculerRimeSignature(phon);
    const categorie = normaliserCategorie(cgram);
    const frequence = freqFilms + freqLivres;

    batch.push({
      orthographe: ortho,
      phonetique: phon,
      rimeSignature,
      nbSyllabes: nbsyll,
      categorie,
      frequence,
    });

    // Insertion par batch
    if (batch.length >= batchSize) {
      await prisma.mot.createMany({
        data: batch,
        skipDuplicates: true,
      });
      count += batch.length;
      batch = [];
      
      // Progression
      if (count % 10000 === 0) {
        console.log(`   ${count} mots insérés...`);
      }
    }
  }

  // Insérer le reste
  if (batch.length > 0) {
    await prisma.mot.createMany({
      data: batch,
      skipDuplicates: true,
    });
    count += batch.length;
  }

  console.log(`\n✅ Import terminé :`);
  console.log(`   • ${count} mots insérés`);
  console.log(`   • ${skipped} lignes ignorées\n`);

  // Statistiques
  const stats = await prisma.$queryRaw<Array<{ rimeSignature: string; _count: number }>>`
    SELECT "rimeSignature", COUNT(*)::int as "_count"
    FROM "Mot"
    GROUP BY "rimeSignature"
    ORDER BY "_count" DESC
    LIMIT 10
  `;

  console.log('📊 Top 10 des signatures de rime :');
  for (const rime of stats) {
    console.log(`   • "${rime.rimeSignature}" : ${rime._count} mots`);
  }
}

importerLexique()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

### Lancer l'import

```bash
cd backend
npm run build  # ou tsc si nécessaire
npx ts-node prisma/import-lexique.ts
```

**Durée estimée** : 5-10 minutes pour ~140 000 mots

## 🔧 Étape 3 : Script d'import WOLF complet

Créer `backend/prisma/import-wolf.ts` :

```typescript
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { XMLParser } from 'fast-xml-parser';

const prisma = new PrismaClient();

async function importerWOLF() {
  console.log('🚀 Import de WOLF (WordNet)...\n');

  const wolfPath = path.join(__dirname, '../data/wolf-1.0b4.xml');
  
  if (!fs.existsSync(wolfPath)) {
    console.error(`❌ Fichier non trouvé : ${wolfPath}`);
    console.error('   Téléchargez WOLF depuis https://almanach.inria.fr/...');
    process.exit(1);
  }

  console.log('📖 Parsing XML...');
  const xmlContent = fs.readFileSync(wolfPath, 'utf-8');
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
  });
  const data = parser.parse(xmlContent);

  console.log('🧹 Nettoyage de la base...');
  await prisma.motSynset.deleteMany();
  await prisma.synset.deleteMany();
  console.log('   ✅ Base nettoyée\n');

  console.log('📝 Insertion des synsets...');
  let countSynsets = 0;
  let countLiaisons = 0;

  // Structure typique de WOLF
  const synsets = data?.WN_LMF?.Lexicon?.Synset || [];

  for (const synset of synsets) {
    const synsetId = synset['@_id'];
    const definition = synset.Definition?.[0]?.['@_gloss'] || '';
    
    // Créer le synset
    const synsetCreated = await prisma.synset.create({
      data: {
        synsetId,
        definition,
      },
    });
    countSynsets++;

    // Récupérer les membres (literal)
    const literals = Array.isArray(synset.Literal)
      ? synset.Literal
      : synset.Literal
      ? [synset.Literal]
      : [];

    for (const literal of literals) {
      const mot = literal['@_writtenForm']?.toLowerCase();
      if (!mot) continue;

      try {
        await prisma.motSynset.create({
          data: {
            mot,
            synsetId: synsetCreated.id,
          },
        });
        countLiaisons++;
      } catch (e) {
        // Duplicate ou erreur, ignorer
      }
    }

    if (countSynsets % 1000 === 0) {
      console.log(`   ${countSynsets} synsets insérés...`);
    }
  }

  console.log(`\n✅ Import terminé :`);
  console.log(`   • ${countSynsets} synsets insérés`);
  console.log(`   • ${countLiaisons} liaisons mot-synset créées\n`);
}

importerWOLF()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

### Installer la dépendance

```bash
cd backend
npm install fast-xml-parser
```

### Lancer l'import

```bash
npx ts-node prisma/import-wolf.ts
```

**Durée estimée** : 10-20 minutes pour ~59 000 synsets

## 🎯 Étape 4 : Optimisation de la base

Après l'import complet, optimiser PostgreSQL :

```sql
-- Se connecter à la base
psql -U postgres -d synonyme_rime

-- Analyser et optimiser
VACUUM ANALYZE "Mot";
VACUUM ANALYZE "Synset";
VACUUM ANALYZE "MotSynset";

-- Créer des index supplémentaires si nécessaire
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_mot_frequence 
  ON "Mot" (frequence DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_mot_categorie 
  ON "Mot" (categorie);

-- Quitter
\q
```

## 📊 Résultats attendus

Après import complet :

- **Lexique** : ~140 000 mots français
- **WOLF** : ~59 000 synsets (groupes de synonymes)
- **Liaisons** : ~117 000 relations mot-synset
- **Taille DB** : ~500 MB - 1 GB

## ⚡ Performance

### Avant optimisation

- Recherche simple : 100-200ms
- Recherche avec intersection : 200-500ms

### Après optimisation

- Index sur colonnes clés
- Cache Prisma
- Requêtes optimisées
- Résultat : 20-50ms

## 🔍 Vérification

```bash
# Compter les mots
curl http://localhost:3000/api/mots/stats

# Devrait retourner
{
  "nombreMots": 140000,
  "nombreSynsets": 59000,
  "nombreLiaisons": 117000
}
```

## 🚨 Problèmes courants

### Mémoire insuffisante

```bash
# Augmenter la mémoire Node.js
NODE_OPTIONS="--max-old-space-size=4096" npx ts-node prisma/import-lexique.ts
```

### Timeout PostgreSQL

```bash
# Modifier postgresql.conf
statement_timeout = 600000  # 10 minutes
```

### Import trop lent

- Utiliser des transactions par batch
- Désactiver temporairement les index
- Utiliser `COPY` PostgreSQL au lieu d'INSERT

## 📝 Script d'import automatique

Créer `backend/scripts/import-all.sh` :

```bash
#!/bin/bash
set -e

echo "🚀 Import complet des données"
echo "=============================="
echo ""

# Vérifier les fichiers
if [ ! -f "data/Lexique383.tsv" ]; then
    echo "❌ Lexique383.tsv manquant dans data/"
    exit 1
fi

if [ ! -f "data/wolf-1.0b4.xml" ]; then
    echo "❌ wolf-1.0b4.xml manquant dans data/"
    exit 1
fi

# Import Lexique
echo "📚 Import de Lexique..."
npx ts-node prisma/import-lexique.ts

# Import WOLF
echo "📖 Import de WOLF..."
npx ts-node prisma/import-wolf.ts

# Optimisation
echo "⚡ Optimisation de la base..."
psql $DATABASE_URL -c "VACUUM ANALYZE \"Mot\";"
psql $DATABASE_URL -c "VACUUM ANALYZE \"Synset\";"
psql $DATABASE_URL -c "VACUUM ANALYZE \"MotSynset\";"

echo ""
echo "✅ Import terminé !"
echo ""
echo "📊 Statistiques :"
psql $DATABASE_URL -c "SELECT 
  (SELECT COUNT(*) FROM \"Mot\") as mots,
  (SELECT COUNT(*) FROM \"Synset\") as synsets,
  (SELECT COUNT(*) FROM \"MotSynset\") as liaisons;"
```

```bash
chmod +x backend/scripts/import-all.sh
./backend/scripts/import-all.sh
```

## 🎉 Conclusion

Une fois les données complètes importées :

1. ✅ Redémarrer le backend
2. ✅ Tester avec des mots courants
3. ✅ Vérifier les performances
4. ✅ Ajuster les index si nécessaire

**L'application est maintenant prête pour une utilisation réelle !**
