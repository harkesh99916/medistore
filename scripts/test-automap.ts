import { autoMap, detectSource } from "../src/lib/import";

const cases: string[][] = [
  ["Company Name", "Batch", "Qty"], // lone "...Name" is a company col, not medicine
  ["Item Name", "Company Name", "Qty", "MRP"], // both present
  ["Particulars", "Closing Quantity", "Closing Rate", "Closing Value"], // Tally-ish
  ["Name", "Mfg", "Stock"], // bare Name = medicine name
];

for (const headers of cases) {
  console.log(headers.join(" | "), "=>", detectSource(headers), JSON.stringify(autoMap(headers)));
}
