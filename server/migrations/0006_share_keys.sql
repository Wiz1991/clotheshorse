CREATE TABLE `share_keys` (
	`user_id` text PRIMARY KEY NOT NULL,
	`hash` text NOT NULL,
	`created` integer NOT NULL,
	`used` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `share_keys_hash_unique` ON `share_keys` (`hash`);