CREATE TABLE `marcas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`track` integer NOT NULL,
	`car` integer NOT NULL,
	`initials` text NOT NULL,
	`points` integer NOT NULL,
	`replay` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `marcas_replay_unique` ON `marcas` (`replay`);--> statement-breakpoint
CREATE INDEX `marcas_pista` ON `marcas` (`track`,`points`);