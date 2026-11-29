ALTER TABLE `memory` ADD `kind` text DEFAULT 'note' NOT NULL;--> statement-breakpoint
ALTER TABLE `memory` ADD `tags` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `memory` ADD `sources` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `memory` ADD `as_of` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `memory` ADD `group_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
DROP TRIGGER `memory_search_key_insert`;--> statement-breakpoint
DROP TRIGGER `memory_search_key_update`;--> statement-breakpoint
UPDATE `memory` SET `search_key` = replace(replace(`name` || char(10) || `description` || char(10) || `content` || char(10) || `tags`, '%', '％'), '_', '＿');--> statement-breakpoint
CREATE TRIGGER `memory_search_key_insert` AFTER INSERT ON `memory` BEGIN UPDATE `memory` SET `search_key` = replace(replace(NEW.`name` || char(10) || NEW.`description` || char(10) || NEW.`content` || char(10) || NEW.`tags`, '%', '％'), '_', '＿') WHERE `id` = NEW.`id`; END;--> statement-breakpoint
CREATE TRIGGER `memory_search_key_update` AFTER UPDATE OF `name`, `description`, `content`, `tags` ON `memory` BEGIN UPDATE `memory` SET `search_key` = replace(replace(NEW.`name` || char(10) || NEW.`description` || char(10) || NEW.`content` || char(10) || NEW.`tags`, '%', '％'), '_', '＿') WHERE `id` = NEW.`id`; END;
