import { readFile, readdir } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { artifacts } from "../js/data/artifacts.js";
import { lineages } from "../js/data/lineages.js";
import { projects } from "../js/data/projects.js";
import { timelineEntries } from "../js/data/timeline-data.js";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const errors = [];
const projectIds = new Set(projects.map((project) => project.id));
const artifactIds = new Set(artifacts.map((artifact) => artifact.id));
const hazardLabels = new Map([
  [1, "SAFE TO OPEN"],
  [2, "QUESTIONABLE MATERIAL"],
  [3, "DO NOT DEPLOY"],
  [4, "CODE BIOHAZARD"],
  [5, "CONTAINMENT FAILURE"],
]);

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function duplicates(values) {
  const seen = new Set();
  return values.filter((value) => {
    if (seen.has(value)) return true;
    seen.add(value);
    return false;
  });
}

assert(projects.length === 12, `Se esperaban 12 colecciones; hay ${projects.length}.`);
assert(duplicates(projects.map((project) => project.id)).length === 0, "Hay IDs de proyecto duplicados.");
assert(duplicates(projects.map((project) => project.collection)).length === 0, "Hay números de colección duplicados.");

for (const project of projects) {
  assert(/^\d{3}$/.test(project.collection), `${project.id}: collection debe tener tres dígitos.`);
  assert(Boolean(project.name && project.summary && project.fileTree), `${project.id}: faltan identidad, resumen o árbol.`);
  assert(typeof project.epitaph === "string" && project.epitaph.trim().length > 0, `${project.id}: falta epitaph.`);
  assert(Array.isArray(project.topBugs) && project.topBugs.length <= 3, `${project.id}: topBugs debe tener 0–3 entradas.`);
  assert(project.ownerMemory === null || typeof project.ownerMemory === "string", `${project.id}: ownerMemory debe ser null o string.`);
  assert(Boolean(project.firstLine?.source && project.firstLine?.note), `${project.id}: firstLine necesita source y note.`);
  assert(project.firstLine?.code === null || typeof project.firstLine?.code === "string", `${project.id}: firstLine.code debe ser null o string.`);
  assert(Boolean(project.archiveQuestion?.prompt), `${project.id}: archiveQuestion necesita prompt.`);
  assert(artifactIds.has(project.archiveQuestion?.artifactId), `${project.id}: archiveQuestion.artifactId no existe.`);
  assert(project.archiveQuestion?.answer === null || typeof project.archiveQuestion?.answer === "string", `${project.id}: archiveQuestion.answer debe ser null o string.`);
  assert(hazardLabels.get(project.hazard?.level) === project.hazard?.label, `${project.id}: hazard level/label no pertenece a la escala fija.`);
  assert(typeof project.hazard?.rationale === "string" && project.hazard.rationale.trim().length > 0, `${project.id}: hazard necesita rationale.`);
  assert(project.worstFile === null || (typeof project.worstFile === "object" && !Array.isArray(project.worstFile)), `${project.id}: worstFile debe ser null u objeto.`);
  assert(Array.isArray(project.systems), `${project.id}: systems debe ser un array.`);
  assert(Array.isArray(project.commands), `${project.id}: commands debe ser un array.`);
  assert(Array.isArray(project.timestamps), `${project.id}: timestamps debe ser un array.`);

  for (const [index, bug] of (project.topBugs ?? []).entries()) {
    assert(Boolean(bug?.title && bug?.source && bug?.observation), `${project.id}: topBugs[${index}] necesita title, source y observation.`);
  }
}

assert(projects.filter((project) => project.epitaph?.trim()).length === 12, "Las 12 colecciones necesitan epitafio.");

const expectedLineages = new Map([
  ["bunny", ["bad-bunny-oficial", "benito-bot", "bbb-v5"]],
  ["bot-perdido", ["bot-perdido-oficial", "bot-perdido"]],
]);
const expectedEditions = new Map([
  ["bunny", { id: "bunny-edition", label: "BUNNY EDITION", count: 9 }],
  ["bot-perdido", { id: "perdido-edition", label: "PERDIDO EDITION", count: 5 }],
]);
const lineageDropIds = [];

assert(lineages.length === 2, `Se esperaban exactamente dos carpetas de linaje; hay ${lineages.length}.`);
assert(duplicates(lineages.map((lineage) => lineage.id)).length === 0, "Hay IDs de linaje duplicados.");
assert(lineages.every((lineage) => expectedLineages.has(lineage.id)), "Existe una carpeta de linaje no reconocida.");

