import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Convertit la phonétique Lexique vers API standard (copie depuis import-lexique.ts)
 */
function convertirPhonetiqueLexiqueVersAPI(phon: string): string {
  if (!phon) return '';
  
  const mapping: Record<string, string> = {
    '1': 'ɛ̃', '2': 'ø', '5': 'ɛ̃', '8': 'ɛ', '9': 'œ',
    '@': 'ə', '§': 'ɑ̃', 'O': 'ɔ̃', 'R': 'ʁ', 'G': 'ŋ',
    'j': 'j', 'w': 'w', 'H': 'ɥ',
  };
  
  let result = '';
  for (let i = 0; i < phon.length; i++) {
    result += mapping[phon[i]] || phon[i].toLowerCase();
  }
  return result;
}

/**
 * Calcule les signatures de rimes (riche/suffisante/pauvre)
 */
function calculerRimeSignatures(phon: string): {
  riche: string;
  suffisante: string;
  pauvre: string;
} {
  if (!phon) return { riche: '', suffisante: '', pauvre: '' };
  
  const phonAPI = convertirPhonetiqueLexiqueVersAPI(phon);
  const voyelles = ['a', 'ɑ', 'ɑ̃', 'e', 'ə', 'ɛ', 'ɛ̃', 'ɛː', 'i', 'o', 'ø', 'œ', 'œ̃', 'ɔ', 'ɔ̃', 'u', 'y'];
  
  let dernierIndexVoyelle = -1;
  for (let i = phonAPI.length - 1; i >= 0; i--) {
    if (voyelles.some(v => phonAPI.substring(i).startsWith(v))) {
      dernierIndexVoyelle = i;
      break;
    }
  }
  
  if (dernierIndexVoyelle === -1) {
    return { riche: phonAPI, suffisante: phonAPI, pauvre: phonAPI };
  }
  
  const rimeRiche = phonAPI.slice(dernierIndexVoyelle);
  
  let longueurVoyelle = 1;
  if (dernierIndexVoyelle + 1 < phonAPI.length) {
    const charSuivant = phonAPI[dernierIndexVoyelle + 1];
    if (charSuivant === '̃' || charSuivant === 'ː') {
      longueurVoyelle = 2;
    }
  }
  
  const rimePauvre = phonAPI.slice(dernierIndexVoyelle, dernierIndexVoyelle + longueurVoyelle);
  
  let rimeSuffisante = rimeRiche;
  const apresVoyelle = phonAPI.slice(dernierIndexVoyelle + longueurVoyelle);
  if (apresVoyelle.length > 2) {
    rimeSuffisante = phonAPI.slice(dernierIndexVoyelle, dernierIndexVoyelle + longueurVoyelle + 2);
  }
  
  return { riche: rimeRiche, suffisante: rimeSuffisante, pauvre: rimePauvre };
}

/**
 * Wrapper pour compatibilité
 */
function calculerRimeSignature(phonetique: string): string {
  return calculerRimeSignatures(phonetique).riche;
}

/**
 * Données de démonstration basées sur un extrait du Lexique français
 * Format: orthographe, phonétique, nbSyllabes, catégorie, fréquence
 */
