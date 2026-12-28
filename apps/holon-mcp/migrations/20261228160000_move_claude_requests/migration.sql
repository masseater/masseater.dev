INSERT INTO `roles` (`name`, `kind`, `takes`, `is_default`) VALUES
	('director', 'director', '依頼を送り、結果を受け取る', 0),
	('triage', 'worker', '受け持つ役割がまだ決まっていない依頼', 1);
--> statement-breakpoint
INSERT INTO `members` (`name`, `created_at`) VALUES
	('claude', unixepoch() * 1000),
	('exposure-check', unixepoch() * 1000),
	('legacy', unixepoch() * 1000);
--> statement-breakpoint
INSERT INTO `member_roles` (`member`, `role`) VALUES
	('claude', 'director'),
	('claude', 'triage'),
	('exposure-check', 'director'),
	('legacy', 'director');
--> statement-breakpoint
INSERT INTO `requests` (`id`, `director`, `director_url`, `project`, `verified_sender`, `client`, `key`, `text`, `role`, `state`, `attempt`, `created_at`)
SELECT
	`id`,
	iif(`sender` = 'exposure-check', 'exposure-check', 'legacy'),
	iif(`declared_from` GLOB 'https://[A-Za-z0-9]*' AND `declared_from` NOT GLOB '*[^!-~]*' AND length(`declared_from`) <= 2000, `declared_from`, NULL),
	nullif(`project`, ''),
	`sender`,
	`client`,
	`schedule_id` || ':' || `slot`,
	`text`,
	'triage',
	CASE
		WHEN `replied_at` IS NOT NULL THEN 'done'
		WHEN `taken_at` IS NOT NULL THEN 'failed'
		ELSE 'queued'
	END,
	iif(coalesce(`replied_at`, `taken_at`) IS NULL, 0, 1),
	`created_at`
FROM `claude_requests`;
--> statement-breakpoint
INSERT INTO `attempts` (`request_id`, `number`, `member`, `url`, `taken_at`, `reported_at`, `ended_at`)
SELECT
	`id`,
	1,
	'claude',
	iif(`thread_url` GLOB 'https://[A-Za-z0-9]*' AND `thread_url` NOT GLOB '*[^!-~]*' AND length(`thread_url`) <= 2000, `thread_url`, NULL),
	min(coalesce(`taken_at`, `replied_at`), coalesce(`replied_at`, `taken_at`)),
	coalesce(`replied_at`, `taken_at`),
	coalesce(`replied_at`, `taken_at`)
FROM `claude_requests`
WHERE coalesce(`replied_at`, `taken_at`) IS NOT NULL;
--> statement-breakpoint
INSERT INTO `entries` (`request_id`, `number`, `kind`, `author`, `text`, `at`)
SELECT
	`request_id`,
	row_number() OVER (PARTITION BY `request_id` ORDER BY `place`),
	`kind`,
	`author`,
	`text`,
	`at`
FROM (
	SELECT `r`.`id` AS `request_id`, 1 AS `place`, 'note' AS `kind`, `r`.`director` AS `author`, '送り元: ' || `c`.`declared_from` AS `text`, `c`.`created_at` AS `at`
	FROM `claude_requests` AS `c` INNER JOIN `requests` AS `r` ON `r`.`id` = `c`.`id`
	WHERE `c`.`declared_from` IS NOT NULL AND `r`.`director_url` IS NULL
	UNION ALL
	SELECT `request_id`, 2, 'take', `member`, '', `taken_at`
	FROM `attempts`
	UNION ALL
	SELECT `c`.`id`, 3, 'note', `a`.`member`, 'スレッド: ' || `c`.`thread_url`, `a`.`reported_at`
	FROM `claude_requests` AS `c` INNER JOIN `attempts` AS `a` ON `a`.`request_id` = `c`.`id`
	WHERE `c`.`thread_url` IS NOT NULL AND `a`.`url` IS NULL
	UNION ALL
	SELECT `c`.`id`, 4, iif(`c`.`replied_at` IS NULL, 'failure', 'result'), `a`.`member`, iif(`c`.`replied_at` IS NULL, '結果は記録されていない', coalesce(`c`.`reply`, '')), `a`.`reported_at`
	FROM `claude_requests` AS `c` INNER JOIN `attempts` AS `a` ON `a`.`request_id` = `c`.`id`
)
ORDER BY `request_id`, `place`;
--> statement-breakpoint
UPDATE `members` SET
	`replies_seq` = coalesce((SELECT max(`seq`) FROM `entries`), 0),
	`requests_seq` = coalesce((SELECT max(`seq`) FROM `entries`), 0);
