CREATE INDEX `entries_created_at_idx` ON `entries` (`created_at`);--> statement-breakpoint
CREATE INDEX `entries_sizes_idx` ON `entries` (`value_bytes`,`blob_bytes`);