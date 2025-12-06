import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Import simplifié de synonymes français
 * Utilise une liste manuelle de synsets de qualité
 */
async function importerWOLFSimple() {
  console.log('🚀 Import de synonymes français (version simplifiée)');
  console.log('===================================================\n');

  console.log('🧹 Nettoyage des tables Synset et MotSynset...');
  await prisma.motSynset.deleteMany();
  await prisma.synset.deleteMany();
  console.log('   ✅ Tables nettoyées\n');

  console.log('📝 Création de synsets basiques...');
  
  // Liste de synsets manuels de haute qualité
  const synsets = [
    // Émotions positives
    { id: 'bonheur-01', def: 'État de complète satisfaction', mots: ['bonheur', 'joie', 'félicité', 'béatitude', 'allégresse', 'contentement', 'satisfaction'] },
    { id: 'amour-01', def: 'Sentiment d\'affection profonde', mots: ['amour', 'affection', 'tendresse', 'attachement', 'passion'] },
    { id: 'plaisir-01', def: 'Sensation ou émotion agréable', mots: ['plaisir', 'jouissance', 'délice', 'agrément', 'satisfaction'] },
    
    // Émotions négatives
    { id: 'tristesse-01', def: 'État de chagrin et de mélancolie', mots: ['tristesse', 'chagrin', 'peine', 'mélancolie', 'affliction', 'désolation'] },
    { id: 'peur-01', def: 'Émotion d\'angoisse devant le danger', mots: ['peur', 'crainte', 'frayeur', 'effroi', 'terreur', 'angoisse'] },
    { id: 'colere-01', def: 'Violent mécontentement', mots: ['colère', 'fureur', 'rage', 'irritation', 'courroux'] },
    
    // Nature
    { id: 'arbre-01', def: 'Grand végétal ligneux', mots: ['arbre', 'végétal', 'plante'] },
    { id: 'fleur-01', def: 'Organe reproducteur des plantes', mots: ['fleur', 'floraison', 'bouton'] },
    { id: 'soleil-01', def: 'Étoile centrale du système solaire', mots: ['soleil', 'astre', 'étoile'] },
    { id: 'mer-01', def: 'Vaste étendue d\'eau salée', mots: ['mer', 'océan', 'flot'] },
    
    // Temps
    { id: 'jour-01', def: 'Période de clarté naturelle', mots: ['jour', 'journée'] },
    { id: 'nuit-01', def: 'Période d\'obscurité', mots: ['nuit', 'obscurité', 'ténèbres'] },
    { id: 'matin-01', def: 'Début de la journée', mots: ['matin', 'matinée', 'aube', 'aurore'] },
    { id: 'soir-01', def: 'Fin de la journée', mots: ['soir', 'soirée', 'crépuscule'] },
    
    // Actions
    { id: 'marcher-01', def: 'Se déplacer à pied', mots: ['marcher', 'aller', 'cheminer', 'déambuler'] },
    { id: 'courir-01', def: 'Se déplacer rapidement', mots: ['courir', 'foncer', 'filer', 'galoper'] },
    { id: 'parler-01', def: 'Exprimer par la parole', mots: ['parler', 'dire', 'exprimer', 'discourir'] },
    { id: 'ecrire-01', def: 'Tracer des signes d\'écriture', mots: ['écrire', 'rédiger', 'composer'] },
    
    // Qualités
    { id: 'beau-01', def: 'Qui suscite l\'admiration', mots: ['beau', 'joli', 'magnifique', 'splendide', 'superbe'] },
    { id: 'grand-01', def: 'De dimensions importantes', mots: ['grand', 'vaste', 'immense', 'énorme', 'gigantesque'] },
    { id: 'petit-01', def: 'De faibles dimensions', mots: ['petit', 'minuscule', 'infime', 'exigu'] },
    { id: 'bon-01', def: 'Qui a de bonnes qualités', mots: ['bon', 'excellent', 'parfait', 'remarquable'] },
    
    // Personnes
    { id: 'ami-01', def: 'Personne liée par l\'amitié', mots: ['ami', 'camarade', 'copain', 'compagnon'] },
    { id: 'enfant-01', def: 'Être humain jeune', mots: ['enfant', 'gosse', 'gamin', 'môme'] },
    { id: 'homme-01', def: 'Être humain de sexe masculin', mots: ['homme', 'mâle', 'monsieur', 'gars'] },
    { id: 'femme-01', def: 'Être humain de sexe féminin', mots: ['femme', 'dame', 'fille'] },
    
    // Maison
    { id: 'maison-01', def: 'Bâtiment d\'habitation', mots: ['maison', 'demeure', 'habitation', 'logis', 'foyer'] },
    { id: 'chambre-01', def: 'Pièce pour dormir', mots: ['chambre', 'pièce'] },
    
    // Vie quotidienne
    { id: 'travail-01', def: 'Activité professionnelle', mots: ['travail', 'labeur', 'ouvrage', 'tâche', 'besogne'] },
    { id: 'repos-01', def: 'Cessation d\'activité', mots: ['repos', 'détente', 'relaxation', 'relâche'] },
    { id: 'manger-01', def: 'Absorber de la nourriture', mots: ['manger', 'dévorer', 'avaler', 'consommer'] },
    { id: 'dormir-01', def: 'Être en état de sommeil', mots: ['dormir', 'sommeiller', 'reposer'] },
    
    // Concepts abstraits
    { id: 'vie-01', def: 'État d\'un être vivant', mots: ['vie', 'existence', 'vécu'] },
    { id: 'mort-01', def: 'Cessation de la vie', mots: ['mort', 'décès', 'trépas', 'fin'] },
    { id: 'temps-01', def: 'Durée des choses', mots: ['temps', 'durée', 'période', 'époque'] },
    { id: 'espace-01', def: 'Étendue indéfinie', mots: ['espace', 'lieu', 'place'] },
    
    // Couleurs
    { id: 'rouge-01', def: 'Couleur du sang', mots: ['rouge', 'vermeil', 'écarlate', 'pourpre'] },
    { id: 'bleu-01', def: 'Couleur du ciel', mots: ['bleu', 'azur'] },
    { id: 'vert-01', def: 'Couleur de l\'herbe', mots: ['vert', 'verdoyant'] },
    { id: 'blanc-01', def: 'Couleur de la neige', mots: ['blanc', 'immaculé'] },
    { id: 'noir-01', def: 'Absence de lumière', mots: ['noir', 'sombre', 'obscur'] },
  ];

  let countSynsets = 0;
  let countLiaisons = 0;

  for (const synset of synsets) {
    try {
      const synsetCreated = await prisma.synset.create({
        data: {
          synsetId: synset.id,
          definition: synset.def,
        },
      });
      countSynsets++;

      // Créer les liaisons
      const liaisons = synset.mots.map(mot => ({
        mot: mot.toLowerCase(),
        synsetId: synsetCreated.id,
      }));

      await prisma.motSynset.createMany({
        data: liaisons,
        skipDuplicates: true,
      });
      countLiaisons += liaisons.length;
    } catch (error) {
      console.error(`   ⚠️ Erreur synset ${synset.id}:`, error);
    }
  }

  console.log(`\n✅ Import terminé :`);
  console.log(`   • ${countSynsets} synsets insérés`);
  console.log(`   • ${countLiaisons} liaisons créées\n`);

  // Statistiques
  console.log('📊 Statistiques...');
  const totalSynsets = await prisma.synset.count();
  const totalLiaisons = await prisma.motSynset.count();
  
  console.log(`\n📈 Résultat final :`);
  console.log(`   • Total synsets : ${totalSynsets}`);
  console.log(`   • Total liaisons : ${totalLiaisons}`);

  console.log('\n✨ Import simplifié terminé avec succès !');
  console.log('\n💡 Note : Ceci est une version basique.');
  console.log('   Pour un dictionnaire complet, utilisez un fichier WOLF valide.');
}

importerWOLFSimple()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
