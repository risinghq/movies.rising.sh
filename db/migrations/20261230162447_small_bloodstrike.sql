CREATE TABLE `craft_people` (
	`craft` text NOT NULL,
	`place` integer NOT NULL,
	`person_id` text NOT NULL,
	`media_ids` text NOT NULL,
	`ranked_at` integer NOT NULL,
	PRIMARY KEY(`craft`, `place`),
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_craft_people_person` ON `craft_people` (`person_id`);