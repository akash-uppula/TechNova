-- AlterTable
ALTER TABLE "InstituteMembership"
ADD COLUMN "branchId" UUID;

-- AddForeignKey
ALTER TABLE "InstituteMembership"
ADD CONSTRAINT "InstituteMembership_branchId_fkey"
FOREIGN KEY ("branchId")
REFERENCES "Branch"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;