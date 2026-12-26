ALTER TABLE "cms_assets" ADD COLUMN "focal_point" jsonb;--> statement-breakpoint
ALTER TABLE "cms_user_profiles" ADD COLUMN "blocked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "cms_user_profiles" ADD COLUMN "blocked_reason" text;