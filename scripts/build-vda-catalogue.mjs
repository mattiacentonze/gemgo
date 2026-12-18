import fs from "node:fs";
import path from "node:path";

const RAW_PATH =
  "/home/mcentonze1-iit.local/.gemini/antigravity-cli/brain/208b4036-f3a0-4923-ac77-90c299f04eb4/scratch/vda-wikidata-raw.json";
const DESTINATIONS_PATH = path.resolve("app/data/destinations.json");
const SOURCES_JSON_PATH = path.resolve("app/data/vda-sources.json");
const SOURCES_MD_PATH = path.resolve("docs/vda-locations-sources.md");

const rawRows = JSON.parse(fs.readFileSync(RAW_PATH, "utf8"));
const existingData = JSON.parse(fs.readFileSync(DESTINATIONS_PATH, "utf8"));

const toRad = (v) => (v * Math.PI) / 180;
const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Strict normalization preserving landmark nouns so e.g. Aosta Cathedral != Roman Theatre of Aosta != Aosta.
const normalizeStrict = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(aosta valley|valle d'aosta|vallee d'aoste)\b/g, " ")
    .replace(/\b(of|the|di|de|du|del|della|des|le|la|les|d|l)\b/g, " ")
    .replace(/\b(fenis|fenis castle)\b/g, "fenis")
    .replace(/\blac bleu\b/g, "lago blu")
    .replace(/\blittle st bernard\b/g, "piccolo san bernardo")
    .replace(/\bgreat st bernard\b/g, "gran san bernardo")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const parsePoint = (wkt) => {
  const m = /Point\(([-0-9.]+)\s+([-0-9.]+)\)/.exec(wkt || "");
  if (!m) return null;
  return { lon: Number(m[1]), lat: Number(m[2]) };
};

const cleanLabel = (label) =>
  String(label || "")
    .replace(/,\s*Aosta Valley$/i, "")
    .trim();

const toHttpsWikidata = (uri) =>
  String(uri || "").replace("http://www.wikidata.org/entity/", "https://www.wikidata.org/wiki/");

const mapType = (wdType, name, desc) => {
  const lower = `${wdType} ${name} ${desc}`.toLowerCase();
  if (wdType === "castle" || wdType === "fort" || lower.includes("castello") || lower.includes("castle")) {
    return "Castle";
  }
  if (wdType === "lake" || wdType === "reservoir") return "Lake";
  if (wdType === "waterfall") return "Nature spot";
  if (wdType === "national park" || wdType === "nature reserve") return "Nature reserve";
  if (wdType === "mountain pass") return "Mountain pass";
  if (wdType === "archaeological site") return "Archaeological site";
  if (wdType === "museum") return "Cultural experience";
  if (wdType === "cathedral") return "Religious heritage";
  if (wdType === "palace") return "Cultural experience";
  if (wdType === "comune of Italy") {
    if (/walser|gressoney|issime|gaby/i.test(lower)) return "Walser village";
    if (/chamois/i.test(lower)) return "Car-free village";
    if (/donnas|chambave|arnad|nus|aymavilles/i.test(lower)) return "Wine village";
    if (/courmayeur|la thuile|cogne|champorcher|valpelline|ollomont|oyace|bionaz|valsavarenche|valgrisenche/i.test(lower)) {
      return "Mountain village";
    }
    return "Village";
  }
  return null;
};

const tagsFor = (type, name, desc) => {
  const tags = new Set();
  const l = `${name} ${desc}`.toLowerCase();
  if (type === "Castle") {
    ["castles", "heritage", "local culture", "photography"].forEach((t) => tags.add(t));
  } else if (type === "Lake") {
    ["lakes", "water", "hiking", "photography", "scenic walks"].forEach((t) => tags.add(t));
  } else if (type === "Nature reserve") {
    ["nature", "wildlife", "hiking", "sustainability", "scenic walks"].forEach((t) => tags.add(t));
  } else if (type === "Nature spot") {
    ["nature", "water", "hiking", "photography", "scenic walks"].forEach((t) => tags.add(t));
  } else if (type === "Mountain pass") {
    ["mountains", "views", "hiking", "photography", "cycling"].forEach((t) => tags.add(t));
  } else if (type === "Archaeological site") {
    ["heritage", "local culture", "history", "photography"].forEach((t) => tags.add(t));
  } else if (type === "Cultural experience") {
    ["local culture", "heritage", "museum", "indoor alternative"].forEach((t) => tags.add(t));
  } else if (type === "Religious heritage") {
    ["heritage", "local culture", "architecture", "photography"].forEach((t) => tags.add(t));
  } else if (type === "Walser village") {
    ["walser", "heritage", "hidden villages", "mountain village", "local culture"].forEach((t) => tags.add(t));
  } else if (type === "Wine village") {
    ["regional food", "local culture", "historic village", "scenic walks"].forEach((t) => tags.add(t));
  } else {
    ["hidden villages", "local culture", "scenic walks", "mountains"].forEach((t) => tags.add(t));
  }
  if (/train|aosta|chatillon|verres|pont-saint-martin|donnas|hone|bard|nus|villeneuve/i.test(l)) {
    tags.add("train");
  }
  if (/family|village|museum|cathedral|castle/i.test(l)) {
    tags.add("family-friendly");
  }
  return Array.from(tags);
};

