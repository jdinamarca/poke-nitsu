CREATE TYPE "public"."origin" AS ENUM('tcgdex', 'csv', 'manual');--> statement-breakpoint
CREATE TYPE "public"."region" AS ENUM('international', 'japan', 'china');--> statement-breakpoint
CREATE TABLE "card_editions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "card_editions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"card_id" integer NOT NULL,
	"language" text NOT NULL,
	"name" text,
	"image_url" text,
	"origin" "origin" NOT NULL,
	CONSTRAINT "card_editions_card_language" UNIQUE("card_id","language"),
	CONSTRAINT "card_editions_id_card" UNIQUE("id","card_id")
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cards_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"set_id" integer NOT NULL,
	"number" text NOT NULL,
	"excluded" boolean DEFAULT false NOT NULL,
	"origin" "origin" NOT NULL,
	CONSTRAINT "cards_set_number" UNIQUE("set_id","number")
);
--> statement-breakpoint
CREATE TABLE "collection_entries" (
	"printing_id" integer PRIMARY KEY NOT NULL,
	"quantity" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quantity_positive" CHECK ("collection_entries"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "printings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "printings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"card_id" integer NOT NULL,
	"edition_id" integer NOT NULL,
	"variant_id" integer NOT NULL,
	"origin" "origin" NOT NULL,
	CONSTRAINT "printings_edition_variant" UNIQUE("edition_id","variant_id")
);
--> statement-breakpoint
CREATE TABLE "series" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "series_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"region" "region" NOT NULL,
	"code" text NOT NULL,
	"names" jsonb NOT NULL,
	"origin" "origin" NOT NULL,
	CONSTRAINT "series_region_code" UNIQUE("region","code"),
	CONSTRAINT "series_id_region" UNIQUE("id","region")
);
--> statement-breakpoint
CREATE TABLE "sets" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"region" "region" NOT NULL,
	"series_id" integer NOT NULL,
	"code" text NOT NULL,
	"names" jsonb NOT NULL,
	"release_date" date,
	"origin" "origin" NOT NULL,
	CONSTRAINT "sets_region_code" UNIQUE("region","code")
);
--> statement-breakpoint
CREATE TABLE "variants" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "variants_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"card_id" integer NOT NULL,
	"key" text NOT NULL,
	"type" text NOT NULL,
	"size" text NOT NULL,
	"subtype" text,
	"foil" text,
	"stamps" text[] NOT NULL,
	"stickers" text[] NOT NULL,
	"ereader_code" text,
	"detail" text,
	"misprint" boolean DEFAULT false NOT NULL,
	"excluded" boolean DEFAULT false NOT NULL,
	"excluded_by" "origin",
	"origin" "origin" NOT NULL,
	"sources" "origin"[] NOT NULL,
	CONSTRAINT "variants_card_key" UNIQUE("card_id","key"),
	CONSTRAINT "variants_id_card" UNIQUE("id","card_id")
);
--> statement-breakpoint
ALTER TABLE "card_editions" ADD CONSTRAINT "card_editions_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_set_id_sets_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."sets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_entries" ADD CONSTRAINT "collection_entries_printing_id_printings_id_fk" FOREIGN KEY ("printing_id") REFERENCES "public"."printings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "printings" ADD CONSTRAINT "printings_edition_same_card" FOREIGN KEY ("edition_id","card_id") REFERENCES "public"."card_editions"("id","card_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "printings" ADD CONSTRAINT "printings_variant_same_card" FOREIGN KEY ("variant_id","card_id") REFERENCES "public"."variants"("id","card_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sets" ADD CONSTRAINT "sets_series_same_region" FOREIGN KEY ("series_id","region") REFERENCES "public"."series"("id","region") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variants" ADD CONSTRAINT "variants_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE no action ON UPDATE no action;