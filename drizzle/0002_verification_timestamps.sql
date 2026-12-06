CREATE TABLE `verification_new` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `verification_new` (`id`, `identifier`, `value`, `expires_at`, `created_at`, `updated_at`)
SELECT `id`, `identifier`, `value`, `expires_at`, COALESCE(`created_at`, 0), COALESCE(`updated_at`, 0)
FROM `verification`;
--> statement-breakpoint
DROP TABLE `verification`;
--> statement-breakpoint
ALTER TABLE `verification_new` RENAME TO `verification`;
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);
