import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { MotsService } from './mots.service';

@Controller('mots')
export class MotsController {
  constructor(private readonly motsService: MotsService) {}

  /**
   * GET /api/mots/recherche
   * Recherche un mot et retourne ses informations (phonétique, etc.)
   */
  @Get('recherche')
  async rechercher(@Query('mot') mot: string) {
    if (!mot) {
      throw new BadRequestException('Le paramètre "mot" est requis');
    }

    const resultat = await this.motsService.rechercherMot(mot);
    
    if (!resultat) {
      return { 
        trouve: false, 
        message: `Le mot "${mot}" n'est pas dans la base de données` 
      };
    }

    return {
      trouve: true,
      mot: resultat.orthographe,
      phonetique: resultat.phonetique,
      rimeSignature: resultat.rimeSignature,
      nbSyllabes: resultat.nbSyllabes,
      categorie: resultat.categorie,
    };
  }

  /**
   * GET /api/mots/rimes
   * Trouve tous les mots qui riment avec le mot donné
   * @param typeRime Type de rime : 'riche' (défaut), 'suffisante' ou 'pauvre'
   */
  @Get('rimes')
  async rimes(
    @Query('mot') mot: string,
    @Query('typeRime') typeRime?: 'riche' | 'suffisante' | 'pauvre',
  ) {
    if (!mot) {
      throw new BadRequestException('Le paramètre "mot" est requis');
    }

    const type = typeRime || 'riche';
    const resultats = await this.motsService.trouverRimes(mot, type);
    
    return {
      motRecherche: mot,
      typeRime: type,
      nombreResultats: resultats.length,
      resultats,
    };
  }

  /**
   * GET /api/mots/synonymes
   * Trouve tous les synonymes du mot donné
   */
  @Get('synonymes')
  async synonymes(@Query('mot') mot: string) {
    if (!mot) {
      throw new BadRequestException('Le paramètre "mot" est requis');
    }

    const resultats = await this.motsService.trouverSynonymes(mot);
    
    return {
      motRecherche: mot,
      nombreResultats: resultats.length,
      resultats,
    };
  }

  /**
   * GET /api/mots/rime-synonyme
   * Cas 1 (un seul mot): Trouve les mots qui riment ET sont synonymes
   * Cas 2 (deux mots): Trouve les mots qui riment avec motA ET sont synonymes de motB
   * 
   * Paramètres:
   * - mot: le mot unique (cas 1)
   * - motRime: le mot pour la rime (cas 2)
   * - motSynonyme: le mot pour les synonymes (cas 2)
   */
  @Get('rime-synonyme')
  async rimeSynonyme(
    @Query('mot') mot: string,
    @Query('motRime') motRime: string,
    @Query('motSynonyme') motSynonyme: string,
  ) {
    // Cas 1: un seul mot
    if (mot) {
      const resultats = await this.motsService.trouverRimesSynonymes(mot);
      
      return {
        type: 'unique',
        motRecherche: mot,
        description: `Mots qui riment avec "${mot}" ET sont synonymes de "${mot}"`,
        nombreResultats: resultats.length,
        resultats,
      };
    }

    // Cas 2: deux mots
    if (motRime && motSynonyme) {
      const resultats = await this.motsService.trouverRimesAvecSynonymesDe(
        motRime,
        motSynonyme,
      );
      
      return {
        type: 'double',
        motRime,
        motSynonyme,
        description: `Mots qui riment avec "${motRime}" ET sont synonymes de "${motSynonyme}"`,
        nombreResultats: resultats.length,
        resultats,
      };
    }

    throw new BadRequestException(
      'Fournir soit "mot" seul, soit "motRime" et "motSynonyme" ensemble',
    );
  }

  /**
   * GET /api/mots/stats
   * Statistiques de la base de données
   */
  @Get('stats')
  async stats() {
    return this.motsService.getStats();
  }
}
