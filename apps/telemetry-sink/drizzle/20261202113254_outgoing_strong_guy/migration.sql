CREATE TABLE `usage_calls` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`day` text NOT NULL,
	`repository` text NOT NULL,
	`library` text NOT NULL,
	`version` text NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`calls` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `usage_calls_day_idx` ON `usage_calls` (`day`,`id`);