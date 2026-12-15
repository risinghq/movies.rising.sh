ALTER TABLE `media` ADD `tier` text DEFAULT 'known' NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_media_tier_popularity` ON `media` (`tier`,`popularity`);
--> statement-breakpoint
UPDATE `media` SET `tier` = 'indexed' WHERE `id` IN (SELECT `media_id` FROM `library_entries` UNION SELECT `media_id` FROM `favorite_media` UNION SELECT `media_id` FROM `watch_events`);--> statement-breakpoint
UPDATE `media` SET `tier` = 'indexed' WHERE `id` IN (SELECT `id` FROM `media` ORDER BY `popularity` DESC LIMIT 5000);
