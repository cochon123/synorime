# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci

# Copier le code source
COPY . .

# Construire l'application pour la production
RUN npm run build

# Stage 2: Production avec adaptateur node
FROM node:20-alpine

WORKDIR /app

# Copier le build et les dépendances de production
COPY --from=builder /app/build ./build
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules

# Exposer le port
EXPOSE 4173

# Démarrer le serveur de prévisualisation
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "4173"]
