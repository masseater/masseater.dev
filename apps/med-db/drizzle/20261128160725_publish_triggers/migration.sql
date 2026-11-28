CREATE TRIGGER `publish_video_insert` AFTER INSERT ON `video` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || NEW.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_insert` AFTER INSERT ON `song` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_person_insert` AFTER INSERT ON `person` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || NEW.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_alias_insert` AFTER INSERT ON `song_alias` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`song_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_person_alias_insert` AFTER INSERT ON `person_alias` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || NEW.`person_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_part_insert` AFTER INSERT ON `part` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || NEW.`video_id`, 1;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || NEW.`ref_video_id`, 1 WHERE NEW.`ref_video_id` IS NOT NULL;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`song_id`, 0 WHERE NEW.`song_id` IS NOT NULL;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_part_staff_insert` AFTER INSERT ON `part_staff` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || NEW.`person_id`, 0;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || `part`.`video_id`, 0 FROM `part` WHERE `part`.`id` = NEW.`part_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_video_update` AFTER UPDATE ON `video` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || NEW.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_update` AFTER UPDATE ON `song` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_person_update` AFTER UPDATE ON `person` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || NEW.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_alias_update` AFTER UPDATE ON `song_alias` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || OLD.`song_id`, 0;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`song_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_person_alias_update` AFTER UPDATE ON `person_alias` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || OLD.`person_id`, 0;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || NEW.`person_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_part_update` AFTER UPDATE ON `part` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || OLD.`video_id`, 1;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || OLD.`ref_video_id`, 1 WHERE OLD.`ref_video_id` IS NOT NULL;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || OLD.`song_id`, 0 WHERE OLD.`song_id` IS NOT NULL;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || NEW.`video_id`, 1;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || NEW.`ref_video_id`, 1 WHERE NEW.`ref_video_id` IS NOT NULL;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || NEW.`song_id`, 0 WHERE NEW.`song_id` IS NOT NULL;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_part_staff_update` AFTER UPDATE ON `part_staff` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || OLD.`person_id`, 0;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || `part`.`video_id`, 0 FROM `part` WHERE `part`.`id` = OLD.`part_id`;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || NEW.`person_id`, 0;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || `part`.`video_id`, 0 FROM `part` WHERE `part`.`id` = NEW.`part_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_video_delete` AFTER DELETE ON `video` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || OLD.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_delete` AFTER DELETE ON `song` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || OLD.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_person_delete` AFTER DELETE ON `person` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || OLD.`id`, 1;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_song_alias_delete` AFTER DELETE ON `song_alias` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || OLD.`song_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_person_alias_delete` AFTER DELETE ON `person_alias` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || OLD.`person_id`, 0;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_part_delete` AFTER DELETE ON `part` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || OLD.`video_id`, 1;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || OLD.`ref_video_id`, 1 WHERE OLD.`ref_video_id` IS NOT NULL;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'song:' || OLD.`song_id`, 0 WHERE OLD.`song_id` IS NOT NULL;
END;
--> statement-breakpoint
CREATE TRIGGER `publish_part_staff_delete` AFTER DELETE ON `part_staff` BEGIN
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'person:' || OLD.`person_id`, 0;
  INSERT INTO `publish_queue` (`key`, `expand`) SELECT 'video:' || `part`.`video_id`, 0 FROM `part` WHERE `part`.`id` = OLD.`part_id`;
END;
