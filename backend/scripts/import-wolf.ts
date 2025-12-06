import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parseStringPromise } from 'xml2js';

const prisma = new PrismaClient();

async function importerWOLF() {
  console.log('🚀 Import de WOLF (WordNet français)');
  console.log('====================================\n');

  const wolfPath = path.join(__dirname, '../data/wolf-1.0b4.xml');
  
  if (!fs.existsSync(wolfPath)) {
    console.error(`❌ Fichier non trouvé : ${wolfPath}`);
    process.exit(1);
  }

  console.log('📖 Lecture et parsing XML (peut prendre 1-2 minutes)...');
  const xmlContent = fs.readFileSync(wolfPath, 'utf-8');
  
  let data;
  try {
    data = await parseStringPromise(xmlContent, {
      explicitArray: true,
      mergeAttrs: false,
      trim: true,
    });
  } catch (error) {
    console.error('❌ Erreur parsing XML:', error);
    process.exit(1);
  }

  console.log('   ✅ Parsing terminé\n');

  console.log('🧹 Nettoyage des tables Synset et MotSynset...');
  await prisma.motSynset.deleteMany();
  await prisma.synset.deleteMany();
  console.log('   ✅ Tables nettoyées\n');

  console.log('📝 Extraction des synsets...');
  let countSynsets = 0;
  let countLiaisons = 0;
  let skipped = 0;
  let lastProgressTime = Date.now();

  // Structure WOLF: <WN><SYNSET>...</SYNSET>...</WN>
  const synsets = data?.WN?.SYNSET || [];
  console.log(`   ${synsets.length} synsets à traiter\n`);

  const batchSize = 100;
  let currentBatch: any[] = [];
  
  for (let i = 0; i < synsets.length; i++) {
    const synset = synsets[i];
    
    // Récupérer l'ID du synset
    const synsetIdArray = synset.ID;
    if (!synsetIdArray || synsetIdArray.length === 0) {
      skipped++;
      continue;
    }
    const synsetId = synsetIdArray[0];
    
    // Récupérer la définition
    const defArray = synset.DEF;
    const definition = defArray && defArray.length > 0 ? defArray[0] : '';
    
    // Récupérer les synonymes (LITERAL dans SYNONYM)
    const synonymArray = synset.SYNONYM;
    if (!synonymArray || synonymArray.length === 0) {
      skipped++;
      continue;
    }
    
    const literals = synonymArray[0]?.LITERAL || [];
    if (literals.length === 0) {
      skipped++;
      continue;
    }
    
    // Extraire les mots français (ignorer _EMPTY_)
    const mots: string[] = [];
    for (const literal of literals) {
      const mot = typeof literal === 'string' 
        ? literal 
        : literal._ || literal;
      
      if (mot && mot !== '_EMPTY_' && typeof mot === 'string') {
        const motClean = mot.toLowerCase().trim();
        if (motClean && motClean.length > 1) {
          mots.push(motClean);
        }
      }
    }
    
    if (mots.length === 0) {
      skipped++;
      continue;
    }
    
    // Ajouter au batch
    currentBatch.push({
      synsetId,
      definition: definition.substring(0, 500), // Limiter la taille
      mots,
    });
    
    // Insérer par batch
    if (currentBatch.length >= batchSize || i === synsets.length - 1) {
      try {
        for (const item of currentBatch) {
          const synsetCreated = await prisma.synset.create({
            data: {
              synsetId: item.synsetId,
              definition: item.definition,
            },
          });
          countSynsets++;
          
          // Créer les liaisons
          const liaisons = item.mots.map((mot: string) => ({
            mot,
            synsetId: synsetCreated.id,
          }));
          
          await prisma.motSynset.createMany({
            data: liaisons,
            skipDuplicates: true,
          });
          countLiaisons += liaisons.length;
        }
      } catch (error) {
        console.error(`   ⚠️ Erreur batch:`, error);
      }
      
      currentBatch = [];
      
      // Progression
      if (Date.now() - lastProgressTime > 3000) {
        const progress = ((i / synsets.length) * 100).toFixed(1);
        console.log(`   [${progress}%] ${countSynsets} synsets, ${countLiaisons} liaisons...`);
        lastProgressTime = Date.now();
      }
    }
  }

  console.log(`\n✅ Import terminé :`);
  console.log(`   • ${countSynsets} synsets insérés`);
  console.log(`   • ${countLiaisons} liaisons créées`);
  console.log(`   • ${skipped} synsets ignorés (vides ou invalides)\n`);

  // Statistiques
  console.log('📊 Calcul des statistiques...');
  const totalSynsets = await prisma.synset.count();
  const totalLiaisons = await prisma.motSynset.count();
  
  const topSynsets = await prisma.$queryRaw<Array<{ mot: string; _count: number }>>`
    SELECT mot, COUNT(*)::int as "_count"
    FROM "MotSynset"
    GROUP BY mot
    ORDER BY "_count" DESC
    LIMIT 10
  `;

  console.log(`\n📈 Résultat final :`);
  console.log(`   • Total synsets : ${totalSynsets}`);
  console.log(`   • Total liaisons : ${totalLiaisons}`);
  console.log('\n🎯 Top 10 des mots avec le plus de synonymes :');
  for (const item of topSynsets) {
    console.log(`   • "${item.mot}" : ${item._count} synsets`);
  }

  console.log('\n✨ Import WOLF terminé avec succès !');
}

importerWOLF()
  .catch((e) => {
    console.error('❌ Erreur lors de l\'import:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
