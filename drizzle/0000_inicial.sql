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
	"membro_id" integer NOT NULL,
	"km" double precision DEFAULT 0 NOT NULL,
	"tempo" integer DEFAULT 0 NOT NULL,
	"carona" boolean DEFAULT false NOT NULL,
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
	"senha_hash" text DEFAULT '' NOT NULL,
	"codigo_hash" text DEFAULT '' NOT NULL,
	"codigo_expira" timestamp with time zone,
	"codigo_tentativas" integer DEFAULT 0 NOT NULL,
	"codigo_enviado_em" timestamp with time zone,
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
CREATE TABLE "sessoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"membro_id" integer NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"usado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessoes_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_membro_id_membros_id_fk" FOREIGN KEY ("membro_id") REFERENCES "public"."membros"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_membro_id_membros_id_fk" FOREIGN KEY ("membro_id") REFERENCES "public"."membros"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agenda_data" ON "agenda" USING btree ("data");--> statement-breakpoint
CREATE UNIQUE INDEX "checkins_dia_membro" ON "checkins" USING btree ("dia","membro_id");--> statement-breakpoint
CREATE INDEX "checkins_membro" ON "checkins" USING btree ("membro_id");--> statement-breakpoint
CREATE INDEX "checkins_dia" ON "checkins" USING btree ("dia");--> statement-breakpoint
CREATE UNIQUE INDEX "membros_email" ON "membros" USING btree ("email") WHERE "membros"."email" <> '';--> statement-breakpoint
CREATE INDEX "sessoes_membro" ON "sessoes" USING btree ("membro_id");