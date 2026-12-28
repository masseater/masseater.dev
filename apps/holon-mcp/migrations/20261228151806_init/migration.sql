CREATE TABLE `member_roles` (
	`member` text NOT NULL,
	`role` text NOT NULL,
	CONSTRAINT `member_roles_pk` PRIMARY KEY(`member`, `role`),
	CONSTRAINT `fk_member_roles_member_members_name_fk` FOREIGN KEY (`member`) REFERENCES `members`(`name`),
	CONSTRAINT `fk_member_roles_role_roles_name_fk` FOREIGN KEY (`role`) REFERENCES `roles`(`name`)
);
--> statement-breakpoint
CREATE TABLE `members` (
	`name` text PRIMARY KEY,
	`replies_seq` integer DEFAULT 0 NOT NULL,
	`requests_seq` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`name` text PRIMARY KEY,
	`kind` text NOT NULL,
	`takes` text NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	CONSTRAINT "roles_default_worker" CHECK((("is_default" = 0) or ("kind" = 'worker')))
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`request_id` integer NOT NULL,
	`number` integer NOT NULL,
	`member` text NOT NULL,
	`url` text,
	`taken_at` integer NOT NULL,
	`reported_at` integer NOT NULL,
	`ended_at` integer,
	CONSTRAINT `attempts_pk` PRIMARY KEY(`request_id`, `number`),
	CONSTRAINT `fk_attempts_request_id_requests_id_fk` FOREIGN KEY (`request_id`) REFERENCES `requests`(`id`),
	CONSTRAINT `fk_attempts_member_members_name_fk` FOREIGN KEY (`member`) REFERENCES `members`(`name`)
);
--> statement-breakpoint
CREATE TABLE `entries` (
	`seq` integer PRIMARY KEY AUTOINCREMENT,
	`request_id` integer NOT NULL,
	`number` integer NOT NULL,
	`kind` text NOT NULL,
	`author` text NOT NULL,
	`text` text NOT NULL,
	`at` integer NOT NULL,
	CONSTRAINT `fk_entries_request_id_requests_id_fk` FOREIGN KEY (`request_id`) REFERENCES `requests`(`id`),
	CONSTRAINT `fk_entries_author_members_name_fk` FOREIGN KEY (`author`) REFERENCES `members`(`name`)
);
--> statement-breakpoint
CREATE TABLE `outputs` (
	`request_id` integer NOT NULL,
	`url` text NOT NULL,
	`attempt` integer NOT NULL,
	`at` integer NOT NULL,
	CONSTRAINT `outputs_pk` PRIMARY KEY(`request_id`, `url`),
	CONSTRAINT `fk_outputs_request_id_requests_id_fk` FOREIGN KEY (`request_id`) REFERENCES `requests`(`id`)
);
--> statement-breakpoint
CREATE TABLE `requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`director` text NOT NULL,
	`director_url` text,
	`project` text,
	`verified_sender` text NOT NULL,
	`client` text,
	`key` text,
	`text` text NOT NULL,
	`role` text NOT NULL,
	`member` text,
	`state` text NOT NULL,
	`attempt` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_requests_director_members_name_fk` FOREIGN KEY (`director`) REFERENCES `members`(`name`),
	CONSTRAINT `fk_requests_role_roles_name_fk` FOREIGN KEY (`role`) REFERENCES `roles`(`name`),
	CONSTRAINT `fk_requests_member_members_name_fk` FOREIGN KEY (`member`) REFERENCES `members`(`name`)
);
--> statement-breakpoint
CREATE INDEX `member_roles_role_idx` ON `member_roles` (`role`);--> statement-breakpoint
CREATE UNIQUE INDEX `roles_default_idx` ON `roles` (`is_default`) WHERE "roles"."is_default" = 1;--> statement-breakpoint
CREATE UNIQUE INDEX `attempts_open_idx` ON `attempts` (`request_id`) WHERE ("attempts"."ended_at" is null);--> statement-breakpoint
CREATE UNIQUE INDEX `entries_number_idx` ON `entries` (`request_id`,`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `requests_key_idx` ON `requests` (`director`,`key`);--> statement-breakpoint
CREATE INDEX `requests_open_idx` ON `requests` (`role`,`state`) WHERE "requests"."state" not in ('done', 'failed', 'canceled');--> statement-breakpoint
CREATE INDEX `requests_director_idx` ON `requests` (`director`);