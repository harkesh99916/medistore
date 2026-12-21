const SAFE_IDENT = /^[A-Za-z0-9_]+$/;

function assertIdent(name: string, kind: string): string {
  if (!SAFE_IDENT.test(name)) {
    throw new Error(`Unsafe MySQL ${kind} identifier: ${name}`);
  }
  return `\`${name}\``;
}

export type SchemaSnapshot = {
  storeTable: string | null;
  storeCols: Set<string>; // lowercase column names
  pharmacistTable: string | null;
  pharmacistCols: Set<string>; // lowercase column names
  pharmacistStoreIdUniqueIndexes: string[]; // exact index names with NON_UNIQUE = 0 (excluding PRIMARY)
  hasPharmacistStoreIdNonUniqueIndex: boolean;
};

/**
 * Pure planner that returns ONLY the missing MySQL DDL statements needed to
 * bring an existing database up to the current Prisma schema non-destructively.
 * Creates the non-unique `storeId` index BEFORE dropping any unique index on
 * `storeId` so MySQL's foreign-key constraint stays indexed.
 */
export function planSchemaMigrations(snap: SchemaSnapshot): string[] {
  const stmts: string[] = [];

  if (snap.storeTable) {
    const storeTbl = assertIdent(snap.storeTable, "table");
    if (!snap.storeCols.has("licencevalidtill")) {
      stmts.push(`ALTER TABLE ${storeTbl} ADD COLUMN \`licenceValidTill\` VARCHAR(191) NULL`);
    }
  }

  if (snap.pharmacistTable) {
    const phTbl = assertIdent(snap.pharmacistTable, "table");
    if (!snap.pharmacistCols.has("qualification")) {
      stmts.push(`ALTER TABLE ${phTbl} ADD COLUMN \`qualification\` VARCHAR(191) NULL`);
    }
    if (!snap.pharmacistCols.has("sortorder")) {
      stmts.push(`ALTER TABLE ${phTbl} ADD COLUMN \`sortOrder\` INT NOT NULL DEFAULT 0`);
    }
    if (!snap.pharmacistCols.has("createdat")) {
      stmts.push(
        `ALTER TABLE ${phTbl} ADD COLUMN \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      );
    }
    if (!snap.hasPharmacistStoreIdNonUniqueIndex) {
      stmts.push(`CREATE INDEX \`Pharmacist_storeId_idx\` ON ${phTbl} (\`storeId\`)`);
    }
    for (const idx of snap.pharmacistStoreIdUniqueIndexes) {
      stmts.push(`ALTER TABLE ${phTbl} DROP INDEX ${assertIdent(idx, "index")}`);
    }
  }

  return stmts;
}

const g = globalThis as unknown as { __medistoreSchemaEnsured?: Promise<void> };

/**
 * Idempotent startup check for MySQL deployments (e.g. Hostinger shared hosting)
 * where `prisma db push` may not run automatically on every deploy. Safe to run
 * during build/CI (skips when DATABASE_URL is absent and logs rather than throws).
 */
export function ensureSchema(): Promise<void> {
  if (!process.env.DATABASE_URL) return Promise.resolve();
  if (!g.__medistoreSchemaEnsured) {
    g.__medistoreSchemaEnsured = runEnsureSchema().catch((err) => {
      console.warn("[ensureSchema] Skipped or failed:", err instanceof Error ? err.message : err);
    });
  }
  return g.__medistoreSchemaEnsured;
}

async function runEnsureSchema(): Promise<void> {
  const { prisma } = await import("./db");

  const tables = await prisma.$queryRaw<Array<{ TABLE_NAME: string }>>`
    SELECT TABLE_NAME
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = DATABASE()
      AND LOWER(TABLE_NAME) IN ('store', 'pharmacist')
  `;

  const storeTable = tables.find((t) => t.TABLE_NAME.toLowerCase() === "store")?.TABLE_NAME ?? null;
  const pharmacistTable =
    tables.find((t) => t.TABLE_NAME.toLowerCase() === "pharmacist")?.TABLE_NAME ?? null;

  if (!storeTable && !pharmacistTable) return;

  const cols = await prisma.$queryRaw<Array<{ TABLE_NAME: string; COLUMN_NAME: string }>>`
    SELECT TABLE_NAME, COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND LOWER(TABLE_NAME) IN ('store', 'pharmacist')
  `;

  const storeCols = new Set<string>();
  const pharmacistCols = new Set<string>();
  for (const c of cols) {
    const tbl = c.TABLE_NAME.toLowerCase();
    const col = c.COLUMN_NAME.toLowerCase();
    if (tbl === "store") storeCols.add(col);
    if (tbl === "pharmacist") pharmacistCols.add(col);
  }

  const pharmacistStoreIdUniqueIndexes: string[] = [];
  let hasPharmacistStoreIdNonUniqueIndex = false;

  if (pharmacistTable) {
    const stats = await prisma.$queryRaw<Array<{ INDEX_NAME: string; NON_UNIQUE: number | bigint }>>`
      SELECT INDEX_NAME, NON_UNIQUE
      FROM INFORMATION_SCHEMA.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND LOWER(TABLE_NAME) = 'pharmacist'
        AND LOWER(COLUMN_NAME) = 'storeid'
        AND INDEX_NAME <> 'PRIMARY'
    `;
    const uniqueSeen = new Set<string>();
    for (const s of stats) {
      if (Number(s.NON_UNIQUE) === 0) {
        if (!uniqueSeen.has(s.INDEX_NAME)) {
          uniqueSeen.add(s.INDEX_NAME);
          pharmacistStoreIdUniqueIndexes.push(s.INDEX_NAME);
        }
      } else {
        hasPharmacistStoreIdNonUniqueIndex = true;
      }
    }
  }

  const stmts = planSchemaMigrations({
    storeTable,
    storeCols,
    pharmacistTable,
    pharmacistCols,
    pharmacistStoreIdUniqueIndexes,
    hasPharmacistStoreIdNonUniqueIndex,
  });

  for (const sql of stmts) {
    await prisma.$executeRawUnsafe(sql);
  }
}
