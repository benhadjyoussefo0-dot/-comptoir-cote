#!/usr/bin/env node
// Ajoute une montre au suivi. Lancé par le workflow « Ajouter une référence » ou en local :
// node scripts/add-reference.mjs --brand "Omega" --model "Speedmaster Professional" --ref "310.30.42.50.01.001" \
//   [--ebay "Omega 310.30.42.50.01.001"] [--reddit "310.30.42"] [--prix 5200]
// La fiche créée est minimale : on la complète à la main dans data/references.json.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compact } from "./lib/text.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "data", "references.json");

function arg(name) {
  const i = process.argv.indexOf(name);
  const v = i > 0 ? process.argv[i + 1] : process.env[`INPUT_${name.replace(/^--/, "").toUpperCase()}`];
  return v && String(v).trim() ? String(v).trim() : null;
}

const slug = (s) => compact(s).replace(/[^a-z0-9]/g, "").slice(0, 40);

async function main() {
  const brand = arg("--brand");
  const ref = arg("--ref");
  if (!brand || !ref) {
    console.error("Marque et référence obligatoires (--brand, --ref).");
    process.exit(1);
  }
  const model = arg("--model") || "";
  const refs = JSON.parse(await readFile(FILE, "utf8"));
  const id = `${slug(brand)}-${slug(ref)}`;
  if (refs.some((r) => r.id === id)) {
    console.log(`La référence ${id} est déjà suivie.`);
    return;
  }
  const prix = Number(arg("--prix")) || null;
  const token = compact(ref).replace(/^m(?=\d)/, "");
  const entry = {
    id,
    brand,
    model,
    ref,
    aliases: [compact(ref), token, model.toLowerCase()].filter(Boolean),
    status: "Statut non vérifié",
    years: "",
    specs: {},
    retail: { eur: null, label: null },
    anchor: {
      market: prix,
      low: prix ? Math.round(prix * 0.9) : null,
      high: prix ? Math.round(prix * 1.1) : null,
      date: new Date().toISOString().slice(0, 10),
      basis: prix ? "Prix de départ saisi à l'ajout" : "En attente des premières annonces",
    },
    study: { days: null, salesYear: null, listings: null, vol: null, trend: null, trendNote: null },
    offer: null,
    hype: { score: 50, note: "valeur neutre à l'ajout" },
    fake: "moyen",
    service: null,
    warranty: "",
    naked: 0.12,
    auth: [],
    pitfalls: [],
    generations: [],
    sources: [],
    added: { at: new Date().toISOString(), by: process.env.GITHUB_ACTOR || "local" },
    queries: { ebay: arg("--ebay") || `${brand} ${ref}`, reddit: arg("--reddit") || `"${ref}"` },
    match: { any: [token.toLowerCase()], none: [] },
  };
  refs.push(entry);
  await writeFile(FILE, JSON.stringify(refs, null, 1) + "\n");
  console.log(`Ajoutée : ${brand} ${ref} (${id}). Requête eBay « ${entry.queries.ebay} », Reddit « ${entry.queries.reddit} ».`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
