CREATE TABLE "checkins" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"date" text NOT NULL,
	"consecutive" text DEFAULT '1' NOT NULL,
	"created_at" text NOT NULL
);
