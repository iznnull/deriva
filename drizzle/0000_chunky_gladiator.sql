CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`track` integer NOT NULL,
	`expires` integer NOT NULL,
	`k0` text NOT NULL,
	`k1` text,
	`car0` integer NOT NULL,
	`car1` integer,
	`a0` integer NOT NULL,
	`a1` integer,
	`seen0` integer NOT NULL,
	`seen1` integer DEFAULT 0 NOT NULL,
	`ready` integer DEFAULT 0 NOT NULL,
	`start` integer DEFAULT 0 NOT NULL,
	`round` integer DEFAULT 1 NOT NULL,
	`again` integer DEFAULT 0 NOT NULL,
	`t0` text DEFAULT '' NOT NULL,
	`t1` text DEFAULT '' NOT NULL,
	`finished` integer DEFAULT 0 NOT NULL,
	`winner` integer,
	`closed` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `expires_idx` ON `rooms` (`expires`);