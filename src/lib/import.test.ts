import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  parseTable,
  detectSource,
  autoMap,
  rowToItem,
  mapRows,
  toNumber,
  toInt,
  MAX_IMPORT_ROWS,
  UnsupportedFileError,
  type Mapping,
} from "./import";

const buf = (s: string): ArrayBuffer => new TextEncoder().encode(s).buffer as ArrayBuffer;

describe("rowToItem — field + number parsing", () => {
  const m: Mapping = {
    name: 0,
    quantity: 1,
    mrp: 2,
    manufacturer: 3,
    generic: 4,
    brand: 5,
    ptr: 6,
    ptc: 7,
    unit: 8,
  };

  test("maps a full row", () => {
    const item = rowToItem(
      ["Paracetamol 650", "120", "31.50", "Micro Labs", "Paracetamol", "Dolo 650", "20", "25", "strip"],
      m,
    );
    assert.deepEqual(item, {
      name: "Paracetamol 650",
      quantity: 120,
      mrp: 31.5,
      manufacturer: "Micro Labs",
      generic: "Paracetamol",
      brand: "Dolo 650",
      ptr: 20,
      ptc: 25,
      unit: "strip",
    });
  });

  test("returns null when the name is empty", () => {
    assert.equal(rowToItem(["", "5"], { name: 0, quantity: 1 }), null);
    assert.equal(rowToItem(["   ", "5"], { name: 0, quantity: 1 }), null);
  });

  test("trims the name", () => {
    assert.equal(rowToItem(["  Amoxicillin  "], { name: 0 })?.name, "Amoxicillin");
  });

  // Regression: a decimal quantity used to drop the dot ("12.5" -> 125).
  test("rounds a decimal quantity instead of stripping the dot", () => {
    assert.equal(rowToItem(["Med", "12.5"], { name: 0, quantity: 1 })?.quantity, 13);
    assert.equal(rowToItem(["Med", "12.4"], { name: 0, quantity: 1 })?.quantity, 12);
  });

  test("parses thousands separators in quantity and price", () => {
    const item = rowToItem(["Med", "1,200", "1,234.50"], { name: 0, quantity: 1, mrp: 2 });
    assert.equal(item?.quantity, 1200);
    assert.equal(item?.mrp, 1234.5);
  });

  test("strips currency symbols from price", () => {
    assert.equal(rowToItem(["Med", "0", "₹85.00"], { name: 0, quantity: 1, mrp: 2 })?.mrp, 85);
  });

  test("non-numeric or empty numbers become null", () => {
    const item = rowToItem(["Med", "abc", ""], { name: 0, quantity: 1, mrp: 2 });
    assert.equal(item?.quantity, null);
    assert.equal(item?.mrp, null);
  });

  test("unmapped (-1) and out-of-range columns yield null fields", () => {
    const item = rowToItem(["OnlyName"], { name: 0, quantity: 1, mrp: -1 });
    assert.equal(item?.name, "OnlyName");
    assert.equal(item?.quantity, null); // index 1 is out of range
    assert.equal(item?.mrp, null); // unmapped
  });
});

describe("mapRows", () => {
  test("drops rows without a name and keeps the rest", () => {
    const rows = [["Med A", "5"], ["", "9"], ["Med B", "3"]];
    const items = mapRows(rows, { name: 0, quantity: 1 });
    assert.equal(items.length, 2);
    assert.deepEqual(items.map((i) => i.name), ["Med A", "Med B"]);
  });
});

describe("autoMap — column detection", () => {
  test("maps generic headers to their fields", () => {
    const map = autoMap(["Medicine Name", "Quantity", "MRP", "Manufacturer", "Generic", "Brand"]);
    assert.equal(map.name, 0);
    assert.equal(map.quantity, 1);
    assert.equal(map.mrp, 2);
    assert.equal(map.manufacturer, 3);
    assert.equal(map.generic, 4);
    assert.equal(map.brand, 5);
  });

  test("a lone 'Company Name' column is manufacturer, not name", () => {
    const map = autoMap(["Company Name"]);
    assert.equal(map.manufacturer, 0);
    assert.equal(map.name, -1);
  });

  test("strong aliases win before weak fallbacks claim a column", () => {
    // "Item Name" is a strong name alias; "Rate" is only a weak mrp fallback.
    const map = autoMap(["Item Name", "Rate"]);
    assert.equal(map.name, 0);
    assert.equal(map.mrp, 1);
  });

  test("each column is claimed by at most one field", () => {
    const map = autoMap(["Qty", "MRP"]);
    const used = Object.values(map).filter((i) => i >= 0);
    assert.equal(new Set(used).size, used.length);
  });

  test("unmatched headers stay -1", () => {
    const map = autoMap(["Totally Unrelated"]);
    assert.equal(map.name, -1);
  });
});

