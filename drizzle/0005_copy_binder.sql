ALTER TABLE "copies" ADD COLUMN "binder" text;--> statement-breakpoint
ALTER TABLE "copies" ADD COLUMN "page" smallint;--> statement-breakpoint
ALTER TABLE "copies" ADD COLUMN "pocket" smallint;--> statement-breakpoint
ALTER TABLE "copies" ADD COLUMN "acquisition" text;--> statement-breakpoint
ALTER TABLE "copies" ADD COLUMN "traded_for" text;--> statement-breakpoint
ALTER TABLE "copies" ADD CONSTRAINT "copies_page_positive" CHECK ("copies"."page" > 0);--> statement-breakpoint
ALTER TABLE "copies" ADD CONSTRAINT "copies_pocket_positive" CHECK ("copies"."pocket" > 0);--> statement-breakpoint
UPDATE "copies" SET "binder" = "location" WHERE "location" IS NOT NULL;
--> statement-breakpoint
UPDATE "copies" SET "acquisition" = 'purchase' WHERE "price" IS NOT NULL;
