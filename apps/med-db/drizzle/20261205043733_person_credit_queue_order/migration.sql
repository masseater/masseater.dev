CREATE TABLE `person_credit` (
	`person_id` integer PRIMARY KEY,
	`credits` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `person_credit_credits_idx` ON `person_credit` (`credits`);--> statement-breakpoint
CREATE INDEX `publish_queue_order_idx` ON `publish_queue` (`expand`,`id`);--> statement-breakpoint
INSERT INTO `person_credit` (`person_id`, `credits`) SELECT `person_id`, count(*) FROM `part_staff` GROUP BY `person_id`;
--> statement-breakpoint
CREATE TRIGGER `count_staff_insert` AFTER INSERT ON `part_staff` BEGIN
  INSERT INTO `person_credit` (`person_id`, `credits`) SELECT NEW.`person_id`, (SELECT count(*) FROM `part_staff` WHERE `person_id` = NEW.`person_id`) WHERE EXISTS (SELECT 1 FROM `person` WHERE `id` = NEW.`person_id`) ON CONFLICT (`person_id`) DO UPDATE SET `credits` = excluded.`credits`;
END;
--> statement-breakpoint
CREATE TRIGGER `count_staff_delete` AFTER DELETE ON `part_staff` BEGIN
  INSERT INTO `person_credit` (`person_id`, `credits`) SELECT OLD.`person_id`, (SELECT count(*) FROM `part_staff` WHERE `person_id` = OLD.`person_id`) WHERE EXISTS (SELECT 1 FROM `person` WHERE `id` = OLD.`person_id`) ON CONFLICT (`person_id`) DO UPDATE SET `credits` = excluded.`credits`;
END;
--> statement-breakpoint
CREATE TRIGGER `count_staff_update` AFTER UPDATE OF `person_id` ON `part_staff` BEGIN
  INSERT INTO `person_credit` (`person_id`, `credits`) SELECT OLD.`person_id`, (SELECT count(*) FROM `part_staff` WHERE `person_id` = OLD.`person_id`) WHERE EXISTS (SELECT 1 FROM `person` WHERE `id` = OLD.`person_id`) ON CONFLICT (`person_id`) DO UPDATE SET `credits` = excluded.`credits`;
  INSERT INTO `person_credit` (`person_id`, `credits`) SELECT NEW.`person_id`, (SELECT count(*) FROM `part_staff` WHERE `person_id` = NEW.`person_id`) WHERE EXISTS (SELECT 1 FROM `person` WHERE `id` = NEW.`person_id`) ON CONFLICT (`person_id`) DO UPDATE SET `credits` = excluded.`credits`;
END;
--> statement-breakpoint
CREATE TRIGGER `uncount_person` AFTER DELETE ON `person` BEGIN
  DELETE FROM `person_credit` WHERE `person_id` = OLD.`id`;
END;
