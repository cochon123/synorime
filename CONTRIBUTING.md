# 🤝 Guide de contribution

Merci de contribuer au projet Synonyme & Rime ! Ce guide vous aidera à démarrer.

## 🎯 Comment contribuer

### Types de contributions acceptées

- 🐛 **Correction de bugs**
- ✨ **Nouvelles fonctionnalités**
- 📝 **Amélioration de la documentation**
- 🎨 **Améliorations de l'interface**
- ⚡ **Optimisations de performance**
- 🧪 **Ajout de tests**
- 🌍 **Traductions** (si internationalisation future)

## 🏗️ Architecture du projet

### Backend (NestJS + Prisma)

```
backend/src/
├── main.ts              # Point d'entrée, config CORS
├── app.module.ts        # Module racine
├── prisma/              # Module Prisma (global)
│   ├── prisma.module.ts
│   └── prisma.service.ts
└── mots/                # Module métier
    ├── mots.module.ts
    ├── mots.controller.ts    # Endpoints REST
    └── mots.service.ts       # Logique métier
```

**Conventions** :
- Utiliser les décorateurs NestJS (`@Injectable`, `@Controller`, etc.)
- Injecter `PrismaService` via DI
- Validation avec `class-validator` (à ajouter)
- DTOs pour les paramètres d'entrée

### Frontend (SvelteKit)

```
frontend/src/
├── routes/
│   └── +page.svelte     # Page principale
├── lib/                 # Composants réutilisables (à créer)
└── app.css              # Styles globaux (optionnel)
```

**Conventions** :
- Composants Svelte avec `<script lang="ts">`
- Types TypeScript pour les props
- CSS dans `<style>` ou classes utilitaires
- Stores Svelte pour l'état partagé (si nécessaire)

### Base de données (Prisma + PostgreSQL)

```
backend/prisma/
├── schema.prisma        # Schéma de la base
├── seed.ts              # Données de démo
└── migrations/          # Historique des migrations
```

**Conventions** :
- Nommer les modèles au singulier PascalCase (`Mot`, `Synset`)
- Utiliser `@@index` pour les colonnes fréquemment recherchées
- Relations explicites avec `@relation`

## 🚀 Setup développement

### 1. Fork et clone

```bash
# Fork sur GitHub, puis :
git clone https://github.com/VOTRE_USERNAME/Synonyme_rime.git
cd Synonyme_rime
```

### 2. Installer les dépendances

```bash
# Backend
cd backend
npm install
cd ..

# Frontend
cd frontend
npm install
cd ..
```

### 3. Démarrer PostgreSQL

```bash
# Avec Docker
sudo docker compose up -d postgres

# Attendre 10 secondes
sleep 10
```

### 4. Initialiser la base

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
npm run seed
cd ..
```

### 5. Démarrer les services

```bash
# Terminal 1 : Backend
cd backend
npm run start:dev

# Terminal 2 : Frontend
cd frontend
npm run dev
```

## 📝 Workflow de contribution

### 1. Créer une branche

```bash
git checkout -b feature/ma-fonctionnalite
# ou
git checkout -b fix/correction-bug
```

**Conventions de nommage** :
- `feature/` : nouvelle fonctionnalité
- `fix/` : correction de bug
- `docs/` : documentation
- `refactor/` : refactoring
- `test/` : ajout de tests
- `style/` : changements cosmétiques

### 2. Développer

**Backend** : Ajouter un endpoint

```typescript
// backend/src/mots/mots.controller.ts
@Get('nouvelle-fonctionnalite')
async nouvelleFonctionnalite(@Query('param') param: string) {
  return this.motsService.nouvelleMethode(param);
}

// backend/src/mots/mots.service.ts
async nouvelleMethode(param: string) {
  // Logique métier
  return await this.prisma.mot.findMany({
    where: { ... },
  });
}
```

**Frontend** : Ajouter une fonctionnalité

```svelte
<!-- frontend/src/routes/+page.svelte -->
<script lang="ts">
  let nouveauParam = '';
  
  async function appelNouvelleAPI() {
    const res = await fetch(`${API_URL}/mots/nouvelle-fonctionnalite?param=${nouveauParam}`);
    const data = await res.json();
    // ...
  }
</script>

<button on:click={appelNouvelleAPI}>
  Nouvelle fonctionnalité
</button>
```

### 3. Tester

```bash
# Tester l'API
./test-api.sh

# Tester manuellement dans le navigateur
http://localhost:5173
```

### 4. Commit

**Convention de commit** (inspirée de Conventional Commits) :

```bash
git add .
git commit -m "feat: ajout de la recherche phonétique approximative"
# ou
git commit -m "fix: correction du calcul de rime pour les mots en -tion"
# ou
git commit -m "docs: ajout d'exemples dans README"
```

**Types de commits** :
- `feat:` nouvelle fonctionnalité
- `fix:` correction de bug
- `docs:` documentation
- `style:` formatage, point-virgules manquants
- `refactor:` refactoring de code
- `test:` ajout de tests
- `chore:` tâches de build, config

### 5. Push et Pull Request

```bash
git push origin feature/ma-fonctionnalite
```

Puis sur GitHub :
1. Créer une Pull Request
2. Décrire les changements
3. Lier les issues concernées (#123)
4. Attendre la review

## 🧪 Tests

### Tests backend (à ajouter)

```bash
cd backend
npm test
```

**Structure des tests** :

```typescript
// backend/src/mots/mots.service.spec.ts
import { Test } from '@nestjs/testing';
import { MotsService } from './mots.service';
import { PrismaService } from '../prisma/prisma.service';

