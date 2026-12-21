import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { planSchemaMigrations } from "./ensureSchema";

describe("planSchemaMigrations", () => {
  test("adds all missing columns and replaces unique storeId index safely", () => {
    const stmts = planSchemaMigrations({
      storeTable: "Store",
      storeCols: new Set(["id", "name", "licencenumbers"]),
      pharmacistTable: "Pharmacist",
      pharmacistCols: new Set(["id", "storeid", "name", "regnumber"]),
      pharmacistStoreIdUniqueIndexes: ["Pharmacist_storeId_key"],
      hasPharmacistStoreIdNonUniqueIndex: false,
    });

    assert.deepEqual(stmts, [
      "ALTER TABLE `Store` ADD COLUMN `licenceValidTill` VARCHAR(191) NULL",
      "ALTER TABLE `Pharmacist` ADD COLUMN `qualification` VARCHAR(191) NULL",
      "ALTER TABLE `Pharmacist` ADD COLUMN `sortOrder` INT NOT NULL DEFAULT 0",
      "ALTER TABLE `Pharmacist` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)",
      "CREATE INDEX `Pharmacist_storeId_idx` ON `Pharmacist` (`storeId`)",
      "ALTER TABLE `Pharmacist` DROP INDEX `Pharmacist_storeId_key`",
    ]);
  });

  test("returns empty list when schema is already up to date", () => {
    const stmts = planSchemaMigrations({
      storeTable: "Store",
      storeCols: new Set(["id", "licencevalidtill"]),
      pharmacistTable: "Pharmacist",
      pharmacistCols: new Set(["id", "storeid", "qualification", "sortorder", "createdat"]),
      pharmacistStoreIdUniqueIndexes: [],
      hasPharmacistStoreIdNonUniqueIndex: true,
    });
    assert.deepEqual(stmts, []);
  });

  test("returns empty list when tables do not exist yet", () => {
    const stmts = planSchemaMigrations({
      storeTable: null,
      storeCols: new Set(),
      pharmacistTable: null,
      pharmacistCols: new Set(),
      pharmacistStoreIdUniqueIndexes: [],
      hasPharmacistStoreIdNonUniqueIndex: false,
    });
    assert.deepEqual(stmts, []);
  });

  test("rejects unsafe identifiers", () => {
    assert.throws(
      () =>
        planSchemaMigrations({
          storeTable: "Store; DROP TABLE User",
          storeCols: new Set(),
          pharmacistTable: null,
          pharmacistCols: new Set(),
          pharmacistStoreIdUniqueIndexes: [],
          hasPharmacistStoreIdNonUniqueIndex: false,
        }),
      /Unsafe MySQL table identifier/,
    );
  });
});
