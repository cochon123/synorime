-- CreateTable
CREATE TABLE "Mot" (
    "id" SERIAL NOT NULL,
    "orthographe" TEXT NOT NULL,
    "phonetique" TEXT NOT NULL,
    "rimeSignature" TEXT NOT NULL,
    "nbSyllabes" INTEGER NOT NULL DEFAULT 1,
    "categorie" TEXT,
    "frequence" DOUBLE PRECISION,

    CONSTRAINT "Mot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Synset" (
    "id" SERIAL NOT NULL,
    "synsetId" TEXT NOT NULL,
    "definition" TEXT,

    CONSTRAINT "Synset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MotSynset" (
    "id" SERIAL NOT NULL,
    "mot" TEXT NOT NULL,
    "synsetId" INTEGER NOT NULL,

    CONSTRAINT "MotSynset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Mot_orthographe_idx" ON "Mot"("orthographe");

-- CreateIndex
CREATE INDEX "Mot_rimeSignature_idx" ON "Mot"("rimeSignature");

-- CreateIndex
CREATE INDEX "Mot_phonetique_idx" ON "Mot"("phonetique");

-- CreateIndex
CREATE UNIQUE INDEX "Mot_orthographe_categorie_key" ON "Mot"("orthographe", "categorie");

-- CreateIndex
CREATE UNIQUE INDEX "Synset_synsetId_key" ON "Synset"("synsetId");

-- CreateIndex
CREATE INDEX "MotSynset_mot_idx" ON "MotSynset"("mot");

-- CreateIndex
CREATE INDEX "MotSynset_synsetId_idx" ON "MotSynset"("synsetId");

-- CreateIndex
CREATE UNIQUE INDEX "MotSynset_mot_synsetId_key" ON "MotSynset"("mot", "synsetId");

-- AddForeignKey
ALTER TABLE "MotSynset" ADD CONSTRAINT "MotSynset_synsetId_fkey" FOREIGN KEY ("synsetId") REFERENCES "Synset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
