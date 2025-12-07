import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testerRimes() {
  console.log('🔍 Test du système de rimes\n');
  
  // 1. Vérifier le mot "peur"
  const peur = await prisma.mot.findFirst({
    where: { orthographe: 'peur' }
  });
  
  if (!peur) {
    console.log('❌ Le mot "peur" n\'est pas dans la base');
    return;
  }
  
  console.log('📝 Mot: peur');
  console.log(`   Phonétique: ${peur.phonetique}`);
  console.log(`   Rime riche: ${peur.rimeRiche}`);
  console.log(`   Rime suffisante: ${peur.rimeSuffisante}`);
  console.log(`   Rime pauvre: ${peur.rimePauvre}\n`);
  
  // 2. Compter les rimes riches
  const countRiche = await prisma.mot.count({
    where: {
      rimeRiche: peur.rimeRiche,
      orthographe: { not: 'peur' }
    }
  });
  
  console.log(`🎯 Rimes riches trouvées: ${countRiche}`);
  
  // 3. Afficher quelques exemples
  const exemples = await prisma.mot.findMany({
    where: {
      rimeRiche: peur.rimeRiche,
      orthographe: { not: 'peur' }
    },
    take: 20,
    orderBy: { frequence: 'desc' }
  });
  
  console.log('\n📋 Exemples de rimes:');
  exemples.forEach(m => {
    console.log(`   ${m.orthographe} (${m.phonetique}) - ${m.categorie}`);
  });
  
  await prisma.$disconnect();
}

testerRimes();
