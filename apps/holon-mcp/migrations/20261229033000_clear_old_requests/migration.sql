DELETE FROM `outputs` WHERE `request_id` <= 5566;
--> statement-breakpoint
DELETE FROM `entries` WHERE `request_id` <= 5566;
--> statement-breakpoint
DELETE FROM `attempts` WHERE `request_id` <= 5566;
--> statement-breakpoint
DELETE FROM `requests` WHERE `id` <= 5566;
--> statement-breakpoint
DELETE FROM `member_roles` WHERE `member` = 'legacy';
--> statement-breakpoint
DELETE FROM `members` WHERE `name` = 'legacy';
--> statement-breakpoint
DROP TABLE IF EXISTS `claude_requests`;
