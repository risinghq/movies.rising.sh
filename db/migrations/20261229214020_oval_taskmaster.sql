CREATE TABLE `film_series` (
	`tmdb_id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`films` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `media` ADD `series_tmdb_id` integer;
--> statement-breakpoint
-- The next cron runs read these films again, and learn their series.
UPDATE `media` SET `details_hydrated_at` = 0 WHERE `media_type` = 'movie' AND `tier` = 'indexed' AND `details_hydrated_at` IS NOT NULL;