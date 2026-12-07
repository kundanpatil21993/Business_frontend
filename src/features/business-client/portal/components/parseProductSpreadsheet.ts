import * as XLSX from "xlsx";

export type ImportedProductRow = {
  productName: string;
  quantity: number;
  unit: string;
  brandPreference: string;
  productDescription: string;
  size: string;
  gsm: string;
  color: string;
  model: string;
  quality: string;
  referencePrice: string;
  remarks: string;
};

function normalizedHeader(value: unknown) {
  return String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cell(row: unknown[], headers: string[], aliases: string[]) {
  const index = headers.findIndex((header) => aliases.includes(header));
  return index < 0 ? "" : String(row[index] ?? "").trim();
}

export async function parseProductSpreadsheet(file: File) {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) throw new Error("The spreadsheet does not contain a worksheet.");
  const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, {
    header: 1,
    defval: "",
    raw: false,
  });
  if (rows.length < 2) throw new Error("Add a header row and at least one product row.");

  const headers = rows[0].map(normalizedHeader);
  const nameAliases = ["productname", "product", "item", "itemname", "name"];
  const quantityAliases = ["quantity", "qty", "requestedquantity"];
  const unitAliases = ["unit", "uom", "unitofmeasure"];
  if (!headers.some((header) => nameAliases.includes(header)) ||
      !headers.some((header) => quantityAliases.includes(header)) ||
      !headers.some((header) => unitAliases.includes(header))) {
    throw new Error("Required columns: Product Name, Quantity, and Unit.");
  }

  const items: ImportedProductRow[] = [];
  const errors: string[] = [];
  rows.slice(1, 101).forEach((row, index) => {
    if (row.every((value) => String(value ?? "").trim() === "")) return;
    const productName = cell(row, headers, nameAliases);
    const quantityText = cell(row, headers, quantityAliases);
    const unit = cell(row, headers, unitAliases);
    const quantity = Number(quantityText);
    const rowErrors: string[] = [];
    if (!productName) rowErrors.push("product name is missing");
    if (!quantityText || !Number.isFinite(quantity) || quantity <= 0) rowErrors.push("quantity must be greater than zero");
    if (!unit) rowErrors.push("unit is missing");
    const referencePriceText = cell(row, headers, ["referenceprice", "price", "unitprice"]);
    const referencePrice = referencePriceText ? Number(referencePriceText.replace(/[₹,\s]/g, "")) : undefined;
    if (referencePriceText && (!Number.isFinite(referencePrice) || (referencePrice ?? -1) < 0)) {
      rowErrors.push("reference price must be zero or greater");
    }
    if (rowErrors.length) {
      errors.push(`Row ${index + 2}: ${rowErrors.join(", ")}.`);
      return;
    }
    items.push({
      productName,
      quantity,
      unit,
      brandPreference: cell(row, headers, ["brand", "brandpreference"]),
      productDescription: cell(row, headers, ["description", "productdescription"]),
      size: cell(row, headers, ["size"]),
      gsm: cell(row, headers, ["gsm"]),
      color: cell(row, headers, ["colour", "color"]),
      model: cell(row, headers, ["model"]),
      quality: cell(row, headers, ["quality"]),
      referencePrice: referencePrice === undefined ? "" : String(referencePrice),
      remarks: cell(row, headers, ["remarks", "notes", "additionalremarks"]),
    });
  });
  if (rows.length > 101) {
    errors.push("A product list can contain up to 100 product rows. Split the file and upload additional lists.");
  }
  if (!items.length && !errors.length) throw new Error("No product rows were found.");
  return { items, errors };
}
