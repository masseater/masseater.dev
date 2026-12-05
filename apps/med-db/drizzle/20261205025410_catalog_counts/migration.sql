CREATE TABLE `catalog_total` (
	`name` text PRIMARY KEY,
	`value` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `song_use` (
	`song_id` integer PRIMARY KEY,
	`uses` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `video_part_count` (
	`video_id` integer PRIMARY KEY,
	`parts` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `song_use_uses_idx` ON `song_use` (`uses`);--> statement-breakpoint
CREATE INDEX `video_part_count_parts_idx` ON `video_part_count` (`parts`);--> statement-breakpoint
INSERT INTO `song_use` (`song_id`, `uses`) SELECT `song_id`, count(DISTINCT `video_id`) FROM `part` WHERE `song_id` IS NOT NULL GROUP BY `song_id`;
--> statement-breakpoint
INSERT INTO `video_part_count` (`video_id`, `parts`) SELECT `video_id`, count(*) FROM `part` GROUP BY `video_id`;
--> statement-breakpoint
INSERT INTO `catalog_total` (`name`, `value`) SELECT 'songs', count(*) FROM `song`;
--> statement-breakpoint
INSERT INTO `catalog_total` (`name`, `value`) SELECT 'videos', count(*) FROM `video`;
--> statement-breakpoint
INSERT INTO `catalog_total` (`name`, `value`) SELECT 'parts', count(*) FROM `part`;
--> statement-breakpoint
INSERT INTO `catalog_total` (`name`, `value`) SELECT 'people', count(*) FROM `person`;
--> statement-breakpoint
CREATE TRIGGER `count_part_insert` AFTER INSERT ON `part` BEGIN
  INSERT INTO `song_use` (`song_id`, `uses`) SELECT NEW.`song_id`, (SELECT count(DISTINCT `video_id`) FROM `part` WHERE `song_id` = NEW.`song_id`) WHERE EXISTS (SELECT 1 FROM `song` WHERE `id` = NEW.`song_id`) ON CONFLICT (`song_id`) DO UPDATE SET `uses` = excluded.`uses`;
  INSERT INTO `video_part_count` (`video_id`, `parts`) SELECT NEW.`video_id`, (SELECT count(*) FROM `part` WHERE `video_id` = NEW.`video_id`) WHERE EXISTS (SELECT 1 FROM `video` WHERE `id` = NEW.`video_id`) ON CONFLICT (`video_id`) DO UPDATE SET `parts` = excluded.`parts`;
  UPDATE `catalog_total` SET `value` = `value` + 1 WHERE `name` = 'parts';
END;
--> statement-breakpoint
CREATE TRIGGER `count_part_delete` AFTER DELETE ON `part` BEGIN
  INSERT INTO `song_use` (`song_id`, `uses`) SELECT OLD.`song_id`, (SELECT count(DISTINCT `video_id`) FROM `part` WHERE `song_id` = OLD.`song_id`) WHERE EXISTS (SELECT 1 FROM `song` WHERE `id` = OLD.`song_id`) ON CONFLICT (`song_id`) DO UPDATE SET `uses` = excluded.`uses`;
  INSERT INTO `video_part_count` (`video_id`, `parts`) SELECT OLD.`video_id`, (SELECT count(*) FROM `part` WHERE `video_id` = OLD.`video_id`) WHERE EXISTS (SELECT 1 FROM `video` WHERE `id` = OLD.`video_id`) ON CONFLICT (`video_id`) DO UPDATE SET `parts` = excluded.`parts`;
  UPDATE `catalog_total` SET `value` = `value` - 1 WHERE `name` = 'parts';
END;
--> statement-breakpoint
CREATE TRIGGER `count_part_update` AFTER UPDATE OF `song_id`, `video_id` ON `part` BEGIN
  INSERT INTO `song_use` (`song_id`, `uses`) SELECT OLD.`song_id`, (SELECT count(DISTINCT `video_id`) FROM `part` WHERE `song_id` = OLD.`song_id`) WHERE EXISTS (SELECT 1 FROM `song` WHERE `id` = OLD.`song_id`) ON CONFLICT (`song_id`) DO UPDATE SET `uses` = excluded.`uses`;
  INSERT INTO `song_use` (`song_id`, `uses`) SELECT NEW.`song_id`, (SELECT count(DISTINCT `video_id`) FROM `part` WHERE `song_id` = NEW.`song_id`) WHERE EXISTS (SELECT 1 FROM `song` WHERE `id` = NEW.`song_id`) ON CONFLICT (`song_id`) DO UPDATE SET `uses` = excluded.`uses`;
  INSERT INTO `video_part_count` (`video_id`, `parts`) SELECT OLD.`video_id`, (SELECT count(*) FROM `part` WHERE `video_id` = OLD.`video_id`) WHERE EXISTS (SELECT 1 FROM `video` WHERE `id` = OLD.`video_id`) ON CONFLICT (`video_id`) DO UPDATE SET `parts` = excluded.`parts`;
  INSERT INTO `video_part_count` (`video_id`, `parts`) SELECT NEW.`video_id`, (SELECT count(*) FROM `part` WHERE `video_id` = NEW.`video_id`) WHERE EXISTS (SELECT 1 FROM `video` WHERE `id` = NEW.`video_id`) ON CONFLICT (`video_id`) DO UPDATE SET `parts` = excluded.`parts`;
END;
--> statement-breakpoint
CREATE TRIGGER `count_song_insert` AFTER INSERT ON `song` BEGIN
  UPDATE `catalog_total` SET `value` = `value` + 1 WHERE `name` = 'songs';
END;
--> statement-breakpoint
CREATE TRIGGER `count_song_delete` AFTER DELETE ON `song` BEGIN
  UPDATE `catalog_total` SET `value` = `value` - 1 WHERE `name` = 'songs';
  DELETE FROM `song_use` WHERE `song_id` = OLD.`id`;
END;
--> statement-breakpoint
CREATE TRIGGER `count_video_insert` AFTER INSERT ON `video` BEGIN
  UPDATE `catalog_total` SET `value` = `value` + 1 WHERE `name` = 'videos';
END;
--> statement-breakpoint
CREATE TRIGGER `count_video_delete` AFTER DELETE ON `video` BEGIN
  UPDATE `catalog_total` SET `value` = `value` - 1 WHERE `name` = 'videos';
  DELETE FROM `video_part_count` WHERE `video_id` = OLD.`id`;
END;
--> statement-breakpoint
CREATE TRIGGER `count_person_insert` AFTER INSERT ON `person` BEGIN
  UPDATE `catalog_total` SET `value` = `value` + 1 WHERE `name` = 'people';
END;
--> statement-breakpoint
CREATE TRIGGER `count_person_delete` AFTER DELETE ON `person` BEGIN
  UPDATE `catalog_total` SET `value` = `value` - 1 WHERE `name` = 'people';
END;
