import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

/**
 * Convertit la phonétique Lexique.org (avec chiffres) en phonétique API standard
 * Documentation Lexique : http://www.lexique.org/public/phonetique.php
 * 
 * Correspondances principales :
 * 1=ɛ̃ (brin), 2=ø (peu), 5=ɛ̃ (pain), 8=ɛ (père), 9=œ (peur)
 * @=ə (le), §=ɑ̃ (temps), O=ɔ̃ (bon), R=ʁ
 */
function convertirPhonetiqueLexiqueVersAPI(phon: string): string {
  if (!phon) return '';
  
  // Mapping Lexique → API phonétique internationale
  const mapping: Record<string, string> = {
    '1': 'ɛ̃',   // brin
    '2': 'ø',   // peu
    '5': 'ɛ̃',   // pain (variante de 1)
    '8': 'ɛ',   // père
    '9': 'œ',   // peur *** IMPORTANT pour notre cas ***
    '@': 'ə',   // le
    '§': 'ɑ̃',   // temps
    'O': 'ɔ̃',   // bon
    'R': 'ʁ',   // r français
    'G': 'ŋ',   // parking
    'j': 'j',   // yeux
    'w': 'w',   // oui
    'H': 'ɥ',   // huit
  };
  
  let result = '';
  for (let i = 0; i < phon.length; i++) {
    const char = phon[i];
    if (mapping[char]) {
      result += mapping[char];
    } else {
      result += char.toLowerCase();
    }
  }
  
  return result;
}

/**
 * Calcule les signatures de rimes à partir d'une transcription phonétique
 * Retourne { riche, suffisante, pauvre } pour différents niveaux de rimes
 */
function calculerRimeSignatures(phon: string): {
  riche: string;      // Voyelle tonique + tout ce qui suit
  suffisante: string; // Voyelle tonique + 1-2 consonnes
  pauvre: string;     // Voyelle tonique seule
} {
  if (!phon) return { riche: '', suffisante: '', pauvre: '' };
  
  // Convertir la phonétique Lexique en API standard
  const phonAPI = convertirPhonetiqueLexiqueVersAPI(phon);
  
  // Liste complète des voyelles en phonétique API
  const voyelles = [
    'a', 'ɑ', 'ɑ̃',
    'e', 'ə', 'ɛ', 'ɛ̃', 'ɛː',
    'i',
    'o', 'ø', 'œ', 'œ̃', 'ɔ', 'ɔ̃',
    'u', 'y'
  ];
  
  // Trouver la dernière voyelle (voyelle tonique)
  let dernierIndexVoyelle = -1;
  for (let i = phonAPI.length - 1; i >= 0; i--) {
    // Vérifier si c'est une voyelle (en tenant compte des diacritiques)
    const char = phonAPI[i];
    const charSuivant = i + 1 < phonAPI.length ? phonAPI[i + 1] : '';
    const digramme = char + charSuivant;
    
    if (voyelles.some(v => phonAPI.substring(i).startsWith(v))) {
      dernierIndexVoyelle = i;
      break;
    }
  }
  
  if (dernierIndexVoyelle === -1) {
    // Pas de voyelle trouvée, retourner la phonétique complète
    return { riche: phonAPI, suffisante: phonAPI, pauvre: phonAPI };
  }
  
  // RIME RICHE : tout depuis la voyelle tonique
  const rimeRiche = phonAPI.slice(dernierIndexVoyelle);
  
  // RIME PAUVRE : juste la voyelle tonique
  let longueurVoyelle = 1;
  // Gérer les voyelles avec diacritiques (ɛ̃, ɔ̃, etc.)
  if (dernierIndexVoyelle + 1 < phonAPI.length) {
    const charSuivant = phonAPI[dernierIndexVoyelle + 1];
    if (charSuivant === '̃' || charSuivant === 'ː') {
      longueurVoyelle = 2;
    }
  }
  const rimePauvre = phonAPI.slice(dernierIndexVoyelle, dernierIndexVoyelle + longueurVoyelle);
  
  // RIME SUFFISANTE : voyelle + jusqu'à 2 consonnes suivantes
  let rimeSuffisante = rimeRiche;
  const apresVoyelle = phonAPI.slice(dernierIndexVoyelle + longueurVoyelle);
  if (apresVoyelle.length > 2) {
    rimeSuffisante = phonAPI.slice(dernierIndexVoyelle, dernierIndexVoyelle + longueurVoyelle + 2);
  }
  
  return {
    riche: rimeRiche,
    suffisante: rimeSuffisante,
    pauvre: rimePauvre,
  };
}

/**
 * Fonction wrapper pour compatibilité - retourne la rime riche par défaut
 */
function calculerRimeSignature(phon: string): string {
  return calculerRimeSignatures(phon).riche;
}

