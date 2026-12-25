CREATE TABLE `usage_counts` (
	`day` text NOT NULL,
	`event` text NOT NULL,
	`place` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`day`, `event`, `place`)
);
