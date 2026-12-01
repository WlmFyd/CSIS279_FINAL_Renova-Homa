import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuthAndPropertyRequests1764540000000 implements MigrationInterface {
  name = 'AddAuthAndPropertyRequests1764540000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "emailVerified" boolean NOT NULL DEFAULT false',
    );

    await queryRunner.query(`
      CREATE TABLE "user_identities" (
        "id" SERIAL NOT NULL,
        "provider" character varying(40) NOT NULL,
        "subject" character varying(255) NOT NULL,
        "userId" integer NOT NULL,
        CONSTRAINT "PK_user_identities_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_user_identities_provider_subject" UNIQUE ("provider", "subject"),
        CONSTRAINT "FK_user_identities_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "building_join_requests_status_enum" AS ENUM ('pending', 'approved', 'declined');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$
    `);
    await queryRunner.query(`
      CREATE TABLE "building_join_requests" (
        "id" SERIAL NOT NULL,
        "status" "building_join_requests_status_enum" NOT NULL DEFAULT 'pending',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "userId" integer NOT NULL,
        "buildingId" integer NOT NULL,
        CONSTRAINT "PK_building_join_requests_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_building_join_requests_user_building" UNIQUE ("userId", "buildingId"),
        CONSTRAINT "FK_building_join_requests_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_building_join_requests_building" FOREIGN KEY ("buildingId")
          REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "building_join_requests"');
    await queryRunner.query('DROP TYPE "building_join_requests_status_enum"');
    await queryRunner.query('DROP TABLE "user_identities"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN "emailVerified"');
    // Password nullability is deliberately retained: OAuth-only accounts may exist.
  }
}
