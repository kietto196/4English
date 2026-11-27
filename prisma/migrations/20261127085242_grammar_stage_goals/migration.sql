-- AlterTable
ALTER TABLE "GrammarTopic" ADD COLUMN     "goals" TEXT[],
ADD COLUMN     "stage" INTEGER NOT NULL DEFAULT 1;