for (const lineage of lineages) {
  const expectedDrops = expectedLineages.get(lineage.id) ?? [];
  assert(lineage.kind === "lineage-folder", `${lineage.id}: kind debe ser lineage-folder.`);
  assert(Boolean(lineage.name && lineage.basis && lineage.overview && lineage.chronologyNote), `${lineage.id}: faltan textos de procedencia.`);
  assert(lineage.ownerMemory === null || typeof lineage.ownerMemory === "string", `${lineage.id}: ownerMemory debe ser null o string.`);
  assert(Boolean(lineage.archiveQuestion?.prompt), `${lineage.id}: archiveQuestion necesita prompt.`);
  assert(lineage.archiveQuestion?.answer === null || typeof lineage.archiveQuestion?.answer === "string", `${lineage.id}: archiveQuestion.answer debe ser null o string.`);
  const lineageQuestionArtifact = artifacts.find((artifact) => artifact.id === lineage.archiveQuestion?.artifactId);
  assert(artifactIds.has(lineage.archiveQuestion?.artifactId), `${lineage.id}: archiveQuestion.artifactId no existe.`);
  assert(expectedDrops.includes(lineageQuestionArtifact?.projectId), `${lineage.id}: archiveQuestion debe enlazar un artefacto de la misma carpeta.`);
  assert(Array.isArray(lineage.drops), `${lineage.id}: drops debe ser un array.`);
  assert(JSON.stringify(lineage.drops.map((drop) => drop.projectId)) === JSON.stringify(expectedDrops), `${lineage.id}: orden o membresía de drops incorrecto.`);

  for (const [index, drop] of (lineage.drops ?? []).entries()) {
    lineageDropIds.push(drop.projectId);
    assert(drop.displayOrder === index + 1, `${lineage.id}: drops debe usar displayOrder consecutivo desde 1.`);
    assert(projectIds.has(drop.projectId), `${lineage.id}: projectId de drop desconocido.`);
    assert(Boolean(drop.label && drop.note), `${lineage.id}/${drop.projectId}: faltan label o note.`);
    assert(/^\d{4}-\d{2}-\d{2}$/.test(drop.traceStart) && /^\d{4}-\d{2}-\d{2}$/.test(drop.traceEnd), `${lineage.id}/${drop.projectId}: trazas no ISO.`);
    assert(drop.traceStart <= drop.traceEnd, `${lineage.id}/${drop.projectId}: traceEnd precede a traceStart.`);
  }

  const expectedEdition = expectedEditions.get(lineage.id);
  assert(lineage.edition?.id === expectedEdition?.id && lineage.edition?.label === expectedEdition?.label, `${lineage.id}: edición curatorial incorrecta.`);
  assert(lineage.edition?.kind === "curatorial-edition" && lineage.edition?.isSnapshot === false, `${lineage.id}: edition debe declararse curatorial y no snapshot.`);
  assert(!projectIds.has(lineage.edition?.id), `${lineage.id}: edition no puede convertirse en proyecto adicional.`);
  assert(Boolean(lineage.edition?.overview && lineage.edition?.selectionNote), `${lineage.id}: edition necesita texto curatorial sustentado.`);
  assert(Array.isArray(lineage.edition?.artifactIds) && lineage.edition.artifactIds.length === expectedEdition?.count, `${lineage.id}: edition debe contener ${expectedEdition?.count} artefactos.`);
  assert(duplicates(lineage.edition?.artifactIds ?? []).length === 0, `${lineage.id}: edition repite artefactos.`);
  const coveredDropIds = new Set();
  for (const artifactId of (lineage.edition?.artifactIds ?? [])) {
    const selectedArtifact = artifacts.find((artifact) => artifact.id === artifactId);
    assert(artifactIds.has(artifactId), `${lineage.id}: edition referencia el artefacto inexistente ${artifactId}.`);
    assert(expectedDrops.includes(selectedArtifact?.projectId), `${lineage.id}: edition incluye ${artifactId} fuera de su carpeta.`);
    if (selectedArtifact) coveredDropIds.add(selectedArtifact.projectId);
  }
  assert(expectedDrops.every((projectId) => coveredDropIds.has(projectId)), `${lineage.id}: edition debe cubrir todos sus snapshots.`);
  if (lineage.id === "bot-perdido") assert(lineage.edition?.artifactIds.includes("bot-perdido-empty-index"), "PERDIDO EDITION debe incluir el entrypoint vacío.");
}

assert(duplicates(lineageDropIds).length === 0, "Un snapshot aparece en más de una carpeta de linaje.");
assert(lineages.filter((lineage) => lineage.edition?.isSnapshot === false).length === 2, "Las dos carpetas deben tener una edición curatorial no-snapshot.");
const lineageMemberIds = new Set(lineageDropIds);
const interviewIdentityCount = projects.filter((project) => !lineageMemberIds.has(project.id)).length + lineages.length;
assert(interviewIdentityCount === 9, `El flujo final debe tener 9 identidades entrevistables; hay ${interviewIdentityCount}.`);

const worstFileProjects = projects.filter((project) => project.worstFile !== null);
assert(worstFileProjects.length === 1, `Debe existir exactamente un worstFile; hay ${worstFileProjects.length}.`);

