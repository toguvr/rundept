CREATE TABLE "agenda" (
	"id" serial PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"hora" text DEFAULT '' NOT NULL,
	"titulo" text NOT NULL,
	"local" text DEFAULT '' NOT NULL,
	"tipo" text DEFAULT 'evento' NOT NULL,
	"link" text DEFAULT '' NOT NULL,
	"botao" text DEFAULT '' NOT NULL,
	"obs" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cadastros" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"instagram" text NOT NULL,
	"grupo" text DEFAULT '' NOT NULL,
	"funcao" text DEFAULT '' NOT NULL,
	"destaque" text DEFAULT '' NOT NULL,
	"foto" text DEFAULT '' NOT NULL,
	"mostrar" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checkins" (
	"id" serial PRIMARY KEY NOT NULL,
	"dia" text NOT NULL,
	"instagram" text NOT NULL,
	"nome" text DEFAULT '' NOT NULL,
	"km" double precision NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "config" (
	"chave" text PRIMARY KEY NOT NULL,
	"valor" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "membros" (
	"id" serial PRIMARY KEY NOT NULL,
	"numero" integer NOT NULL,
	"nome" text NOT NULL,
	"instagram" text,
	"email" text DEFAULT '' NOT NULL,
	"foto" text DEFAULT '' NOT NULL,
	"funcao" text DEFAULT '' NOT NULL,
	"destaque" text DEFAULT '' NOT NULL,
	"desde" text DEFAULT '' NOT NULL,
	"mostrar" boolean DEFAULT false NOT NULL,
	"revisar" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "membros_numero_unique" UNIQUE("numero"),
	CONSTRAINT "membros_instagram_unique" UNIQUE("instagram")
);
--> statement-breakpoint
CREATE INDEX "agenda_data" ON "agenda" USING btree ("data");--> statement-breakpoint
CREATE UNIQUE INDEX "checkins_dia_instagram" ON "checkins" USING btree ("dia","instagram");--> statement-breakpoint
CREATE INDEX "checkins_instagram" ON "checkins" USING btree ("instagram");