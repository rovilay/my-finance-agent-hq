DO $$ BEGIN
  CREATE TYPE "public"."tax_slip_type" AS ENUM('T4', 'T5', 'T4A', 'T2202');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "financial_slips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_id" uuid NOT NULL,
	"type" "tax_slip_type" NOT NULL,
	"employer_name" text NOT NULL,
	"tax_year" text NOT NULL,
	"slip_date" timestamp NOT NULL,
	"source_document_id" uuid,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "financial_entries" ADD COLUMN IF NOT EXISTS "slip_id" uuid;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "financial_slips" ADD CONSTRAINT "financial_slips_entity_id_fiscal_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."fiscal_entities"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "financial_slips" ADD CONSTRAINT "financial_slips_source_document_id_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."documents"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "financial_entries" ADD CONSTRAINT "financial_entries_slip_id_financial_slips_id_fk" FOREIGN KEY ("slip_id") REFERENCES "public"."financial_slips"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