const extraitLexique = [
  // Famille "amour" (rime en "uR")
  { orthographe: 'amour', phonetique: 'amuR', nbSyllabes: 2, categorie: 'NOM', frequence: 150.5 },
  { orthographe: 'toujours', phonetique: 'tuZuR', nbSyllabes: 2, categorie: 'ADV', frequence: 200.3 },
  { orthographe: 'jour', phonetique: 'ZuR', nbSyllabes: 1, categorie: 'NOM', frequence: 180.7 },
  { orthographe: 'tour', phonetique: 'tuR', nbSyllabes: 1, categorie: 'NOM', frequence: 90.2 },
  { orthographe: 'cour', phonetique: 'kuR', nbSyllabes: 1, categorie: 'NOM', frequence: 45.1 },
  { orthographe: 'bonjour', phonetique: 'bOnZuR', nbSyllabes: 2, categorie: 'NOM', frequence: 120.0 },
  { orthographe: 'séjour', phonetique: 'seZuR', nbSyllabes: 2, categorie: 'NOM', frequence: 35.4 },
  { orthographe: 'contour', phonetique: 'kOntuR', nbSyllabes: 2, categorie: 'NOM', frequence: 28.3 },
  { orthographe: 'retour', phonetique: 'R@tuR', nbSyllabes: 2, categorie: 'NOM', frequence: 95.6 },
  { orthographe: 'secours', phonetique: 's@kuR', nbSyllabes: 2, categorie: 'NOM', frequence: 55.2 },
  
  // Famille "vie" (rime en "vi")
  { orthographe: 'vie', phonetique: 'vi', nbSyllabes: 1, categorie: 'NOM', frequence: 220.8 },
  { orthographe: 'ami', phonetique: 'ami', nbSyllabes: 2, categorie: 'NOM', frequence: 140.5 },
  { orthographe: 'envie', phonetique: 'Ovi', nbSyllabes: 2, categorie: 'NOM', frequence: 85.3 },
  { orthographe: 'folie', phonetique: 'fOli', nbSyllabes: 2, categorie: 'NOM', frequence: 42.1 },
  { orthographe: 'partie', phonetique: 'paRti', nbSyllabes: 2, categorie: 'NOM', frequence: 130.7 },
  { orthographe: 'sortie', phonetique: 'sORti', nbSyllabes: 2, categorie: 'NOM', frequence: 75.4 },
  
  // Famille "cœur" (rime en "œR")
  { orthographe: 'cœur', phonetique: 'kœR', nbSyllabes: 1, categorie: 'NOM', frequence: 160.2 },
  { orthographe: 'sœur', phonetique: 'sœR', nbSyllabes: 1, categorie: 'NOM', frequence: 95.8 },
  { orthographe: 'fleur', phonetique: 'flœR', nbSyllabes: 1, categorie: 'NOM', frequence: 80.5 },
  { orthographe: 'peur', phonetique: 'pœR', nbSyllabes: 1, categorie: 'NOM', frequence: 110.3 },
  { orthographe: 'heure', phonetique: 'œR', nbSyllabes: 1, categorie: 'NOM', frequence: 190.6 },
  { orthographe: 'bonheur', phonetique: 'bOnœR', nbSyllabes: 2, categorie: 'NOM', frequence: 75.9 },
  { orthographe: 'malheur', phonetique: 'malœR', nbSyllabes: 2, categorie: 'NOM', frequence: 58.4 },
  { orthographe: 'douceur', phonetique: 'dusœR', nbSyllabes: 2, categorie: 'NOM', frequence: 32.7 },
  { orthographe: 'chaleur', phonetique: 'SalœR', nbSyllabes: 2, categorie: 'NOM', frequence: 48.2 },
  
  // Famille "beau" (rime en "o")
  { orthographe: 'beau', phonetique: 'bo', nbSyllabes: 1, categorie: 'ADJ', frequence: 125.4 },
  { orthographe: 'nouveau', phonetique: 'nuvo', nbSyllabes: 2, categorie: 'ADJ', frequence: 180.9 },
  { orthographe: 'château', phonetique: 'Sato', nbSyllabes: 2, categorie: 'NOM', frequence: 65.3 },
  { orthographe: 'cadeau', phonetique: 'kado', nbSyllabes: 2, categorie: 'NOM', frequence: 52.8 },
  { orthographe: 'oiseau', phonetique: 'wazo', nbSyllabes: 2, categorie: 'NOM', frequence: 45.6 },
  { orthographe: 'peau', phonetique: 'po', nbSyllabes: 1, categorie: 'NOM', frequence: 78.1 },
  
  // Famille "lumière" (rime en "jεR")
  { orthographe: 'lumière', phonetique: 'lymjεR', nbSyllabes: 2, categorie: 'NOM', frequence: 88.5 },
  { orthographe: 'rivière', phonetique: 'Rivjεr', nbSyllabes: 2, categorie: 'NOM', frequence: 52.3 },
  { orthographe: 'prière', phonetique: 'pRijεR', nbSyllabes: 2, categorie: 'NOM', frequence: 48.9 },
  { orthographe: 'première', phonetique: 'pR@mjεR', nbSyllabes: 2, categorie: 'ADJ', frequence: 145.2 },
  { orthographe: 'dernière', phonetique: 'dεRnjεR', nbSyllabes: 2, categorie: 'ADJ', frequence: 132.7 },
  
  // Mots supplémentaires variés
  { orthographe: 'soleil', phonetique: 'sOlεj', nbSyllabes: 2, categorie: 'NOM', frequence: 95.4 },
  { orthographe: 'réveil', phonetique: 'Revεj', nbSyllabes: 2, categorie: 'NOM', frequence: 38.7 },
  { orthographe: 'merveille', phonetique: 'mεRvεj', nbSyllabes: 2, categorie: 'NOM', frequence: 42.3 },
  { orthographe: 'nuit', phonetique: 'nHi', nbSyllabes: 1, categorie: 'NOM', frequence: 125.8 },
  { orthographe: 'bruit', phonetique: 'bRHi', nbSyllabes: 1, categorie: 'NOM', frequence: 72.5 },
  { orthographe: 'rêve', phonetique: 'Rεv', nbSyllabes: 1, categorie: 'NOM', frequence: 88.9 },
  { orthographe: 'ève', phonetique: 'εv', nbSyllabes: 1, categorie: 'NOM', frequence: 15.2 },
  { orthographe: 'ombre', phonetique: 'ObR', nbSyllabes: 1, categorie: 'NOM', frequence: 65.3 },
  { orthographe: 'sombre', phonetique: 'sObR', nbSyllabes: 1, categorie: 'ADJ', frequence: 48.7 },
];

