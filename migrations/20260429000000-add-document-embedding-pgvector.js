"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('CREATE EXTENSION IF NOT EXISTS vector;');
    await queryInterface.sequelize.query(
      'ALTER TABLE "Documents" ADD COLUMN IF NOT EXISTS "embedding" vector(768);',
    );
    await queryInterface.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "documents_embedding_hnsw_idx" ON "Documents" USING hnsw ("embedding" vector_cosine_ops);',
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'DROP INDEX IF EXISTS "documents_embedding_hnsw_idx";',
    );
    await queryInterface.sequelize.query(
      'ALTER TABLE "Documents" DROP COLUMN IF EXISTS "embedding";',
    );
  },
};
