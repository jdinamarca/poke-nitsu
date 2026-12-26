CREATE TABLE "copies" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "copies_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"printing_id" integer NOT NULL,
	"condition" text,
	"grader" text,
	"grade" text,
	"price" numeric(12, 2),
	"currency" text DEFAULT 'CLP' NOT NULL,
	"purchased_on" date,
	"location" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "copies_price_positive" CHECK ("copies"."price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "wishes" (
	"printing_id" integer PRIMARY KEY NOT NULL,
	"priority" smallint DEFAULT 2 NOT NULL,
	"max_price" numeric(12, 2),
	"currency" text DEFAULT 'CLP' NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishes_priority" CHECK ("wishes"."priority" between 1 and 3),
	CONSTRAINT "wishes_max_price_positive" CHECK ("wishes"."max_price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "copies" ADD CONSTRAINT "copies_printing_id_printings_id_fk" FOREIGN KEY ("printing_id") REFERENCES "public"."printings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_printing_id_printings_id_fk" FOREIGN KEY ("printing_id") REFERENCES "public"."printings"("id") ON DELETE cascade ON UPDATE no action;