// Transparent deterministic proxy scores from Wikidata sitelinks (NOT live crowd data).
const scoreFromSitelinks = (sitelinks, type) => {
  const s = Number(sitelinks) || 0;
  let pop = Math.min(0.88, Math.max(0.22, Number((0.22 + Math.log1p(s) * 0.12).toFixed(2))));
  if (type === "Castle" && s >= 10) pop = Math.min(0.9, Number((pop + 0.08).toFixed(2)));
  if (type === "Lake" && s >= 5) pop = Math.min(0.85, Number((pop + 0.05).toFixed(2)));
  const hidden = Number(Math.max(0.2, Math.min(0.95, 1.08 - pop)).toFixed(2));
  const sustBase =
    type === "Nature reserve" || type === "Car-free village"
      ? 0.9
      : type === "Lake" || type === "Nature spot" || type === "Walser village"
        ? 0.84
        : type === "Cultural experience" || type === "Archaeological site" || type === "Religious heritage"
          ? 0.82
          : 0.78;
  return {
    popularity_score: pop,
    hidden_gem_score: hidden,
    sustainability_score: Number(sustBase.toFixed(2)),
  };
};

// Filter & group unique Wikidata entities.
const entityMap = new Map();
for (const row of rawRows) {
  const wdRaw = row.item?.value;
  if (!wdRaw) continue;
  const qid = wdRaw.split("/").pop();
  const wdUrl = toHttpsWikidata(wdRaw);
  const label = cleanLabel(row.itemLabel?.value);
  if (!label || /^Q\d+$/.test(label)) continue;
  if (/^(walls|castle|ponte vecchio|ponte in pietra|scavi|church|fortificazioni|funerary area)/i.test(label)) continue;
  if (/military shelter|fortifications$|parrocchiale/i.test(label)) continue;

  const coord = parsePoint(row.coord?.value);
  if (!coord) continue;
  if (coord.lat < 45.45 || coord.lat > 45.99 || coord.lon < 6.8 || coord.lon > 7.96) continue;

  const wdType = row.typeLabel?.value || "";
  if (wdType === "church building" || wdType === "bridge" || wdType === "city walls") continue;

  const desc = row.itemDescription?.value || "";
  const mappedType = mapType(wdType, label, desc);
  if (!mappedType) continue;

  const sitelinks = Number(row.sitelinks?.value || 0);
  const prev = entityMap.get(qid);
  const typePriority = (t) =>
    t === "Nature reserve"
      ? 5
      : t === "Castle" || t === "Archaeological site" || t === "Lake" || t === "Mountain pass"
        ? 4
        : t === "Nature spot" || t === "Cultural experience" || t === "Religious heritage"
          ? 3
          : 2;

  if (!prev || typePriority(mappedType) > typePriority(prev.destination_type)) {
    entityMap.set(qid, {
      qid,
      wdUrl,
      name: label,
      wdType,
      destination_type: mappedType,
      description: desc,
      latitude: Number(coord.lat.toFixed(4)),
      longitude: Number(coord.lon.toFixed(4)),
      sitelinks,
      enwiki: row.enwiki?.value || null,
      itwiki: row.itwiki?.value || null,
    });
  }
}

