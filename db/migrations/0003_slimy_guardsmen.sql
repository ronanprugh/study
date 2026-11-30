ALTER TABLE "study_sets" ADD COLUMN "is_public" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "study_sets" ADD COLUMN "source_set_id" uuid;--> statement-breakpoint
ALTER TABLE "study_sets" ADD CONSTRAINT "study_sets_source_set_id_study_sets_id_fk" FOREIGN KEY ("source_set_id") REFERENCES "public"."study_sets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_sets_public_idx" ON "study_sets" USING btree ("is_public","updated_at");--> statement-breakpoint
CREATE INDEX "study_sets_source_idx" ON "study_sets" USING btree ("user_id","source_set_id");