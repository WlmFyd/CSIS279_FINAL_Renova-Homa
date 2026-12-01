import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserFaceProfiles1764626400000 implements MigrationInterface {
  name = 'AddUserFaceProfiles1764626400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "user_face_profiles" (
        "id" SERIAL NOT NULL,
        "userId" integer NOT NULL,
        "descriptor" jsonb NOT NULL,
        "consentedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_face_profiles_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_user_face_profiles_user" UNIQUE ("userId"),
        CONSTRAINT "FK_user_face_profiles_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "user_face_profiles"');
  }
}
