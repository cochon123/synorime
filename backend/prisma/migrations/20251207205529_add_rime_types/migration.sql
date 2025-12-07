/*
  Warnings:

  - Added the required column `rimePauvre` to the `Mot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rimeRiche` to the `Mot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rimeSuffisante` to the `Mot` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Mot" ADD COLUMN     "rimePauvre" TEXT NOT NULL,
ADD COLUMN     "rimeRiche" TEXT NOT NULL,
ADD COLUMN     "rimeSuffisante" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Mot_rimeRiche_idx" ON "Mot"("rimeRiche");

-- CreateIndex
CREATE INDEX "Mot_rimeSuffisante_idx" ON "Mot"("rimeSuffisante");

-- CreateIndex
CREATE INDEX "Mot_rimePauvre_idx" ON "Mot"("rimePauvre");
