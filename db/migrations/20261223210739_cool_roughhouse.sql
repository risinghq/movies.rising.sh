CREATE TABLE `mentions` (
	`post_id` text NOT NULL,
	`media_id` text NOT NULL,
	`position` integer NOT NULL,
	`quote` text,
	`starts_at_seconds` integer,
	PRIMARY KEY(`post_id`, `media_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_mentions_media` ON `mentions` (`media_id`);--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`voice_slug` text NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`published_by` text,
	`published_on` text,
	`featuring` text,
	FOREIGN KEY (`voice_slug`) REFERENCES `voices`(`slug`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_posts_voice_position` ON `posts` (`voice_slug`,`position`);--> statement-breakpoint
CREATE TABLE `voices` (
	`slug` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`about` text NOT NULL,
	`url` text NOT NULL,
	`language` text NOT NULL,
	`person_tmdb_id` integer,
	`post_count` integer NOT NULL,
	`title_count` integer NOT NULL,
	`poster_paths` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_voices_person` ON `voices` (`person_tmdb_id`);