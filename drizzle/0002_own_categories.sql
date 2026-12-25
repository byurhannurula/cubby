CREATE TABLE `category` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`label` text NOT NULL,
	`group` text NOT NULL,
	`kind` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `category_label_unique` ON `category` (`label`);--> statement-breakpoint
ALTER TABLE `item` ADD `details` text DEFAULT '[]' NOT NULL;