/**
 * Normaliser la catégorie grammaticale
 */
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
  return mapping[cgram?.toUpperCase()] || 'AUT';
}

async function importerLexique() {
  console.log('🚀 Import du Lexique français complet');
  console.log('=====================================\n');

  const lexiquePath = path.join(__dirname, '../data/Lexique383.tsv');
  
  if (!fs.existsSync(lexiquePath)) {
    console.error(`❌ Fichier non trouvé : ${lexiquePath}`);
    console.error('\n📥 Téléchargement nécessaire :');
    console.error('   1. Aller sur http://www.lexique.org/');
    console.error('   2. Section "Téléchargement"');
    console.error('   3. Télécharger "Lexique383.tsv"');
    console.error('   4. Placer dans backend/data/\n');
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

  if (idxOrtho === -1 || idxPhon === -1) {
    console.error('❌ Colonnes ortho ou phon non trouvées');
    process.exit(1);
  }

  console.log('🧹 Nettoyage de la table Mot...');
  await prisma.mot.deleteMany();
  console.log('   ✅ Table nettoyée\n');

  console.log('📝 Insertion des mots par lots (batch)...');
  let count = 0;
  let skipped = 0;
  const batchSize = 1000;
  let batch: any[] = [];
  let lastProgressTime = Date.now();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cols = line.split('\t');
    
    const ortho = cols[idxOrtho]?.toLowerCase()?.trim();
    const phon = cols[idxPhon]?.trim();
    const cgram = cols[idxCgram];
    const nbsyll = parseInt(cols[idxNbsyll]) || 1;
    const freqFilms = parseFloat(cols[idxFreqFilms]) || 0;
    const freqLivres = parseFloat(cols[idxFreqLivres]) || 0;

    // Filtres de qualité
    if (!ortho || !phon || ortho.length < 2) {
      skipped++;
      continue;
    }

    // Filtrer les mots très rares (optionnel - décommenter pour réduire la base)
    // const freqTotale = freqFilms + freqLivres;
    // if (freqTotale < 0.01) {
    //   skipped++;
    //   continue;
    // }

    const rimeSignatures = calculerRimeSignatures(phon);
    const categorie = normaliserCategorie(cgram);
    const frequence = freqFilms + freqLivres;

    batch.push({
      orthographe: ortho,
      phonetique: phon,
      rimeSignature: rimeSignatures.riche,     // Rime complète (par défaut)
      rimeRiche: rimeSignatures.riche,         // Voyelle tonique + tout
      rimeSuffisante: rimeSignatures.suffisante, // Voyelle + 1-2 consonnes
      rimePauvre: rimeSignatures.pauvre,       // Voyelle seule
      nbSyllabes: nbsyll,
      categorie,
      frequence,
    });

    // Insertion par batch
    if (batch.length >= batchSize) {
      try {
        await prisma.mot.createMany({
          data: batch,
          skipDuplicates: true,
        });
        count += batch.length;
        batch = [];
      } catch (error) {
        console.error(`   ⚠️ Erreur batch à la ligne ${i}:`, error);
        batch = [];
      }
      
      // Progression toutes les 3 secondes
      if (Date.now() - lastProgressTime > 3000) {
        const progress = ((i / lines.length) * 100).toFixed(1);
        console.log(`   [${progress}%] ${count} mots insérés...`);
        lastProgressTime = Date.now();
      }
    }
  }

  // Insérer le reste
  if (batch.length > 0) {
    try {
      await prisma.mot.createMany({
        data: batch,
        skipDuplicates: true,
      });
      count += batch.length;
    } catch (error) {
      console.error('   ⚠️ Erreur dernier batch:', error);
    }
  }

  console.log(`\n✅ Import terminé :`);
  console.log(`   • ${count} mots insérés`);
  console.log(`   • ${skipped} lignes ignorées\n`);

  // Statistiques
  console.log('📊 Calcul des statistiques...');
  const totalMots = await prisma.mot.count();
  const stats = await prisma.$queryRaw<Array<{ rimeSignature: string; _count: number }>>`
    SELECT "rimeSignature", COUNT(*)::int as "_count"
    FROM "Mot"
    GROUP BY "rimeSignature"
    ORDER BY "_count" DESC
    LIMIT 10
  `;

  console.log(`\n📈 Résultat final :`);
  console.log(`   • Total mots : ${totalMots}`);
  console.log('\n🎯 Top 10 des signatures de rime :');
  for (const rime of stats) {
    console.log(`   • "${rime.rimeSignature}" : ${rime._count} mots`);
  }

  console.log('\n✨ Import Lexique terminé avec succès !');
}

importerLexique()
  .catch((e) => {
    console.error('❌ Erreur lors de l\'import:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
