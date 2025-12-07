import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface ResultatRecherche {
  mot: string;
  phonetique: string;
  categorie: string | null;
  nbSyllabes: number;
}

@Injectable()
export class MotsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Normalise les phonèmes proches pour les rimes
   * Exemple: ø et œ riment ensemble (peu/peur)
   */
  private normaliserRimePourRecherche(rime: string): string {
    return rime
      .replace(/ø/g, 'œ')  // Normaliser ø vers œ
      .replace(/e/g, 'ə')  // Normaliser e vers ə (schwa)
      .toLowerCase();
  }

  /**
   * Trouve les mots qui riment avec le mot donné
   * (même signature de rime = même suffixe phonétique)
   * @param typeRime Type de rime : 'riche' (défaut), 'suffisante' ou 'pauvre'
   */
  async trouverRimes(
    mot: string,
    typeRime: 'riche' | 'suffisante' | 'pauvre' = 'riche',
  ): Promise<ResultatRecherche[]> {
    // 1. Trouver la signature de rime du mot d'entrée
    const motSource = await this.prisma.mot.findFirst({
      where: { orthographe: mot.toLowerCase() },
    });

    if (!motSource) {
      return [];
    }

    // 2. Choisir le champ de rime selon le type demandé
    const champRime =
      typeRime === 'pauvre'
        ? motSource.rimePauvre
        : typeRime === 'suffisante'
          ? motSource.rimeSuffisante
          : motSource.rimeRiche;

    const champWhere =
      typeRime === 'pauvre'
        ? 'rimePauvre'
        : typeRime === 'suffisante'
          ? 'rimeSuffisante'
          : 'rimeRiche';

    // 3. Pour gérer les phonèmes proches (ø/œ), on récupère plus de mots
    // et on filtre ensuite avec normalisation
    const rimeNormalisee = this.normaliserRimePourRecherche(champRime);
    
    // Récupérer tous les mots qui pourraient rimer (sans limite initialement)
    const tousLesMots = await this.prisma.mot.findMany({
      where: {
        orthographe: { not: mot.toLowerCase() },
      },
      select: {
        orthographe: true,
        phonetique: true,
        categorie: true,
        nbSyllabes: true,
        rimeRiche: true,
        rimeSuffisante: true,
        rimePauvre: true,
        frequence: true,
      },
    });

    // Filtrer les mots qui riment (avec normalisation des phonèmes proches)
    const motsRimant = tousLesMots
      .filter((m) => {
        const rimeMotNormalisee = this.normaliserRimePourRecherche(
          typeRime === 'pauvre'
            ? m.rimePauvre
            : typeRime === 'suffisante'
              ? m.rimeSuffisante
              : m.rimeRiche
        );
        return rimeMotNormalisee === rimeNormalisee;
      })
      .sort((a, b) => (b.frequence || 0) - (a.frequence || 0))
      .slice(0, 10000);

    return motsRimant.map((m) => ({
      mot: m.orthographe,
      phonetique: m.phonetique,
      categorie: m.categorie,
      nbSyllabes: m.nbSyllabes,
    }));
  }

  /**
   * Trouve les synonymes d'un mot
   * (mots appartenant aux mêmes synsets)
   */
  async trouverSynonymes(mot: string): Promise<ResultatRecherche[]> {
    // 1. Trouver les synsets contenant ce mot
    const synsets = await this.prisma.motSynset.findMany({
      where: { mot: mot.toLowerCase() },
      select: { synsetId: true },
    });

    if (synsets.length === 0) {
      return [];
    }

    const synsetIds = synsets.map((s) => s.synsetId);

    // 2. Trouver tous les mots dans ces synsets
    const membres = await this.prisma.motSynset.findMany({
      where: {
        synsetId: { in: synsetIds },
        mot: { not: mot.toLowerCase() },
      },
      select: { mot: true },
      distinct: ['mot'],
    });

    // 3. Pour chaque mot, récupérer ses informations complètes
    const motSet = new Set(membres.map((m) => m.mot));
    const motsInfo = await this.prisma.mot.findMany({
      where: {
        orthographe: { in: Array.from(motSet) },
      },
      select: {
        orthographe: true,
        phonetique: true,
        categorie: true,
        nbSyllabes: true,
      },
    });

    return motsInfo.map((m) => ({
      mot: m.orthographe,
      phonetique: m.phonetique,
      categorie: m.categorie,
      nbSyllabes: m.nbSyllabes,
    }));
  }

  /**
   * Cas 1: Trouve les mots qui riment ET sont synonymes du mot donné
   */
  async trouverRimesSynonymes(mot: string): Promise<ResultatRecherche[]> {
    // Récupérer les deux listes en parallèle
    const [rimes, synonymes] = await Promise.all([
      this.trouverRimes(mot),
      this.trouverSynonymes(mot),
    ]);

    // Créer un Set des synonymes pour recherche rapide
    const setSynonymes = new Set(synonymes.map((s) => s.mot.toLowerCase()));

    // Intersection: mots qui sont dans les deux listes
    const resultat = rimes.filter((r) => setSynonymes.has(r.mot.toLowerCase()));

    return resultat;
  }

  /**
   * Cas 2: Trouve les mots qui riment avec motA ET sont synonymes de motB
   */
  async trouverRimesAvecSynonymesDe(
    motRime: string,
    motSynonyme: string,
  ): Promise<ResultatRecherche[]> {
    // Récupérer les deux listes en parallèle
    const [rimes, synonymes] = await Promise.all([
      this.trouverRimes(motRime),
      this.trouverSynonymes(motSynonyme),
    ]);

    // Créer un Set des synonymes pour recherche rapide
    const setSynonymes = new Set(synonymes.map((s) => s.mot.toLowerCase()));

    // Intersection: mots qui riment avec motA et sont synonymes de motB
    const resultat = rimes.filter((r) => setSynonymes.has(r.mot.toLowerCase()));

    return resultat;
  }

  /**
   * Recherche un mot et retourne ses informations
   */
  async rechercherMot(mot: string) {
    return this.prisma.mot.findFirst({
      where: { orthographe: mot.toLowerCase() },
    });
  }

  /**
   * Statistiques de la base de données
   */
  async getStats() {
    const [nbMots, nbSynsets, nbLiaisons] = await Promise.all([
      this.prisma.mot.count(),
      this.prisma.synset.count(),
      this.prisma.motSynset.count(),
    ]);

    return {
      nombreMots: nbMots,
      nombreSynsets: nbSynsets,
      nombreLiaisons: nbLiaisons,
    };
  }
}
