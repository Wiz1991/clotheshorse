CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `accounts_user` ON `accounts` (`user_id`);--> statement-breakpoint
CREATE TABLE `allowed_emails` (
	`email` text PRIMARY KEY NOT NULL,
	`added` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `body_photos` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`kind` text NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `deals` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`title` text NOT NULL,
	`shop` text NOT NULL,
	`url` text NOT NULL,
	`image` text,
	`price` real NOT NULL,
	`was` real,
	`currency` text NOT NULL,
	`size` text,
	`in_stock` integer,
	`checked` integer NOT NULL,
	`why` text NOT NULL,
	`for_gap` text,
	`watch_id` text,
	`state` text NOT NULL,
	`verified` integer NOT NULL,
	`found` integer,
	`item` text,
	`reasons` text,
	`with` text,
	`tryon` text,
	`discarded` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `drafts` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`from` text NOT NULL,
	`state` text NOT NULL,
	`step` text,
	`error` text,
	`item` text NOT NULL,
	`unsure` text NOT NULL,
	`notes` text,
	`candidates` text,
	`sizes` text,
	`either` text,
	`order_id` text,
	`ordered_at` integer,
	`created` integer NOT NULL,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `flat_lays` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`item_id` text NOT NULL,
	`state` text NOT NULL,
	`step` text,
	`parts` text,
	`calls` text,
	`error` text,
	`candidates` text NOT NULL,
	`created` integer NOT NULL,
	`cost` real,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `integrations` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`state` text NOT NULL,
	`detail` text,
	`checked` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `items` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`type` text NOT NULL,
	`name` text NOT NULL,
	`brand` text NOT NULL,
	`colour` text NOT NULL,
	`hex` text NOT NULL,
	`pattern` text NOT NULL,
	`texture` text NOT NULL,
	`size` text NOT NULL,
	`comp` text NOT NULL,
	`care` text,
	`fit` text,
	`code` text,
	`price` real,
	`currency` text,
	`store` text,
	`url` text,
	`bought` integer,
	`f` real,
	`warm` real,
	`after` text,
	`swing` integer,
	`rain` integer,
	`home` integer,
	`sport` integer,
	`tags` text NOT NULL,
	`notes` text,
	`status` text NOT NULL,
	`wash_at` integer,
	`load` text,
	`wash_min` integer,
	`wears` integer NOT NULL,
	`total` integer NOT NULL,
	`last` integer,
	`photos` text NOT NULL,
	`art` text,
	`src` text NOT NULL,
	`sample` integer,
	`created` integer NOT NULL,
	`updated` integer NOT NULL,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`state` text DEFAULT 'queued' NOT NULL,
	`tries` integer DEFAULT 0 NOT NULL,
	`run_at` integer NOT NULL,
	`error` text,
	`created` integer NOT NULL,
	`done` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `jobs_next` ON `jobs` (`state`,`run_at`);--> statement-breakpoint
CREATE TABLE `media` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`kind` text NOT NULL,
	`mime` text NOT NULL,
	`w` integer NOT NULL,
	`h` integer NOT NULL,
	`bytes` integer NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `media_created` ON `media` (`created`);--> statement-breakpoint
CREATE TABLE `notices` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`key` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`link` text,
	`at` integer NOT NULL,
	`due` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `plans` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`title` text NOT NULL,
	`occ` text NOT NULL,
	`at` integer NOT NULL,
	`place` text,
	`temp` real,
	`rain` integer,
	`ids` text,
	`skip` integer,
	`source` text NOT NULL,
	`uid` text,
	`hidden` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `seen` (
	`user_id` text NOT NULL,
	`key` text NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `key`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token` text NOT NULL,
	`expires_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_unique` ON `sessions` (`token`);--> statement-breakpoint
CREATE INDEX `sessions_user` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `spend` (
	`n` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`at` integer NOT NULL,
	`what` text NOT NULL,
	`usd` real NOT NULL
);
--> statement-breakpoint
CREATE INDEX `spend_at` ON `spend` (`at`);--> statement-breakpoint
CREATE TABLE `tablets` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`created` integer NOT NULL,
	`seen` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `trips` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`place` text NOT NULL,
	`lat` real,
	`lon` real,
	`from` integer NOT NULL,
	`days` integer NOT NULL,
	`temp` real,
	`rain` integer,
	`acts` text NOT NULL,
	`packed` text NOT NULL,
	`swaps` text,
	`laundry` integer,
	`state` text,
	`weather` text,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `try_ons` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`ids` text NOT NULL,
	`photo` text NOT NULL,
	`state` text NOT NULL,
	`error` text,
	`media` text,
	`model` text,
	`created` integer NOT NULL,
	`cost` real,
	`keep` integer,
	`step` text,
	`checks` text,
	`calls` text,
	`deal` text,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `undo` (
	`token` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`at` integer NOT NULL,
	`label` text NOT NULL,
	`data` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `undo_at` ON `undo` (`at`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `user_values` (
	`user_id` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	PRIMARY KEY(`user_id`, `key`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `verifications` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verifications_identifier` ON `verifications` (`identifier`);--> statement-breakpoint
CREATE TABLE `wall_users` (
	`hash` text NOT NULL,
	`user_id` text NOT NULL,
	`tablet` text NOT NULL,
	PRIMARY KEY(`hash`, `user_id`),
	FOREIGN KEY (`hash`) REFERENCES `walls`(`hash`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `walls` (
	`hash` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created` integer NOT NULL,
	`seen` integer NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `watches` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`image` text,
	`size` text,
	`target` real,
	`price` real,
	`currency` text,
	`low` real,
	`last` integer,
	`state` text NOT NULL,
	`error` text,
	`in_stock` integer,
	`fails` integer,
	`next` integer,
	`created` integer,
	`prices` text,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `wear_log` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`at` integer NOT NULL,
	`ids` text NOT NULL,
	`occ` text NOT NULL,
	`photo` text,
	`feel` text,
	`like` integer,
	PRIMARY KEY(`user_id`, `id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `wear_log_at` ON `wear_log` (`user_id`,`at`);