-- void:allow-destructive
CREATE TABLE `appearances` (
	`post_id` text NOT NULL,
	`person_tmdb_id` integer NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`post_id`, `person_tmdb_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_appearances_person` ON `appearances` (`person_tmdb_id`);--> statement-breakpoint
ALTER TABLE `voices` ADD `guests` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` DROP COLUMN `host_slugs`;--> statement-breakpoint
ALTER TABLE `posts` DROP COLUMN `featuring`;