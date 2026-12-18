#!/usr/bin/env node
/**
 * Pre-ingestion QA validator for Valle d'Aosta tourism & weather datasets.
 *
 * Usage:
 *   node scripts/audit-tourism-dataset.mjs <dataset-type> <path-to-csv>
 *
 * Supported dataset-type values:
 *   - montur-gates    (MONTUR cluster_g.csv)
 *   - montur-classes  (MONTUR cluster_c.csv)
 *   - vda-monthly     (Valle d'Aosta monthly lodging statistics CSV)
 *   - ravda-weather   (Centro Funzionale RAVDA historical weather CSV)
 */

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import {
  parseMonturClusterClassesCsv,
  parseMonturClusterGatesCsv,
  parseRavdaHistoricalWeatherCsv,
  parseVdaMonthlyTourismCsv,
  TOURISM_DATASET_REGISTRY,
} from "../app/product/tourism-data.ts";

const [, , datasetType, filePath] = process.argv;

if (!datasetType || datasetType === "--registry") {
  console.log(JSON.stringify(TOURISM_DATASET_REGISTRY, null, 2));
  process.exit(0);
}

if (!filePath) {
  console.error(
    "Usage: node scripts/audit-tourism-dataset.mjs <montur-gates|montur-classes|vda-monthly|ravda-weather> <csv-file>",
  );
  process.exit(1);
}

const raw = await readFile(filePath, "utf8");
const sha256 = createHash("sha256").update(raw).digest("hex");
const artifact = basename(filePath);

let result;
switch (datasetType) {
  case "montur-gates":
    result = parseMonturClusterGatesCsv(raw, { artifact });
    break;
  case "montur-classes":
    result = parseMonturClusterClassesCsv(raw, { artifact });
    break;
  case "vda-monthly":
    result = parseVdaMonthlyTourismCsv(raw, { artifact });
    break;
  case "ravda-weather":
    result = parseRavdaHistoricalWeatherCsv(raw, { artifact });
    break;
  default:
    console.error(`Unsupported dataset type: ${datasetType}`);
    process.exit(1);
}

console.log(
  JSON.stringify(
    {
      artifact,
      sha256,
      qa: result.qa,
      sampleRecord:
        "observations" in result
          ? result.observations[0] ?? null
          : result.records[0] ?? null,
    },
    null,
    2,
  ),
);