describe("detectSource", () => {
  test("Tally: particulars + closing", () => {
    assert.equal(detectSource(["Particulars", "Closing Qty"]), "Tally");
  });
  test("Marg: closing qty without particulars", () => {
    assert.equal(detectSource(["Item", "Closing Qty", "Company"]), "Marg");
  });
  test("Vyapar: item name + sale price", () => {
    assert.equal(detectSource(["Item Name", "Sale Price"]), "Vyapar");
  });
  test("Generic: anything else", () => {
    assert.equal(detectSource(["Name", "MRP"]), "Generic");
  });
});

describe("parseTable — CSV", () => {
  test("parses headers and rows, trimming and skipping blank lines", async () => {
    const csv = "Name, Qty ,MRP\nParacetamol, 120 ,31.50\n\nCetirizine,90,28\n";
    const { headers, rows } = await parseTable("stock.csv", buf(csv));
    assert.deepEqual(headers, ["Name", "Qty", "MRP"]);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0], ["Paracetamol", "120", "31.50"]);
    assert.deepEqual(rows[1], ["Cetirizine", "90", "28"]);
  });

  test("end-to-end: parse -> autoMap -> mapRows", async () => {
    const csv = "Medicine,Quantity,MRP,Manufacturer\nDolo 650,240,31.50,Micro Labs\n";
    const { headers, rows } = await parseTable("x.csv", buf(csv));
    const items = mapRows(rows, autoMap(headers));
    assert.equal(items.length, 1);
    assert.deepEqual(items[0], {
      name: "Dolo 650",
      quantity: 240,
      mrp: 31.5,
      manufacturer: "Micro Labs",
      brand: null,
      generic: null,
      ptr: null,
      ptc: null,
      unit: null,
    });
  });

  test("caps the number of data rows at MAX_IMPORT_ROWS", async () => {
    const lines = ["Name,Qty"];
    for (let i = 0; i < MAX_IMPORT_ROWS + 50; i++) lines.push(`Med ${i},1`);
    const { rows } = await parseTable("big.csv", buf(lines.join("\n")));
    assert.equal(rows.length, MAX_IMPORT_ROWS);
  });
});

describe("autoMap — real vendor export headers", () => {
  test("Marg (Item Name / Company / Pack / Closing Qty / M.R.P)", () => {
    const headers = ["Item Name", "Company", "Pack", "Batch No", "Closing Qty", "M.R.P", "Sale Rate"];
    assert.equal(detectSource(headers), "Marg");
    const map = autoMap(headers);
    assert.equal(map.name, 0);
    assert.equal(map.manufacturer, 1); // "Company", not the item name
    assert.equal(map.unit, 2); // "Pack"
    assert.equal(map.quantity, 4); // "Closing Qty"
    assert.equal(map.mrp, 5); // "M.R.P", not "Sale Rate"
  });

  test("Tally (Particulars / Closing Qty / Closing Rate)", () => {
    const headers = ["Particulars", "Closing Qty", "Closing Rate", "Closing Value"];
    assert.equal(detectSource(headers), "Tally");
    const map = autoMap(headers);
    assert.equal(map.name, 0); // "Particulars"
    assert.equal(map.quantity, 1); // "Closing Qty"
    assert.equal(map.mrp, 2); // "Closing Rate"
  });

  test("Vyapar (Item Name / Sale Price / Purchase Price / Stock Quantity / MRP)", () => {
    const headers = ["Item Name", "Sale Price", "Purchase Price", "Stock Quantity", "MRP"];
    assert.equal(detectSource(headers), "Vyapar");
    const map = autoMap(headers);
    assert.equal(map.name, 0);
    assert.equal(map.ptr, 2); // "Purchase Price"
    assert.equal(map.quantity, 3); // "Stock Quantity"
    assert.equal(map.mrp, 4); // "MRP", not "Sale Price"
  });

  test("our own template header (name,manufacturer,brand,generic,mrp,quantity,ptr,ptc)", () => {
    const headers = ["name", "manufacturer", "brand", "generic", "mrp", "quantity", "ptr", "ptc"];
    assert.equal(detectSource(headers), "Generic");
    assert.deepEqual(autoMap(headers), {
      name: 0,
      manufacturer: 1,
      brand: 2,
      generic: 3,
      mrp: 4,
      quantity: 5,
      ptr: 6,
      ptc: 7,
      unit: -1,
    });
  });

  test("disambiguates 'Product Name' (name) from 'Company Name' (manufacturer)", () => {
    const map = autoMap(["Product Name", "Company Name", "Qty", "MRP"]);
    assert.equal(map.name, 0); // Product Name
    assert.equal(map.manufacturer, 1); // Company Name
    assert.equal(map.quantity, 2);
    assert.equal(map.mrp, 3);
  });
});