// Explicit alias map for merging Wikidata entities into existing vda_001..vda_025 IDs.
const manualMergeMap = {
  Q607126: "vda_004", // Fénis Castle -> vda_004 Fenis Castle
  Q1809093: "vda_003", // Lac Bleu -> vda_003 Lago Blu
  Q678042: "vda_023", // Little St Bernard Pass -> vda_023 Colle del Piccolo San Bernardo
  Q3614308: "vda_022", // MegaMuseo -> vda_022 Saint-Martin-de-Corléans
  Q34924: "vda_002", // Chamois comune
  Q35520: "vda_005", // Valpelline comune
  Q34805: "vda_006", // Bard comune
  Q35093: "vda_008", // Introd comune
  Q35248: "vda_009", // Ollomont comune
  Q35504: "vda_010", // Torgnon comune
  Q35082: "vda_011", // Gressoney-Saint-Jean comune
  Q34759: "vda_012", // Arvier comune
  Q35049: "vda_014", // Fontainemore comune
  Q34791: "vda_015", // Aymavilles comune
  Q34871: "vda_016", // Brusson comune
  Q35550: "vda_017", // Verrès comune
  Q35192: "vda_019", // Lillianes comune
  Q34908: "vda_020", // Chambave comune
  Q35264: "vda_021", // Perloz comune
  Q34966: "vda_024", // Châtillon comune
};

const existingBavaria = existingData.destinations.filter((d) => d.region === "Bavaria");
const existingVda = existingData.destinations
  .filter((d) => d.region === "Valle d'Aosta" || d.region === "Valle d’Aosta")
  .map((d) => ({ ...d }));

const mergeLog = [];
const sourceRecords = {};

for (const d of existingVda) {
  sourceRecords[d.id] = {
    id: d.id,
    name: d.name,
    primarySource: "GemGo team-curated pilot dataset (2026-06-07)",
    license: "Internal team curation",
    wikidataId: null,
    wikidataUrl: null,
    wikipediaUrl: null,
    mergedSources: [],
  };
}

// Separate attractions and municipalities to ensure balanced diversity (~55 attractions + ~40 villages + 25 existing = 120).
const allCands = Array.from(entityMap.values());
const attractionCands = allCands
  .filter((c) => c.wdType !== "comune of Italy")
  .sort((a, b) => b.sitelinks - a.sitelinks);
const villageCands = allCands
  .filter((c) => c.wdType === "comune of Italy")
  .sort((a, b) => b.sitelinks - a.sitelinks);

// First process ALL candidates against manualMergeMap so existing vda_001..vda_025 get their Wikidata provenance.
const remainingAttractions = [];
const remainingVillages = [];

for (const cand of [...attractionCands, ...villageCands]) {
  const manualId = manualMergeMap[cand.qid];
  if (manualId) {
    const target = existingVda.find((x) => x.id === manualId);
    if (target) {
      const dist = haversineKm(target.latitude, target.longitude, cand.latitude, cand.longitude);
      const rec = sourceRecords[target.id];
      if (!rec.wikidataId) {
        rec.wikidataId = cand.qid;
        rec.wikidataUrl = cand.wdUrl;
        rec.wikipediaUrl = cand.enwiki || cand.itwiki || null;
      }
      rec.mergedSources.push({
        source: "Wikidata",
        qid: cand.qid,
        name: cand.name,
        url: cand.wdUrl,
        wikipediaUrl: cand.enwiki || cand.itwiki || null,
        distanceKm: Number(dist.toFixed(2)),
        license: "CC0-1.0",
      });
      mergeLog.push({
        targetId: target.id,
        targetName: target.name,
        mergedName: cand.name,
        qid: cand.qid,
        distanceKm: Number(dist.toFixed(2)),
      });
      continue;
    }
  }
  if (cand.wdType === "comune of Italy") remainingVillages.push(cand);
  else remainingAttractions.push(cand);
}

// Balanced selection order: top 60 distinct attractions + top 35 distinct villages (+ 25 existing = 120).
const addedVda = [];
let nextIdNum = 26;

