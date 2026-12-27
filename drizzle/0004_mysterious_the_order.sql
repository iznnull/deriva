CREATE TABLE `actividad` (
	`fecha` text PRIMARY KEY NOT NULL,
	`aperturas` integer DEFAULT 0 NOT NULL,
	`jugadores` integer DEFAULT 0 NOT NULL,
	`historia` integer DEFAULT 0 NOT NULL,
	`derrape` integer DEFAULT 0 NOT NULL,
	`online` integer DEFAULT 0 NOT NULL,
	`diario` integer DEFAULT 0 NOT NULL,
	`reto` integer DEFAULT 0 NOT NULL,
	`metas` integer DEFAULT 0 NOT NULL,
	`repeticiones` integer DEFAULT 0 NOT NULL,
	`invitaciones` integer DEFAULT 0 NOT NULL,
	`recibidas` integer DEFAULT 0 NOT NULL,
	`tarjetas` integer DEFAULT 0 NOT NULL,
	`llegadas_reto` integer DEFAULT 0 NOT NULL,
	`llegadas_sala` integer DEFAULT 0 NOT NULL,
	`whatsapp` integer DEFAULT 0 NOT NULL,
	`instagram` integer DEFAULT 0 NOT NULL,
	`tiktok` integer DEFAULT 0 NOT NULL,
	`reddit` integer DEFAULT 0 NOT NULL,
	`linkedin` integer DEFAULT 0 NOT NULL,
	`youtube` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `podios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`period` text NOT NULL,
	`track` integer NOT NULL,
	`car` integer NOT NULL,
	`initials` text NOT NULL,
	`points` integer NOT NULL,
	`replay` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `podios_top` ON `podios` (`period`,`track`,`points`);--> statement-breakpoint
CREATE UNIQUE INDEX `podios_unico` ON `podios` (`period`,`replay`);