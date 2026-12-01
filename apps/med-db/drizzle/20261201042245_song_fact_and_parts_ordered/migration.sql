CREATE TABLE `song_fact` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`song_id` integer NOT NULL,
	`name` text NOT NULL,
	`value` text NOT NULL,
	CONSTRAINT `fk_song_fact_song_id_song_id_fk` FOREIGN KEY (`song_id`) REFERENCES `song`(`id`) ON DELETE CASCADE,
	CONSTRAINT `song_fact_song_id_name_unique` UNIQUE(`song_id`,`name`)
);
--> statement-breakpoint
ALTER TABLE `video` ADD `parts_ordered` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `video` SET `parts_ordered` = 1 WHERE `id` IN (SELECT `video_id` FROM `part` WHERE `label` IS NOT NULL OR `bpm` IS NOT NULL OR `bars` IS NOT NULL OR `start_sec` IS NOT NULL);
--> statement-breakpoint
CREATE TRIGGER `publish_song_fact_insert` AFTER INSERT ON `song_fact` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`song_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_fact_update` AFTER UPDATE ON `song_fact` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`song_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_fact_delete` AFTER DELETE ON `song_fact` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || OLD.`song_id`, 0;
END;
