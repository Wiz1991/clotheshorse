ALTER TABLE `items` ADD `look` text;--> statement-breakpoint
ALTER TABLE `items` ADD `styles` text;--> statement-breakpoint
-- Occasions have become styles: what was planned, worn and packed keeps its place under the new name.
UPDATE `plans` SET `occ` = CASE `occ` WHEN 'everyday' THEN 'casual' WHEN 'work' THEN 'smartcasual' WHEN 'date' THEN 'smartcasual' WHEN 'dinner' THEN 'smartcasual' WHEN 'active' THEN 'sporty' ELSE `occ` END;--> statement-breakpoint
UPDATE `wear_log` SET `occ` = CASE `occ` WHEN 'everyday' THEN 'casual' WHEN 'work' THEN 'smartcasual' WHEN 'date' THEN 'smartcasual' WHEN 'dinner' THEN 'smartcasual' WHEN 'active' THEN 'sporty' ELSE `occ` END;--> statement-breakpoint
UPDATE `trips` SET `acts` = replace(replace(replace(replace(replace(`acts`, '"everyday"', '"casual"'), '"work"', '"smartcasual"'), '"date"', '"smartcasual"'), '"dinner"', '"smartcasual"'), '"active"', '"sporty"');--> statement-breakpoint
UPDATE `user_values` SET `value` = replace(replace(replace(replace(replace(`value`, '"occ":"everyday"', '"occ":"casual"'), '"occ":"work"', '"occ":"smartcasual"'), '"occ":"date"', '"occ":"smartcasual"'), '"occ":"dinner"', '"occ":"smartcasual"'), '"occ":"active"', '"occ":"sporty"') WHERE `key` IN ('day', 'calendar:kept');--> statement-breakpoint
DELETE FROM `user_values` WHERE `key` = 'calendar:titles';
