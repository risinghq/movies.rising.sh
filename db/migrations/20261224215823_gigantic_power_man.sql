-- void:allow-destructive
CREATE TABLE `quotes` (
	`post_id` text NOT NULL,
	`position` integer NOT NULL,
	`media_id` text NOT NULL,
	`host_slug` text,
	`text` text NOT NULL,
	`context` text,
	`clip` text,
	`starts_at_seconds` integer,
	`before` text NOT NULL,
	`after` text NOT NULL,
	PRIMARY KEY(`post_id`, `position`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_quotes_media` ON `quotes` (`media_id`);--> statement-breakpoint
ALTER TABLE `posts` ADD `slug` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `duration_seconds` integer;--> statement-breakpoint
ALTER TABLE `posts` ADD `host_slugs` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_posts_voice_slug` ON `posts` (`voice_slug`,`slug`);--> statement-breakpoint
ALTER TABLE `voices` ADD `hosts` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `mentions` DROP COLUMN `quote`;