for (const project of worstFileProjects) {
  const worstFile = project.worstFile;
  assert(project.id === "jollybot", "worstFile solo corresponde a JollyBot.");
  assert(Boolean(worstFile.source && worstFile.title && worstFile.verdict), `${project.id}: worstFile necesita source, title y verdict.`);
  assert(!Object.hasOwn(worstFile, "projectId"), `${project.id}: worstFile usa el projectId implícito de su colección.`);
  assert(Array.isArray(worstFile.artifactIds) && worstFile.artifactIds.length > 0, `${project.id}: worstFile necesita artifactIds.`);
  for (const artifactId of (worstFile.artifactIds ?? [])) {
    const linkedArtifact = artifacts.find((artifact) => artifact.id === artifactId);
    assert(artifactIds.has(artifactId), `${project.id}: worstFile referencia el artefacto inexistente ${artifactId}.`);
    assert(linkedArtifact?.projectId === project.id, `${project.id}: ${artifactId} no pertenece al mismo proyecto.`);
  }
}

assert(artifacts.length >= 30, `La selección necesita al menos 30 artefactos; hay ${artifacts.length}.`);
assert(duplicates(artifacts.map((artifact) => artifact.id)).length === 0, "Hay IDs de artefacto duplicados.");

for (const artifact of artifacts) {
  assert(projectIds.has(artifact.projectId), `${artifact.id}: projectId desconocido.`);
  assert(Boolean(artifact.title && artifact.source && artifact.code && artifact.caption), `${artifact.id}: faltan campos museográficos.`);
  assert(typeof artifact.favorite === "boolean", `${artifact.id}: favorite debe ser booleano.`);
  assert(typeof artifact.forgotten === "boolean", `${artifact.id}: forgotten debe ser booleano.`);
  assert(typeof artifact.permanent === "boolean", `${artifact.id}: permanent debe ser booleano.`);
  assert(typeof artifact.wtf === "boolean", `${artifact.id}: wtf debe ser booleano.`);
  assert(Array.isArray(artifact.awards), `${artifact.id}: awards debe ser un array.`);
  assert(Array.isArray(artifact.tags), `${artifact.id}: tags debe ser un array.`);
  assert(Array.isArray(artifact.redactions), `${artifact.id}: redactions debe ser un array.`);

  for (const [index, award] of (artifact.awards ?? []).entries()) {
    assert(Boolean(award?.title && award?.citation), `${artifact.id}: awards[${index}] necesita title y citation.`);
    assert(artifact.wtf, `${artifact.id}: un trofeo del Hall of Shame debe pertenecer también a WTF.`);
  }
}

const permanentCount = artifacts.filter((artifact) => artifact.permanent).length;
assert(permanentCount >= 5 && permanentCount <= 12, `Permanent Collection debe tener 5–12 piezas; hay ${permanentCount}.`);

const wtfCount = artifacts.filter((artifact) => artifact.wtf).length;
const awardCount = artifacts.reduce((total, artifact) => total + artifact.awards.length, 0);
assert(wtfCount >= 10, `WHAT THE FUCK WAS I THINKING? necesita al menos 10 piezas; hay ${wtfCount}.`);
assert(awardCount >= 8 && awardCount <= 12, `HALL OF SHAME debe tener 8–12 trofeos; hay ${awardCount}.`);

for (const entry of timelineEntries) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(entry.date), `${entry.id}: fecha no ISO.`);
  assert(entry.projectId === null || projectIds.has(entry.projectId), `${entry.id}: projectId desconocido.`);
  assert(Boolean(entry.kind && entry.title && entry.evidence), `${entry.id}: faltan campos de evidencia.`);
}

const indexHtml = await readFile(join(projectRoot, "index.html"), "utf8");
const exactSignature = "WEBSITE BY FORMEN, BOTS BY FORMEN 2021";
assert(indexHtml.includes(exactSignature), "Falta la firma final exacta en index.html.");

async function collectPublicFiles(directory) {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === "dist") continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await collectPublicFiles(path));
    else if ([".css", ".html", ".js"].includes(extname(entry.name))) output.push(path);
  }
  return output;
}

const publicFiles = [
  join(projectRoot, "index.html"),
  ...await collectPublicFiles(join(projectRoot, "css")),
  ...await collectPublicFiles(join(projectRoot, "js"))
];

const forbiddenPatterns = [
  ["Discord snowflake sin redactar", /\b\d{16,20}\b/g],
  ["token Discord literal", /\b(?:mfa\.[\w-]{20,}|[\w-]{23,28}\.[\w-]{6}\.[\w-]{20,})\b/g],
  ["Discord webhook", /https?:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\//gi],
  ["credencial en query", /(?:access_key|api[_-]?key|token|secret)=[A-Za-z0-9._~-]{8,}/gi],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g],
  ["clave privada", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ["email", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi]
];

for (const file of new Set(publicFiles)) {
  const text = await readFile(file, "utf8");
  const relative = file.slice(projectRoot.length + 1);
  for (const [label, pattern] of forbiddenPatterns) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) errors.push(`${relative}: ${label}.`);
  }
}

if (errors.length) {
  console.error("VALIDATION FAILED");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`VALIDATION OK / ${projects.length} COLLECTIONS / ${lineages.length} LINEAGES / ${artifacts.length} ARTIFACTS / ${wtfCount} WTF / ${awardCount} AWARDS / ${timelineEntries.length} TIMELINE ENTRIES`);
}
