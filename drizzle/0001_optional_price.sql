PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_purchase` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL,
	`bought_on` text NOT NULL,
	`store` text DEFAULT '' NOT NULL,
	`order_no` text DEFAULT '' NOT NULL,
	`url` text DEFAULT '' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`price_cents` integer,
	`currency` text DEFAULT 'EUR' NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `item`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_purchase`("id", "item_id", "bought_on", "store", "order_no", "url", "title", "quantity", "price_cents", "currency") SELECT "id", "item_id", "bought_on", "store", "order_no", "url", "title", "quantity", "price_cents", "currency" FROM `purchase`;--> statement-breakpoint
DROP TABLE `purchase`;--> statement-breakpoint
ALTER TABLE `__new_purchase` RENAME TO `purchase`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `purchase_item` ON `purchase` (`item_id`);