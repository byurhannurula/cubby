CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`data` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `item` ADD `bands` integer DEFAULT 5 NOT NULL;--> statement-breakpoint
UPDATE `purchase` SET `price_cents` = CAST(round(`price_cents` / 1.95583) AS integer), `currency` = 'EUR' WHERE `currency` = 'BGN';