const addIfUnique = (cand) => {
  const candNorm = normalizeStrict(cand.name);
  const current = [...existingVda, ...addedVda];
  const dup = current.find((cur) => {
    const curNorm = normalizeStrict(cur.name);
    if (candNorm && curNorm && candNorm === curNorm) return true;
    const dist = haversineKm(cur.latitude, cur.longitude, cand.latitude, cand.longitude);
    // Merge only if VERY close (< 150m) AND same general type.
    if (dist < 0.15 && cur.destination_type === cand.destination_type) return true;
    return false;
  });

  if (dup) {
    const dist = haversineKm(dup.latitude, dup.longitude, cand.latitude, cand.longitude);
    const rec = sourceRecords[dup.id];
    if (rec) {
      if (!rec.wikidataId) {
        rec.wikidataId = cand.qid;
        rec.wikidataUrl = cand.wdUrl;
        rec.wikipediaUrl = cand.enwiki || cand.itwiki || null;
      }
      rec.mergedSources.push({
        source: "Wikidata",
        qid: cand.qid,
        name: cand.name,
        url: cand.wdUrl,
        wikipediaUrl: cand.enwiki || cand.itwiki || null,
        distanceKm: Number(dist.toFixed(2)),
        license: "CC0-1.0",
      });
    }
    mergeLog.push({
      targetId: dup.id,
      targetName: dup.name,
      mergedName: cand.name,
      qid: cand.qid,
      distanceKm: Number(dist.toFixed(2)),
    });
    return false;
  }

  let description = cand.description?.trim() || "";
  if (
    !description ||
    description.length < 28 ||
    /^(building in|palace in|castle in|lake in|museum in|italian museum|italian municipality|comune in|lago italiano)/i.test(description)
  ) {
    const typePhrase = {
      Castle: "historic castle and Alpine heritage landmark",
      Lake: "high-altitude Alpine lake",
      "Nature reserve": "protected Alpine nature area",
      "Nature spot": "scenic natural landmark in the Alps",
      "Mountain pass": "historic Alpine mountain pass",
      "Archaeological site": "archaeological heritage site",
      "Cultural experience": "cultural venue and museum",
      "Religious heritage": "historic religious heritage site",
      "Walser village": "traditional Walser Alpine village",
      "Wine village": "historic Valle d’Aosta wine village",
      "Mountain village": "Alpine mountain village",
      "Car-free village": "car-free Alpine village",
      Village: "traditional Valle d’Aosta village",
    }[cand.destination_type] || "Alpine destination";
    description = `${cand.name} is a ${typePhrase} in Valle d’Aosta, Italy (source: Wikidata ${cand.qid}).`;
  } else {
    description = description.charAt(0).toUpperCase() + description.slice(1);
    if (!/[.!?]$/.test(description)) description += ".";
  }

  const id = `vda_${String(nextIdNum++).padStart(3, "0")}`;
  const scores = scoreFromSitelinks(cand.sitelinks, cand.destination_type);
  addedVda.push({
    id,
    name: cand.name,
    region: "Valle d'Aosta",
    country: "Italy",
    latitude: cand.latitude,
    longitude: cand.longitude,
    destination_type: cand.destination_type,
    ...scores,
    description,
    tags: tagsFor(cand.destination_type, cand.name, description),
  });
  sourceRecords[id] = {
    id,
    name: cand.name,
    primarySource: "Wikidata SPARQL (CC0-1.0)",
    license: "CC0-1.0",
    wikidataId: cand.qid,
    wikidataUrl: cand.wdUrl,
    wikipediaUrl: cand.enwiki || cand.itwiki || null,
    sitelinks: cand.sitelinks,
    mergedSources: [],
  };
  return true;
};

// Keep category caps balanced so we get castles, lakes, passes, reserves, museums, archaeological sites AND villages.
const typeCounts = {};
const typeCaps = { Castle: 20, Lake: 15, "Mountain pass": 10 };
let attractionsAdded = 0;
for (const cand of remainingAttractions) {
  if (attractionsAdded >= 60) break;
  const cap = typeCaps[cand.destination_type];
  if (cap && (typeCounts[cand.destination_type] || 0) >= cap) continue;
  if (addIfUnique(cand)) {
    attractionsAdded++;
    typeCounts[cand.destination_type] = (typeCounts[cand.destination_type] || 0) + 1;
  }
}

let villagesAdded = 0;
for (const cand of remainingVillages) {
  if (existingVda.length + addedVda.length >= 120) break;
  if (addIfUnique(cand)) villagesAdded++;
}

const finalVda = [...existingVda, ...addedVda];
const finalDestinations = [...existingBavaria, ...finalVda];

fs.writeFileSync(
  DESTINATIONS_PATH,
  `${JSON.stringify(
    {
      meta: {
        ...existingData.meta,
        version: "1.1.0",
        generated: "2026-12-18",
        total_entries: finalDestinations.length,
        vda_entries: finalVda.length,
        bavaria_entries: existingBavaria.length,
        sources: [
          "GemGo team-curated pilot dataset (2026-06-07)",
          "Wikidata SPARQL API (CC0-1.0, queried 2026-12-18)",
        ],
      },
      destinations: finalDestinations,
    },
    null,
    2,
  )}\n`,
);