/**
 * Synsets de démonstration (groupes de synonymes)
 * Basés sur WOLF / WordNet structure
 */
const synsetsDemonstration = [
  {
    synsetId: 'demo-amour-01',
    definition: 'Sentiment d\'affection profonde',
    mots: ['amour', 'affection', 'tendresse'],
  },
  {
    synsetId: 'demo-joie-01',
    definition: 'Sentiment de satisfaction, de plaisir',
    mots: ['joie', 'bonheur', 'allégresse'],
  },
  {
    synsetId: 'demo-bonheur-01',
    definition: 'État de complète satisfaction',
    mots: ['bonheur', 'félicité', 'béatitude'],
  },
  {
    synsetId: 'demo-peur-01',
    definition: 'Émotion d\'inquiétude, de crainte',
    mots: ['peur', 'crainte', 'frayeur', 'effroi'],
  },
  {
    synsetId: 'demo-vie-01',
    definition: 'Existence, fait d\'être vivant',
    mots: ['vie', 'existence'],
  },
  {
    synsetId: 'demo-ami-01',
    definition: 'Personne liée d\'amitié',
    mots: ['ami', 'camarade', 'compagnon'],
  },
  {
    synsetId: 'demo-jour-01',
    definition: 'Période de 24 heures',
    mots: ['jour', 'journée'],
  },
  {
    synsetId: 'demo-lumiere-01',
    definition: 'Clarté, ce qui éclaire',
    mots: ['lumière', 'clarté', 'lueur'],
  },
  {
    synsetId: 'demo-beau-01',
    definition: 'Qui suscite l\'admiration par sa beauté',
    mots: ['beau', 'joli', 'magnifique'],
  },
  {
    synsetId: 'demo-nouveau-01',
    definition: 'Qui existe depuis peu',
    mots: ['nouveau', 'neuf', 'récent'],
  },
];

async function main() {
  console.log('🌱 Début du seed de la base de données...\n');

  // Nettoyer les données existantes
  console.log('🧹 Nettoyage des données existantes...');
  await prisma.motSynset.deleteMany();
  await prisma.synset.deleteMany();
  await prisma.mot.deleteMany();
  console.log('✅ Nettoyage terminé\n');

  // Insérer les mots
  console.log('📝 Insertion des mots...');
  for (const mot of extraitLexique) {
    const rimeSignatures = calculerRimeSignatures(mot.phonetique);
    
    await prisma.mot.create({
      data: {
        orthographe: mot.orthographe,
        phonetique: mot.phonetique,
        rimeSignature: rimeSignatures.riche,
        rimeRiche: rimeSignatures.riche,
        rimeSuffisante: rimeSignatures.suffisante,
        rimePauvre: rimeSignatures.pauvre,
        nbSyllabes: mot.nbSyllabes,
        categorie: mot.categorie,
        frequence: mot.frequence,
      },
    });
  }
  console.log(`✅ ${extraitLexique.length} mots insérés\n`);

  // Insérer les synsets et les liaisons
  console.log('📝 Insertion des synsets et synonymes...');
  for (const synset of synsetsDemonstration) {
    // Créer le synset
    const synsetCreated = await prisma.synset.create({
      data: {
        synsetId: synset.synsetId,
        definition: synset.definition,
      },
    });

    // Créer les liaisons mot <-> synset
    for (const mot of synset.mots) {
      await prisma.motSynset.create({
        data: {
          mot: mot.toLowerCase(),
          synsetId: synsetCreated.id,
        },
      });
    }
  }
  console.log(`✅ ${synsetsDemonstration.length} synsets insérés\n`);

  // Afficher les statistiques
  const stats = await prisma.mot.count();
  const statsRimes = await prisma.$queryRaw<Array<{ rimeSignature: string; _count: number }>>`
    SELECT "rimeSignature", COUNT(*)::int as "_count"
    FROM "Mot"
    GROUP BY "rimeSignature"
    ORDER BY "_count" DESC
    LIMIT 5
  `;

  console.log('📊 Statistiques de la base :');
  console.log(`   • Total mots : ${stats}`);
  console.log(`   • Total synsets : ${synsetsDemonstration.length}`);
  console.log('\n🎯 Top 5 des signatures de rime :');
  for (const rime of statsRimes) {
    console.log(`   • "${rime.rimeSignature}" : ${rime._count} mots`);
  }

  console.log('\n✨ Seed terminé avec succès !');
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
