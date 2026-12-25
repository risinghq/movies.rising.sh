-- void:allow-destructive
DROP TABLE `quotes`;--> statement-breakpoint
CREATE TABLE `quotes` (
	`post_id` text NOT NULL,
	`position` integer NOT NULL,
	`media_id` text NOT NULL,
	`context` text,
	`clip` text,
	`starts_at_seconds` integer,
	`loudness` text,
	`lines` text NOT NULL,
	PRIMARY KEY(`post_id`, `position`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_quotes_media` ON `quotes` (`media_id`);