fs.writeFileSync(
  SOURCES_JSON_PATH,
  `${JSON.stringify(
    {
      generated: "2026-12-18",
      region: "Valle d'Aosta",
      totalLocations: finalVda.length,
      existingPreserved: existingVda.length,
      newlyAdded: addedVda.length,
      attractionsAdded,
      villagesAdded,
      mergedDuplicates: mergeLog.length,
      scoringMethodology:
        "popularity_score is a deterministic proxy derived from Wikidata sitelink count (0.22–0.90) — NOT live visitor occupancy data. hidden_gem_score = clamp(1.08 - popularity_score, 0.20, 0.95). sustainability_score reflects destination category defaults (nature reserves & car-free villages highest).",
      sources: Object.values(sourceRecords),
      mergeLog,
    },
    null,
    2,
  )}\n`,
);

const mdLines = [
  "# Valle d'Aosta Locations — Sources & Deduplication Log",
  "",
  `- **Generated:** 2026-12-18`,
  `- **Total Valle d'Aosta locations:** ${finalVda.length} (${existingVda.length} existing preserved + ${addedVda.length} newly added: ${attractionsAdded} attractions & ${villagesAdded} Alpine villages)`,
  `- **Duplicates merged:** ${mergeLog.length}`,
  `- **Bavaria locations preserved (hidden in public MVP):** ${existingBavaria.length}`,
  "",
  "## Primary Sources & Licences",
  "",
  "| Source | Licence | Purpose |",
  "| --- | --- | --- |",
  "| GemGo team-curated pilot dataset (2026-06-07) | Internal team curation | Original 25 `vda_001`–`vda_025` entries preserved with stable IDs |",
  "| [Wikidata SPARQL API](https://query.wikidata.org/sparql) (`wdt:P131* wd:Q1222`) | CC0-1.0 | Verified coordinates, categories, English/Italian labels, QIDs & Wikipedia links |",
  "| Wikipedia (en/it) linked from Wikidata | CC BY-SA 4.0 | Reference links for editorial verification |",
  "",
  "## Scoring Transparency",
  "",
  "> **Important:** No live crowd or occupancy data are fabricated.",
  "> `popularity_score` for newly added entries is a deterministic proxy computed from Wikidata sitelink count (`0.22–0.90`).",
  "> `hidden_gem_score = clamp(1.08 - popularity_score, 0.20, 0.95)`.",
  "> `sustainability_score` is a category default (nature reserves and car-free villages scored highest).",
  "",
  "## Deduplication & Merge Log",
  "",
  "| Target ID | Target Name | Merged Wikidata Entity | QID | Distance (km) |",
  "| --- | --- | --- | --- | --- |",
  ...mergeLog.map(
    (m) =>
      `| \`${m.targetId}\` | ${m.targetName} | ${m.mergedName} | [${m.qid}](https://www.wikidata.org/wiki/${m.qid}) | ${m.distanceKm} |`,
  ),
  "",
  "## Complete Valle d'Aosta Catalogue",
  "",
  "| ID | Name | Type | Lat | Lon | Primary Source | Wikidata | Wikipedia |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ...finalVda.map((d) => {
    const rec = sourceRecords[d.id];
    const wdLink = rec?.wikidataId ? `[${rec.wikidataId}](${rec.wikidataUrl})` : "—";
    const wikiLink = rec?.wikipediaUrl ? `[Article](${rec.wikipediaUrl})` : "—";
    return `| \`${d.id}\` | ${d.name} | ${d.destination_type} | ${d.latitude} | ${d.longitude} | ${rec?.primarySource ?? "—"} | ${wdLink} | ${wikiLink} |`;
  }),
  "",
];

fs.mkdirSync(path.dirname(SOURCES_MD_PATH), { recursive: true });
fs.writeFileSync(SOURCES_MD_PATH, mdLines.join("\n"));

const byType = {};
for (const x of finalVda) byType[x.destination_type] = (byType[x.destination_type] || 0) + 1;
console.log(
  JSON.stringify(
    {
      totalDestinations: finalDestinations.length,
      vdaTotal: finalVda.length,
      attractionsAdded,
      villagesAdded,
      bavariaPreserved: existingBavaria.length,
      mergedDuplicates: mergeLog.length,
      byType,
    },
    null,
    2,
  ),
);
