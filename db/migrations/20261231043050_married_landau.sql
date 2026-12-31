CREATE TABLE `line_names` (
	`voice_slug` text NOT NULL,
	`post_slug` text NOT NULL,
	`clip` text NOT NULL,
	`line` integer NOT NULL,
	`text` text NOT NULL,
	`speaker` text,
	`named_at` integer NOT NULL,
	PRIMARY KEY(`voice_slug`, `post_slug`, `clip`, `line`)
);