describe("negative / oversold quantities", () => {
  const qty = (v: string) => rowToItem(["Crocin", v], { name: 0, quantity: 1 })!.quantity;
  test("-5, (5), 5- and unicode minus import as 0, not 5", () => {
    assert.equal(qty("-5"), 0);
    assert.equal(qty("(12)"), 0);
    assert.equal(qty("5-"), 0);
    assert.equal(qty("−3"), 0);
  });
  test("positive values are unchanged", () => {
    assert.equal(qty("12"), 12);
    assert.equal(qty("12.5"), 13);
    assert.equal(qty("1,200"), 1200);
    assert.equal(qty(""), null);
  });
});

describe("parseTable row cap", () => {
  test("reports the real row count beyond MAX_IMPORT_ROWS", async () => {
    const csv = "name,qty\n" + Array.from({ length: MAX_IMPORT_ROWS + 7 }, (_, i) => `Med ${i},1`).join("\n");
    const t = await parseTable("x.csv", new TextEncoder().encode(csv).buffer as ArrayBuffer);
    assert.equal(t.rows.length, MAX_IMPORT_ROWS);
    assert.equal(t.totalRows, MAX_IMPORT_ROWS + 7);
  });
});

describe("file encodings and formats", () => {
  const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
  test("Windows-1252 (ANSI) CSV keeps ® and µ", async () => {
    const t = await parseTable("s.csv", ab(Buffer.from("Item Name,Qty\r\nCorex Syrup 100ml \xAE,5\r\nVitamin B\xB5 Tabs,3\r\n", "latin1")));
    assert.deepEqual(t.rows.map((r) => r[0]), ["Corex Syrup 100ml ®", "Vitamin Bµ Tabs"]);
  });
  test("UTF-8 CSV (with BOM) is unchanged", async () => {
    const t = await parseTable("s.csv", ab(Buffer.from("\uFEFFItem Name,Qty\nदवा ®,1\n", "utf8")));
    assert.equal(t.headers[0], "Item Name");
    assert.equal(t.rows[0][0], "दवा ®");
  });
  test("old .xls is refused with a clear code, by name or by content", async () => {
    const ole = ab(Buffer.concat([Buffer.from("d0cf11e0a1b11ae1", "hex"), Buffer.alloc(64)]));
    await assert.rejects(parseTable("stock.xls", ole), (e: Error) => e instanceof UnsupportedFileError && e.message === "xls");
    await assert.rejects(parseTable("renamed.csv", ole), UnsupportedFileError);
  });
});

import { cleanName, nameKey } from "./import";

test("medicine names match ignoring capitals and extra spaces", () => {
  assert.equal(nameKey("DOLO  650"), nameKey("Dolo 650"));
  assert.equal(nameKey(" dolo 650 "), "dolo 650");
  assert.notEqual(nameKey("Dolo 650"), nameKey("Dolo 500"));
  assert.equal(cleanName("  Dolo\t 650 "), "Dolo 650");
});

describe("regression: prices, units, banner rows, corrupt xlsx, varchar cap", () => {
  test("toNumber handles abbreviation dots, negatives and overflow", () => {
    assert.equal(toNumber("Rs. 31.50"), 31.5);
    assert.equal(toNumber("Rs.31.50"), 31.5);
    assert.equal(toNumber("M.R.P. 120.00"), 120);
    assert.equal(toNumber("-31.50"), null);
    assert.equal(toNumber("9".repeat(400)), null);
  });

  test("toInt handles pack suffixes, decimals and negatives", () => {
    assert.equal(toInt("15 Strip(10s)"), 15);
    assert.equal(toInt("12.5"), 13);
    assert.equal(toInt("-5"), 0);
  });

  test("rowToItem caps string fields at 191 chars (VARCHAR(191))", () => {
    const long = "x".repeat(250);
    const item = rowToItem([long, long, long], { name: 0, generic: 1, manufacturer: 2 });
    assert.equal(item?.name.length, 191);
    assert.equal(item?.generic?.length, 191);
    assert.equal(item?.manufacturer?.length, 191);
  });

  test("parseTable skips Tally/Marg banner rows above header", async () => {
    const csv = [
      "Sunrise Medical Store",
      "Lucknow, UP",
      "Stock Summary Report",
      "Particulars,Closing Qty,Closing Rate",
      "Dolo 650,240,Rs. 31.50",
    ].join("\n");
    const t = await parseTable("tally.csv", buf(csv));
    assert.deepEqual(t.headers, ["Particulars", "Closing Qty", "Closing Rate"]);
    assert.equal(t.rows.length, 1);
    const items = mapRows(t.rows, autoMap(t.headers));
    assert.equal(items[0].name, "Dolo 650");
    assert.equal(items[0].quantity, 240);
    assert.equal(items[0].mrp, 31.5);
  });

  test("parseTable rejects corrupt .xlsx with UnsupportedFileError('corrupt')", async () => {
    const junk = new TextEncoder().encode("<html>not an excel file</html>").buffer as ArrayBuffer;
    await assert.rejects(
      parseTable("bad.xlsx", junk),
      (e: Error) => e instanceof UnsupportedFileError && e.code === "corrupt",
    );
  });
});
