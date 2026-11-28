ALTER TABLE "financial_entries" DROP CONSTRAINT IF EXISTS "financial_entries_source_document_id_documents_id_fk";--> statement-breakpoint
ALTER TABLE "financial_entries" DROP COLUMN IF EXISTS "source_document_id";