describe('MotsService', () => {
  let service: MotsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [MotsService, PrismaService],
    }).compile();

    service = module.get<MotsService>(MotsService);
  });

  it('should find rimes', async () => {
    const result = await service.trouverRimes('jour');
    expect(result).toBeDefined();
  });
});
```

### Tests frontend (à ajouter)

```bash
cd frontend
npm test
```

## 📋 Checklist avant Pull Request

- [ ] Le code compile sans erreur
- [ ] Les tests passent (si existants)
- [ ] Le code suit les conventions du projet
- [ ] La documentation est à jour
- [ ] Les commentaires sont clairs
- [ ] Pas de `console.log` oubliés
- [ ] Les variables d'environnement sensibles ne sont pas commitées
- [ ] Le `.gitignore` est respecté

## 🎨 Style de code

### TypeScript

- Utiliser TypeScript strict
- Typer explicitement les paramètres et retours
- Éviter `any`, préférer `unknown` si nécessaire
- Utiliser `async/await` plutôt que `.then()`

```typescript
// ✅ Bon
async function trouverRimes(mot: string): Promise<ResultatRecherche[]> {
  const resultats = await this.prisma.mot.findMany({
    where: { rimeSignature: signature },
  });
  return resultats.map((r) => ({ ... }));
}

// ❌ À éviter
async function trouverRimes(mot: any): Promise<any> {
  return this.prisma.mot.findMany({ ... }).then((r: any) => r.map(...));
}
```

### Svelte

- Utiliser `<script lang="ts">`
- Props typées avec TypeScript
- Logique métier dans des fonctions séparées
- Styles scoped dans `<style>`

```svelte
<!-- ✅ Bon -->
<script lang="ts">
  interface Props {
    mot: string;
    onSelect: (mot: string) => void;
  }
  
  let { mot, onSelect }: Props = $props();
  
  function handleClick() {
    onSelect(mot);
  }
</script>

<button on:click={handleClick}>
  {mot}
</button>

<style>
  button {
    /* styles scoped */
  }
</style>
```

## 🐛 Signaler un bug

### Via GitHub Issues

1. Vérifier qu'il n'existe pas déjà
2. Créer une nouvelle issue
3. Utiliser le template (si disponible)

**Informations à fournir** :

- 📝 Description claire du bug
- 🔄 Étapes pour reproduire
- ✅ Résultat attendu
- ❌ Résultat obtenu
- 💻 Environnement (OS, versions Node/Docker)
- 📸 Screenshots si pertinent

**Exemple** :

```markdown
**Description**
La recherche de rimes pour "cœur" ne retourne aucun résultat alors qu'il devrait y avoir "sœur", "peur", etc.

**Reproduction**
1. Aller sur http://localhost:5173
2. Entrer "cœur" dans le champ de recherche
3. Cliquer sur "Rechercher"

**Résultat attendu**
Liste de mots rimant avec "cœur"

**Résultat obtenu**
Message "Aucun résultat trouvé"

**Environnement**
- OS : Ubuntu 22.04
- Node : 20.10.0
- Docker : 24.0.7
```

## 💡 Proposer une fonctionnalité

### Via GitHub Discussions ou Issues

1. Décrire la fonctionnalité souhaitée
2. Expliquer le cas d'usage
3. Proposer une implémentation (optionnel)

**Template** :

```markdown
**Fonctionnalité**
Ajout d'un filtre par catégorie grammaticale (noms, verbes, adjectifs)

**Cas d'usage**
En tant que poète, je veux filtrer les résultats pour n'avoir que des noms, afin de trouver plus rapidement le mot qui convient.

**Proposition d'implémentation**
- Ajouter des boutons de filtre dans l'interface
- Modifier l'endpoint `/api/mots/rime-synonyme` pour accepter un paramètre `categorie`
- Filtrer les résultats dans `motsService.trouverRimes()`

**Complexité estimée**
Moyenne (quelques heures)
```

## 🌟 Bonnes pratiques

### Sécurité

- Ne jamais committer de mots de passe ou clés API
- Utiliser `.env` pour les secrets
- Valider les entrées utilisateur
- Échapper les requêtes SQL (Prisma le fait automatiquement)

### Performance

- Utiliser les index PostgreSQL pour les colonnes recherchées
- Limiter les résultats (LIMIT, OFFSET)
- Éviter les requêtes N+1 (utiliser `include` Prisma)
- Mettre en cache les résultats fréquents (Redis à ajouter)

### Accessibilité

- Utiliser des labels pour les inputs
- Ajouter des `aria-*` attributes
- Support clavier (Tab, Enter, Escape)
- Contraste suffisant pour les textes

## 📚 Ressources

### Documentation officielle

- [NestJS](https://docs.nestjs.com/)
- [Prisma](https://www.prisma.io/docs/)
- [Svelte](https://svelte.dev/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/)

### Outils utiles

- [Prisma Studio](https://www.prisma.io/studio) : GUI pour explorer la DB
- [Postman](https://www.postman.com/) : tester l'API
- [DB Diagram](https://dbdiagram.io/) : visualiser le schéma DB

## 🙏 Remerciements

Merci à tous les contributeurs !

### Comment apparaître dans les contributeurs

Vos contributions seront automatiquement reconnues sur GitHub. Pour être mentionné dans le README :

1. Faire au moins 3 contributions significatives
2. Demander à être ajouté dans une Pull Request

## 📧 Contact

- Issues GitHub : pour bugs et features
- Discussions GitHub : pour questions générales
- Email : (à définir si projet public)

---

**Happy coding ! 🎉**
