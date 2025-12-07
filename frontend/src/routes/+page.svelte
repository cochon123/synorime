<script lang="ts">
	import { onMount } from 'svelte';

	// État de l'application
	let mode: 'simple' | 'avance' | 'debug' = 'simple';
	let motSimple = '';
	let motRime = '';
	let motSynonyme = '';
	let resultats: any[] = [];
	let loading = false;
	let rechercheFaite = false;
	let stats: any = null;
	let erreur = '';

	// État debug
	let motDebug = '';
	let synonymes: any[] = [];
	let rimes: any[] = [];
	let intersection: any[] = [];
	let debugLoading = false;
	let debugFaite = false;

	// Options de tri
	let triPar: 'alphabetique' | 'syllabes' | 'frequence' | 'categorie' = 'frequence';
	let triOrdre: 'asc' | 'desc' = 'desc';

	const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

	onMount(async () => {
		try {
			const res = await fetch(`${API_URL}/mots/stats`);
			stats = await res.json();
		} catch (e) {
			console.error('Erreur chargement stats:', e);
		}
	});

	async function rechercher() {
		if (mode === 'simple' && !motSimple.trim()) return;
		if (mode === 'avance' && (!motRime.trim() || !motSynonyme.trim())) return;

		loading = true;
		rechercheFaite = false;
		resultats = [];
		erreur = '';

		try {
			let url: string;
			if (mode === 'simple') {
				url = `${API_URL}/mots/rime-synonyme?mot=${encodeURIComponent(motSimple.trim())}`;
			} else {
				url = `${API_URL}/mots/rime-synonyme?motRime=${encodeURIComponent(motRime.trim())}&motSynonyme=${encodeURIComponent(motSynonyme.trim())}`;
			}

			const res = await fetch(url);
			const data = await res.json();

			// Animation de chargement
			await new Promise((r) => setTimeout(r, 800));

			if (data.resultats) {
				resultats = trierResultats(data.resultats);
			}
			rechercheFaite = true;
		} catch (e) {
			erreur = 'Erreur de connexion au serveur';
			console.error(e);
		} finally {
			loading = false;
		}
	}

	function trierResultats(res: any[]): any[] {
		const sorted = [...res];
		sorted.sort((a, b) => {
			let comparison = 0;
			switch (triPar) {
				case 'alphabetique':
					comparison = a.mot.localeCompare(b.mot, 'fr');
					break;
				case 'syllabes':
					comparison = (a.nbSyllabes || 1) - (b.nbSyllabes || 1);
					break;
				case 'frequence':
					comparison = (b.frequence || 0) - (a.frequence || 0);
					break;
				case 'categorie':
					comparison = (a.categorie || '').localeCompare(b.categorie || '');
					break;
			}
			return triOrdre === 'asc' ? comparison : -comparison;
		});
		return sorted;
	}

	function changerTri(nouveauTri: typeof triPar) {
		if (triPar === nouveauTri) {
			triOrdre = triOrdre === 'asc' ? 'desc' : 'asc';
		} else {
			triPar = nouveauTri;
			triOrdre = nouveauTri === 'alphabetique' ? 'asc' : 'desc';
		}
		if (resultats.length > 0) {
			resultats = trierResultats(resultats);
		}
	}

	function getCategorieLabel(cat: string): string {
		const labels: Record<string, string> = {
			NOM: 'Nom',
			VER: 'Verbe',
			ADJ: 'Adjectif',
			ADV: 'Adverbe',
			PRO: 'Pronom',
			ART: 'Article',
			PRE: 'Préposition',
			CON: 'Conjonction',
			AUT: 'Autre'
		};
		return labels[cat] || cat || '?';
	}

	function getCategorieColor(cat: string): string {
		const colors: Record<string, string> = {
			NOM: '#3b82f6',
			VER: '#10b981',
			ADJ: '#f59e0b',
			ADV: '#8b5cf6',
			PRO: '#ec4899',
			ART: '#6b7280',
			PRE: '#14b8a6',
			CON: '#f97316',
			AUT: '#64748b'
		};
		return colors[cat] || '#64748b';
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') rechercher();
	}

	async function rechercherDebug() {
		if (!motDebug.trim()) return;

		debugLoading = true;
		debugFaite = false;
		synonymes = [];
		rimes = [];
		intersection = [];
		erreur = '';

		try {
			// Récupérer les synonymes
			const synRes = await fetch(`${API_URL}/mots/synonymes?mot=${encodeURIComponent(motDebug.trim())}`);
			const synData = await synRes.json();
			synonymes = synData.resultats || [];

			// Récupérer les rimes
			const rimRes = await fetch(`${API_URL}/mots/rimes?mot=${encodeURIComponent(motDebug.trim())}`);
			const rimData = await rimRes.json();
			rimes = rimData.resultats || [];

			// Récupérer l'intersection
			const intRes = await fetch(`${API_URL}/mots/rime-synonyme?mot=${encodeURIComponent(motDebug.trim())}`);
			const intData = await intRes.json();
			intersection = intData.resultats || [];

			debugFaite = true;
		} catch (e) {
			erreur = 'Erreur de connexion au serveur';
			console.error(e);
		} finally {
			debugLoading = false;
		}
	}

