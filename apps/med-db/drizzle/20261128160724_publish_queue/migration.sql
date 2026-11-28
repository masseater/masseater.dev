CREATE TABLE `publish_queue` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`key` text NOT NULL,
	`expand` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `publish_queue_key_idx` ON `publish_queue` (`key`);