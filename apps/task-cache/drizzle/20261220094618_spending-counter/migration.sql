CREATE TABLE `spending` (
	`day` text NOT NULL,
	`kind` text NOT NULL,
	`used` integer NOT NULL,
	CONSTRAINT `spending_pk` PRIMARY KEY(`day`, `kind`)
);
--> statement-breakpoint
DROP INDEX IF EXISTS `object_reads_day_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `uploads_day_idx`;--> statement-breakpoint
DROP TABLE `object_reads`;--> statement-breakpoint
DROP TABLE `uploads`;