</script>

<svelte:head>
	<title>Synonyme & Rime | Trouvez le mot parfait</title>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Inter:wght@300;400;500;600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="app">
	<!-- Image de fond Tour Eiffel -->
	<div class="background-image"></div>
	<div class="background-overlay"></div>

	<!-- Contenu principal -->
	<main class="container">
		<!-- Header -->
		<header class="header">
			<h1 class="title">
				<span class="title-icon">✨</span>
				Synonyme & Rime
			</h1>
			<p class="subtitle">Trouvez le mot parfait pour vos poèmes</p>
		</header>

		<!-- Zone de recherche -->
		<section class="search-section">
			<!-- Toggle Mode -->
			<div class="mode-toggle">
				<button
					class="toggle-btn"
					class:active={mode === 'simple'}
					on:click={() => (mode = 'simple')}
				>
					<span class="toggle-icon">🎯</span>
					Simple
				</button>
				<button
					class="toggle-btn"
					class:active={mode === 'avance'}
					on:click={() => (mode = 'avance')}
				>
					<span class="toggle-icon">⚡</span>
					Avancé
				</button>
				<button
					class="toggle-btn"
					class:active={mode === 'debug'}
					on:click={() => (mode = 'debug')}
				>
					<span class="toggle-icon">🔧</span>
					Debug
				</button>
			</div>

			<!-- Formulaire de recherche -->
			<div class="search-form">
				{#if mode === 'simple'}
					<div class="input-group">
						<label for="mot-simple">Entrez un mot</label>
						<input
							id="mot-simple"
							type="text"
							bind:value={motSimple}
							on:keydown={handleKeydown}
							placeholder="Ex: amour, joie, liberté..."
							autocomplete="off"
						/>
						<p class="input-hint">
							Trouve des mots qui <strong>riment</strong> et sont <strong>synonymes</strong> de votre
							mot
						</p>
					</div>
					<button class="search-btn" on:click={rechercher} disabled={loading}>
						{#if loading}
							<span class="spinner"></span>
							Recherche...
						{:else}
							<span class="search-icon">🔍</span>
							Rechercher
						{/if}
					</button>
				{:else if mode === 'avance'}
					<div class="input-row">
						<div class="input-group">
							<label for="mot-rime">Rime avec</label>
							<input
								id="mot-rime"
								type="text"
								bind:value={motRime}
								on:keydown={handleKeydown}
								placeholder="Ex: jour, fleur..."
								autocomplete="off"
							/>
						</div>
						<div class="input-separator">+</div>
						<div class="input-group">
							<label for="mot-synonyme">Synonyme de</label>
							<input
								id="mot-synonyme"
								type="text"
								bind:value={motSynonyme}
								on:keydown={handleKeydown}
								placeholder="Ex: amour, bonheur..."
								autocomplete="off"
							/>
						</div>
					</div>
					<p class="input-hint">
						Trouve des mots qui <strong>riment</strong> avec le premier et sont
						<strong>synonymes</strong> du second
					</p>
					<button class="search-btn" on:click={rechercher} disabled={loading}>
						{#if loading}
							<span class="spinner"></span>
							Recherche...
						{:else}
							<span class="search-icon">🔍</span>
							Rechercher
						{/if}
					</button>
				{:else if mode === 'debug'}
					<div class="input-group">
						<label for="mot-debug">Mot à analyser</label>
						<input
							id="mot-debug"
							type="text"
							bind:value={motDebug}
							on:keydown={(e) => e.key === 'Enter' && rechercherDebug()}
							placeholder="Ex: amour, liberté..."
							autocomplete="off"
						/>
						<p class="input-hint">
							Affiche les synonymes, les rimes, et leur intersection.
						</p>
					</div>
					<button class="search-btn" on:click={rechercherDebug} disabled={debugLoading}>
						{#if debugLoading}
							<span class="spinner"></span>
							Analyse...
						{:else}
							<span class="search-icon">🔧</span>
							Analyser
						{/if}
					</button>
				{/if}
			</div>
		</section>

		<!-- Erreur -->
		{#if erreur}
			<div class="error-message">
				<span>⚠️</span>
				{erreur}
			</div>
		{/if}

		<!-- Mode Debug: Trois panneaux -->
		{#if mode === 'debug' && debugFaite}
			<section class="debug-section">
				<div class="debug-panels">
					<!-- Panneau gauche: Synonymes -->
					<div class="debug-panel panel-synonymes">
						<h2 class="panel-title">Synonymes</h2>
						<div class="panel-count">{synonymes.length}</div>
						<div class="panel-content">
							{#if synonymes.length > 0}
								<div class="word-list">
									{#each synonymes as item}
										<div class="word-item">
											<span class="word-text">{item.mot}</span>
											{#if item.categorie}
												<span class="word-cat" style="background-color: {getCategorieColor(item.categorie)}">
													{getCategorieLabel(item.categorie)}
												</span>
											{/if}
										</div>
									{/each}
								</div>
							{:else}
								<p class="panel-empty">Aucun synonyme trouvé</p>
							{/if}
						</div>
					</div>

					<!-- Panneau centre: Intersection -->
					<div class="debug-panel panel-intersection">
						<h2 class="panel-title">Intersection</h2>
						<div class="panel-count highlight">{intersection.length}</div>
						<div class="panel-content">
							{#if intersection.length > 0}
								<div class="word-list">
									{#each intersection as item}
										<div class="word-item highlight">
											<span class="word-text">{item.mot}</span>
											{#if item.categorie}
												<span class="word-cat" style="background-color: {getCategorieColor(item.categorie)}">
													{getCategorieLabel(item.categorie)}
												</span>
											{/if}
										</div>
									{/each}
								</div>
							{:else}
								<p class="panel-empty">Aucune intersection trouvée ⚠️</p>
							{/if}
						</div>
					</div>

					<!-- Panneau droit: Rimes -->
					<div class="debug-panel panel-rimes">
						<h2 class="panel-title">Rimes</h2>
						<div class="panel-count">{rimes.length}</div>
						<div class="panel-content">
							{#if rimes.length > 0}
								<div class="word-list">
									{#each rimes as item}
										<div class="word-item">
											<span class="word-text">{item.mot}</span>
											{#if item.categorie}
												<span class="word-cat" style="background-color: {getCategorieColor(item.categorie)}">
													{getCategorieLabel(item.categorie)}
												</span>
											{/if}
										</div>
									{/each}
								</div>
							{:else}
								<p class="panel-empty">Aucune rime trouvée</p>
							{/if}
						</div>
					</div>
				</div>

				<!-- Statistiques de débogage -->
				<div class="debug-stats">
					<h3>Analyse</h3>
					<div class="stats-grid">
						<div class="stat-item">
							<span class="stat-label">Synonymes totaux:</span>
							<span class="stat-value">{synonymes.length}</span>
						</div>
						<div class="stat-item">
							<span class="stat-label">Rimes totales:</span>
							<span class="stat-value">{rimes.length}</span>
						</div>
						<div class="stat-item">
							<span class="stat-label">Intersection:</span>
							<span class="stat-value highlight">{intersection.length}</span>
						</div>
						<div class="stat-item">
							<span class="stat-label">% d'intersection (syn/rim):</span>
							<span class="stat-value">
								{rimes.length > 0 ? ((intersection.length / rimes.length) * 100).toFixed(1) : 0}%
							</span>
						</div>
					</div>
				</div>
			</section>
		{/if}

		<!-- Résultats normal -->
		{#if mode !== 'debug' && rechercheFaite}
			<section class="results-section">
				<div class="results-header">
					<h2>
						{#if resultats.length > 0}
							<span class="results-count">{resultats.length}</span>
							{resultats.length === 1 ? 'mot trouvé' : 'mots trouvés'}
						{:else}
							Aucun résultat
						{/if}
					</h2>

					{#if resultats.length > 1}
						<div class="sort-options">
							<span class="sort-label">Trier par :</span>
							<button
								class="sort-btn"
								class:active={triPar === 'frequence'}
								on:click={() => changerTri('frequence')}
							>
								Fréquence {triPar === 'frequence' ? (triOrdre === 'desc' ? '↓' : '↑') : ''}
							</button>
							<button
								class="sort-btn"
								class:active={triPar === 'alphabetique'}
								on:click={() => changerTri('alphabetique')}
							>
								A-Z {triPar === 'alphabetique' ? (triOrdre === 'asc' ? '↓' : '↑') : ''}
							</button>
							<button
								class="sort-btn"
								class:active={triPar === 'syllabes'}
								on:click={() => changerTri('syllabes')}
							>
								Syllabes {triPar === 'syllabes' ? (triOrdre === 'asc' ? '↓' : '↑') : ''}
							</button>
							<button
								class="sort-btn"
								class:active={triPar === 'categorie'}
								on:click={() => changerTri('categorie')}
							>
								Catégorie {triPar === 'categorie' ? (triOrdre === 'asc' ? '↓' : '↑') : ''}
							</button>
						</div>
					{/if}
				</div>

				{#if resultats.length > 0}
					<div class="results-grid">
						{#each resultats as resultat, i}
							<div class="result-card" style="--delay: {i * 0.05}s">
								<span class="result-word">{resultat.mot}</span>
								<div class="result-details">
									<span
										class="result-category"
										style="background-color: {getCategorieColor(resultat.categorie)}"
									>
										{getCategorieLabel(resultat.categorie)}
									</span>
									<span class="result-syllables">
										{resultat.nbSyllabes || '?'} syll.
									</span>
								</div>
								{#if resultat.phonetique}
									<span class="result-phonetic">/{resultat.phonetique}/</span>
								{/if}
							</div>
						{/each}
					</div>
				{:else}
					<div class="no-results">
						<span class="no-results-icon">🤔</span>
						<p>Aucun mot ne correspond à votre recherche.</p>
						<p class="no-results-hint">
							Essayez le <strong>mode avancé</strong> pour plus de possibilités !
						</p>
					</div>
				{/if}
			</section>
		{/if}

		<!-- Section explicative -->
		<section class="info-section">
			<div class="info-card">
				<h3>📖 Comment ça marche ?</h3>
				<div class="info-content">
					<div class="info-item">
						<span class="info-number">1</span>
						<div>
							<strong>Mode Simple</strong>
							<p>
								Entrez un seul mot. L'application trouve tous les mots qui riment avec ce mot ET qui
								en sont des synonymes. Parfait pour enrichir votre vocabulaire poétique !
							</p>
						</div>
					</div>
					<div class="info-item">
						<span class="info-number">2</span>
						<div>
							<strong>Mode Avancé</strong>
							<p>
								Entrez deux mots différents. Trouvez des mots qui riment avec le premier ET sont
								synonymes du second. Idéal quand vous cherchez une rime précise avec un sens
								particulier.
							</p>
						</div>
					</div>
				</div>
			</div>

			<div class="info-card">
				<h3>🔬 La technologie derrière</h3>
				<div class="info-content tech-content">
					<div class="tech-item">
						<span class="tech-icon">📚</span>
						<div>
							<strong>Lexique.org</strong>
							<p>
								Base de données lexicale française contenant <strong>142 000+ mots</strong> avec
								leur transcription phonétique, permettant de calculer les rimes avec précision.
							</p>
						</div>
					</div>
					<div class="tech-item">
						<span class="tech-icon">🔗</span>
						<div>
							<strong>WOLF (WordNet Libre du Français)</strong>
							<p>
								Réseau sémantique de <strong>56 000+ synsets</strong> (groupes de synonymes) développé
								par l'INRIA, permettant de trouver les relations entre les mots.
							</p>
						</div>
					</div>
					<div class="tech-item">
						<span class="tech-icon">⚡</span>
						<div>
							<strong>Stack Moderne</strong>
							<p>
								Backend NestJS + PostgreSQL pour des requêtes ultra-rapides. Frontend Svelte pour
								une expérience fluide et réactive.
							</p>
						</div>
					</div>
				</div>
			</div>
		</section>

		<!-- Stats -->
		{#if stats}
			<section class="stats-section">
				<div class="stat-item">
					<span class="stat-number">{stats.nombreMots?.toLocaleString('fr-FR')}</span>
					<span class="stat-label">mots français</span>
				</div>
				<div class="stat-item">
					<span class="stat-number">{stats.nombreSynsets?.toLocaleString('fr-FR')}</span>
					<span class="stat-label">groupes de synonymes</span>
				</div>
				<div class="stat-item">
					<span class="stat-number">{stats.nombreLiaisons?.toLocaleString('fr-FR')}</span>
					<span class="stat-label">relations sémantiques</span>
				</div>
			</section>
		{/if}

		<!-- Footer -->
		<footer class="footer">
			<p>
				Fait avec <span class="heart">❤️</span> pour les poètes et amateurs de mots
			</p>
			<p class="footer-credits">
				Données : <a href="http://www.lexique.org/" target="_blank" rel="noopener">Lexique.org</a> &
				<a href="https://gforge.inria.fr/projects/wolf/" target="_blank" rel="noopener">WOLF</a>
			</p>
		</footer>
	</main>
</div>

<style>
	/* ===== Variables ===== */
	:global(:root) {
		--color-primary: #1e3a5f;
		--color-primary-light: #2d4a6f;
		--color-accent: #c9a227;
		--color-accent-light: #dbb94d;
		--color-bg: #0a1628;
		--color-card: rgba(255, 255, 255, 0.08);
		--color-card-hover: rgba(255, 255, 255, 0.12);
		--color-text: #ffffff;
		--color-text-muted: rgba(255, 255, 255, 0.7);
		--color-border: rgba(255, 255, 255, 0.1);
		--font-display: 'Playfair Display', Georgia, serif;
		--font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
		--radius-sm: 8px;
		--radius-md: 12px;
		--radius-lg: 20px;
		--shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.2);
		--shadow-md: 0 4px 20px rgba(0, 0, 0, 0.3);
		--shadow-lg: 0 8px 40px rgba(0, 0, 0, 0.4);
	}

	/* ===== Reset & Base ===== */
	:global(*) {
		margin: 0;
		padding: 0;
		box-sizing: border-box;
	}

	:global(body) {
		font-family: var(--font-body);
		background: var(--color-bg);
		color: var(--color-text);
		line-height: 1.6;
		min-height: 100vh;
	}

	/* ===== App Container ===== */
	.app {
		min-height: 100vh;
		position: relative;
		overflow-x: hidden;
	}

	.background-image {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-image: url('https://images.unsplash.com/photo-1511739001486-6bfe10ce65f4?q=80&w=1920&auto=format&fit=crop');
		background-size: cover;
		background-position: center;
		background-attachment: fixed;
		z-index: -2;
	}

	.background-overlay {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: linear-gradient(
			180deg,
			rgba(10, 22, 40, 0.85) 0%,
			rgba(10, 22, 40, 0.92) 50%,
			rgba(10, 22, 40, 0.98) 100%
		);
		z-index: -1;
	}

	.container {
		max-width: 900px;
		margin: 0 auto;
		padding: 2rem 1.5rem;
		position: relative;
		z-index: 1;
	}

	/* ===== Header ===== */
	.header {
		text-align: center;
		margin-bottom: 3rem;
		animation: fadeInDown 0.8s ease-out;
	}

	.title {
		font-family: var(--font-display);
		font-size: clamp(2.5rem, 6vw, 3.5rem);
		font-weight: 700;
		color: var(--color-text);
		margin-bottom: 0.5rem;
		text-shadow: 0 2px 20px rgba(0, 0, 0, 0.3);
	}

	.title-icon {
		display: inline-block;
		animation: sparkle 2s ease-in-out infinite;
	}

	.subtitle {
		font-size: 1.2rem;
		color: var(--color-text-muted);
		font-weight: 300;
	}

	/* ===== Search Section ===== */
	.search-section {
		background: var(--color-card);
		backdrop-filter: blur(20px);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		padding: 2rem;
		margin-bottom: 2rem;
		box-shadow: var(--shadow-lg);
		animation: fadeInUp 0.8s ease-out 0.2s both;
	}

	/* Mode Toggle */
	.mode-toggle {
		display: flex;
		justify-content: center;
		gap: 0.5rem;
		margin-bottom: 2rem;
		background: rgba(0, 0, 0, 0.2);
		padding: 0.5rem;
		border-radius: var(--radius-md);
	}

	.toggle-btn {
		flex: 1;
		max-width: 150px;
		padding: 0.75rem 1.5rem;
		border: none;
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text-muted);
		font-size: 1rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.3s ease;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}

	.toggle-btn:hover {
		color: var(--color-text);
	}

	.toggle-btn.active {
		background: var(--color-accent);
		color: var(--color-bg);
		box-shadow: var(--shadow-sm);
	}

	.toggle-icon {
		font-size: 1.1rem;
	}

	/* Search Form */
	.search-form {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.input-row {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
	}

	.input-separator {
		font-size: 2rem;
		color: var(--color-accent);
		padding-top: 2rem;
		font-weight: 300;
	}

	.input-group {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.input-group label {
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.input-group input {
		width: 100%;
		padding: 1rem 1.25rem;
		font-size: 1.1rem;
		border: 2px solid var(--color-border);
		border-radius: var(--radius-md);
		background: rgba(255, 255, 255, 0.05);
		color: var(--color-text);
		transition: all 0.3s ease;
	}

	.input-group input::placeholder {
		color: rgba(255, 255, 255, 0.4);
	}

	.input-group input:focus {
		outline: none;
		border-color: var(--color-accent);
		background: rgba(255, 255, 255, 0.1);
		box-shadow: 0 0 0 4px rgba(201, 162, 39, 0.2);
	}

	.input-hint {
		text-align: center;
		font-size: 0.9rem;
		color: var(--color-text-muted);
	}

	.input-hint strong {
		color: var(--color-accent);
	}

	/* Search Button */
	.search-btn {
		padding: 1rem 2rem;
		font-size: 1.1rem;
		font-weight: 600;
		border: none;
		border-radius: var(--radius-md);
		background: linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-light) 100%);
		color: var(--color-bg);
		cursor: pointer;
		transition: all 0.3s ease;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		box-shadow: var(--shadow-md);
	}

	.search-btn:hover:not(:disabled) {
		transform: translateY(-2px);
		box-shadow: var(--shadow-lg), 0 0 30px rgba(201, 162, 39, 0.3);
	}

	.search-btn:active:not(:disabled) {
		transform: translateY(0);
	}

	.search-btn:disabled {
		opacity: 0.7;
		cursor: not-allowed;
	}

	.search-icon {
		font-size: 1.2rem;
	}

	/* Spinner */
	.spinner {
		width: 20px;
		height: 20px;
		border: 2px solid transparent;
		border-top-color: currentColor;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	/* ===== Error ===== */
	.error-message {
		background: rgba(239, 68, 68, 0.2);
		border: 1px solid rgba(239, 68, 68, 0.4);
		color: #fca5a5;
		padding: 1rem 1.5rem;
		border-radius: var(--radius-md);
		margin-bottom: 2rem;
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	/* ===== Results ===== */
	.results-section {
		background: var(--color-card);
		backdrop-filter: blur(20px);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		padding: 2rem;
		margin-bottom: 2rem;
		box-shadow: var(--shadow-lg);
		animation: fadeInUp 0.5s ease-out;
	}

	.results-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		margin-bottom: 1.5rem;
		padding-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
	}

	.results-header h2 {
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 600;
	}

	.results-count {
		color: var(--color-accent);
		font-size: 2rem;
		margin-right: 0.25rem;
	}

	.sort-options {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.sort-label {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}

	.sort-btn {
		padding: 0.4rem 0.75rem;
		font-size: 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.sort-btn:hover {
		border-color: var(--color-accent);
		color: var(--color-text);
	}

	.sort-btn.active {
		background: var(--color-accent);
		border-color: var(--color-accent);
		color: var(--color-bg);
	}

	/* Results Grid */
	.results-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 1rem;
	}

	.result-card {
		background: var(--color-card-hover);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		transition: all 0.3s ease;
		animation: fadeInScale 0.4s ease-out calc(var(--delay)) both;
	}

	.result-card:hover {
		transform: translateY(-4px);
		border-color: var(--color-accent);
		box-shadow: var(--shadow-md), 0 0 20px rgba(201, 162, 39, 0.1);
	}

	.result-word {
		font-family: var(--font-display);
		font-size: 1.3rem;
		font-weight: 600;
		color: var(--color-text);
	}

	.result-details {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.result-category {
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		padding: 0.2rem 0.5rem;
		border-radius: 4px;
		color: white;
	}

	.result-syllables {
		font-size: 0.8rem;
		color: var(--color-text-muted);
	}

	.result-phonetic {
		font-size: 0.85rem;
		color: var(--color-text-muted);
		font-style: italic;
	}

	/* No Results */
	.no-results {
		text-align: center;
		padding: 3rem 1rem;
	}

	.no-results-icon {
		font-size: 4rem;
		display: block;
		margin-bottom: 1rem;
	}

	.no-results p {
		color: var(--color-text-muted);
		margin-bottom: 0.5rem;
	}

	.no-results-hint strong {
		color: var(--color-accent);
	}

	/* ===== Info Section ===== */
	.info-section {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		margin-bottom: 2rem;
	}

	.info-card {
		background: var(--color-card);
		backdrop-filter: blur(20px);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		padding: 2rem;
		animation: fadeInUp 0.8s ease-out 0.4s both;
	}

	.info-card h3 {
		font-family: var(--font-display);
		font-size: 1.4rem;
		margin-bottom: 1.5rem;
		color: var(--color-text);
	}

	.info-content {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.info-item {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
	}

	.info-number {
		width: 36px;
		height: 36px;
		background: var(--color-accent);
		color: var(--color-bg);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		flex-shrink: 0;
	}

	.info-item strong {
		display: block;
		margin-bottom: 0.25rem;
		color: var(--color-text);
	}

	.info-item p {
		font-size: 0.95rem;
		color: var(--color-text-muted);
		line-height: 1.5;
	}

	.tech-content {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
		gap: 1.5rem;
	}

	.tech-item {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
	}

	.tech-icon {
		font-size: 2rem;
		flex-shrink: 0;
	}

	.tech-item strong {
		color: var(--color-accent);
	}

	/* ===== Stats ===== */
	.stats-section {
		display: flex;
		justify-content: center;
		gap: 3rem;
		flex-wrap: wrap;
		padding: 2rem;
		background: var(--color-card);
		backdrop-filter: blur(20px);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		margin-bottom: 2rem;
		animation: fadeInUp 0.8s ease-out 0.6s both;
	}

	.stat-item {
		text-align: center;
	}

	.stat-number {
		display: block;
		font-family: var(--font-display);
		font-size: 2.5rem;
		font-weight: 700;
		color: var(--color-accent);
		line-height: 1;
	}

	.stat-label {
		font-size: 0.9rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	/* ===== Footer ===== */
	.footer {
		text-align: center;
		padding: 2rem 0;
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}

	.heart {
		color: #ef4444;
		animation: heartbeat 1.5s ease-in-out infinite;
	}

	.footer-credits {
		margin-top: 0.5rem;
		font-size: 0.8rem;
	}

	.footer-credits a {
		color: var(--color-accent);
		text-decoration: none;
	}

	.footer-credits a:hover {
		text-decoration: underline;
	}

	/* ===== Animations ===== */
	@keyframes fadeInDown {
		from {
			opacity: 0;
			transform: translateY(-30px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	/* ===== Debug Mode ===== */
	.debug-section {
		margin-bottom: 2rem;
		animation: fadeInUp 0.6s ease-out 0.2s both;
	}

	.debug-panels {
		display: grid;
		grid-template-columns: 1fr 1fr 1fr;
		gap: 1.5rem;
		margin-bottom: 2rem;
	}

	.debug-panel {
		background: var(--color-card);
		backdrop-filter: blur(20px);
		border: 2px solid var(--color-border);
		border-radius: var(--radius-lg);
		padding: 1.5rem;
		display: flex;
		flex-direction: column;
		min-height: 400px;
	}

	.debug-panel.panel-synonymes {
		border-color: #3b82f6;
	}

	.debug-panel.panel-rimes {
		border-color: #f59e0b;
	}

	.debug-panel.panel-intersection {
		border-color: #10b981;
		background: linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(16, 185, 129, 0.02) 100%),
			var(--color-card);
	}

	.panel-title {
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 600;
		margin-bottom: 0.5rem;
		color: var(--color-text);
	}

	.panel-count {
		display: inline-block;
		background: var(--color-accent);
		color: var(--color-bg-dark);
		font-weight: 700;
		font-size: 1.2rem;
		padding: 0.5rem 1rem;
		border-radius: 0.5rem;
		margin-bottom: 1rem;
	}

	.panel-count.highlight {
		background: #10b981;
		color: white;
		font-size: 1.4rem;
	}

	.panel-content {
		flex: 1;
		overflow-y: auto;
		padding-right: 0.5rem;
	}

	.panel-content::-webkit-scrollbar {
		width: 6px;
	}

	.panel-content::-webkit-scrollbar-track {
		background: rgba(255, 255, 255, 0.05);
		border-radius: 3px;
	}

	.panel-content::-webkit-scrollbar-thumb {
		background: rgba(255, 255, 255, 0.2);
		border-radius: 3px;
	}

	.panel-content::-webkit-scrollbar-thumb:hover {
		background: rgba(255, 255, 255, 0.3);
	}

	.word-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.word-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.75rem;
		background: rgba(255, 255, 255, 0.03);
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 0.5rem;
		transition: all 0.2s ease;
		font-size: 0.95rem;
	}

	.word-item:hover {
		background: rgba(255, 255, 255, 0.08);
		border-color: rgba(255, 255, 255, 0.2);
	}

	.word-item.highlight {
		background: rgba(16, 185, 129, 0.1);
		border-color: rgba(16, 185, 129, 0.3);
	}

	.word-text {
		font-weight: 500;
		color: var(--color-accent);
		flex: 1;
	}

	.word-cat {
		font-size: 0.75rem;
		padding: 0.25rem 0.5rem;
		border-radius: 0.25rem;
		color: white;
		font-weight: 600;
	}

	.panel-empty {
		text-align: center;
		color: var(--color-text-muted);
		padding: 2rem 1rem;
		font-size: 0.95rem;
	}

	.debug-stats {
		background: var(--color-card);
		backdrop-filter: blur(20px);
		border: 2px solid var(--color-border);
		border-radius: var(--radius-lg);
		padding: 1.5rem;
	}

	.debug-stats h3 {
		font-family: var(--font-display);
		font-size: 1.3rem;
		font-weight: 600;
		margin-bottom: 1rem;
		color: var(--color-text);
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 1rem;
	}

	.debug-stats .stat-item {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem;
		background: rgba(255, 255, 255, 0.03);
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 0.5rem;
		text-align: left;
	}

	.stat-label {
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}

	.stat-value {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.5rem;
		color: var(--color-accent);
	}

	.stat-value.highlight {
		color: #10b981;
		font-size: 1.8rem;
	}

	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(30px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes fadeInScale {
		from {
			opacity: 0;
			transform: scale(0.8);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes sparkle {
		0%,
		100% {
			transform: scale(1) rotate(0deg);
		}
		50% {
			transform: scale(1.1) rotate(5deg);
		}
	}

	@keyframes heartbeat {
		0%,
		100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.2);
		}
	}

	/* ===== Responsive ===== */
	@media (max-width: 640px) {
		.container {
			padding: 1rem;
		}

		.search-section,
		.info-card,
		.stats-section {
			padding: 1.5rem;
		}

		.input-row {
			flex-direction: column;
		}

		.input-separator {
			text-align: center;
			padding: 0.5rem 0;
		}

		.results-header {
			flex-direction: column;
			text-align: center;
		}

		.sort-options {
			justify-content: center;
		}

		.results-grid {
			grid-template-columns: 1fr;
		}

		.stats-section {
			gap: 1.5rem;
		}

		.stat-number {
			font-size: 2rem;
		}

		.tech-content {
			grid-template-columns: 1fr;
		}

		.debug-panels {
			grid-template-columns: 1fr;
		}

		.debug-panel {
			min-height: auto;
		}

		.stats-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
