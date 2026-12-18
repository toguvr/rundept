CREATE TABLE "raspadinhas" (
	"id" serial PRIMARY KEY NOT NULL,
	"campanha" text NOT NULL,
	"membro_id" integer NOT NULL,
	"premio_id" text DEFAULT '' NOT NULL,
	"premio" text DEFAULT '' NOT NULL,
	"tipo" text DEFAULT '' NOT NULL,
	"revelada" boolean DEFAULT false NOT NULL,
	"entregue" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "raspadinhas" ADD CONSTRAINT "raspadinhas_membro_id_membros_id_fk" FOREIGN KEY ("membro_id") REFERENCES "public"."membros"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "raspadinhas_campanha_membro" ON "raspadinhas" USING btree ("campanha","membro_id");--> statement-breakpoint
CREATE INDEX "raspadinhas_campanha_premio" ON "raspadinhas" USING btree ("campanha","premio_id");