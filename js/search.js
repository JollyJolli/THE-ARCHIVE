import {
  artifactHref,
  asArray,
  commandShape,
  normalizeText,
  projectHref,
  routeSegment,
  searchableText,
  textFrom,
  unique,
} from "./utils.js";

function lineageHref(lineageOrId) {
  const id = typeof lineageOrId === "object" ? lineageOrId?.id : lineageOrId;
  return `#/folder/${routeSegment(id)}`;
}

function projectLookup(projects) {
  return new Map(asArray(projects).map((project) => [String(project.id), project]));
}

function record({ type, id, title, eyebrow, description, href, projectId = "", fields = [] }) {
  return {
    type,
    id: String(id),
    title: String(title || "Untitled record"),
    eyebrow: String(eyebrow || type),
    description: String(description || ""),
    href,
    projectId: String(projectId || ""),
    titleIndex: normalizeText(title),
    haystack: searchableText(title, eyebrow, description, fields),
  };
}

export function createSearchIndex(projects, artifacts, lineages = []) {
  const safeProjects = asArray(projects);
  const safeArtifacts = asArray(artifacts);
  const safeLineages = asArray(lineages);
  const projectsById = projectLookup(safeProjects);
  const records = [];

  for (const lineage of safeLineages) {
    records.push(record({
      type: "folder",
      id: lineage.id,
      title: lineage.name || lineage.id,
      eyebrow: `Lineage folder · ${asArray(lineage.drops).length} preserved drops`,
      description: lineage.overview || lineage.basis || "",
      href: lineageHref(lineage),
      fields: [lineage.basis, lineage.chronologyNote, lineage.ownerMemory, lineage.archiveQuestion, lineage.drops, lineage.edition],
    }));

    if (lineage.edition) {
      records.push(record({
        type: "edition",
        id: lineage.edition.id,
        title: lineage.edition.label || lineage.edition.id,
        eyebrow: `${lineage.name || lineage.id} · Curatorial cut`,
        description: lineage.edition.overview || lineage.edition.selectionNote || "",
        href: lineageHref(lineage),
        fields: [lineage.edition.selectionNote, lineage.edition.artifactIds],
      }));
    }
  }

  for (const project of safeProjects) {
    const projectName = project.name || project.id;
    records.push(record({
      type: "collection",
      id: project.id,
      title: projectName,
      eyebrow: project.collection || "Collection",
      description: project.summary || project.traceDetail || "",
      href: projectHref(project),
      projectId: project.id,
      fields: [
        project.trace,
        project.runtime,
        project.entryPoints,
        project.fileTree,
        project.architecture,
        project.epitaph,
        project.hazard,
        project.topBugs,
        project.firstLine,
        project.ownerMemory,
        project.archiveQuestion,
        project.worstFile,
        project.systems,
        project.commands,
        project.cautions,
      ],
    }));

    asArray(project.commands).forEach((rawCommand, index) => {
      const command = commandShape(rawCommand, index);
      records.push(record({
        type: "command",
        id: `${project.id}:command:${index}`,
        title: command.name,
        eyebrow: `${projectName} · Command`,
        description: [command.aliases.length ? `Aliases: ${command.aliases.join(", ")}` : "", command.note]
          .filter(Boolean)
          .join(" — "),
        href: projectHref(project),
        projectId: project.id,
        fields: [command.aliases, command.source, command.category, command.note],
      }));
    });

    asArray(project.systems).forEach((system, index) => {
      const systemText = textFrom(system);
      records.push(record({
        type: "system",
        id: `${project.id}:system:${index}`,
        title: systemText || `System ${index + 1}`,
        eyebrow: `${projectName} · System`,
        description: project.summary || "",
        href: projectHref(project),
        projectId: project.id,
        fields: [system],
      }));
    });
  }

  for (const artifact of safeArtifacts) {
    const project = projectsById.get(String(artifact.projectId));
    const projectName = project?.name || artifact.projectId || "Unknown collection";
    records.push(record({
      type: "artifact",
      id: artifact.id,
      title: artifact.title || artifact.source || artifact.id,
      eyebrow: `${projectName} · ${artifact.category || "Artifact"}`,
      description: artifact.caption || artifact.context || "",
      href: artifactHref(artifact),
      projectId: artifact.projectId,
      fields: [
        artifact.source,
        artifact.trace,
        artifact.code,
        artifact.context,
        artifact.tags,
        artifact.redactions,
      ],
    }));
  }

  return records;
}

function scoreRecord(item, terms, normalizedQuery) {
  if (!terms.every((term) => item.haystack.includes(term))) return 0;

  let score = 10;
  if (item.titleIndex === normalizedQuery) score += 100;
  else if (item.titleIndex.startsWith(normalizedQuery)) score += 60;
  else if (item.titleIndex.includes(normalizedQuery)) score += 35;

  for (const term of terms) {
    if (item.titleIndex === term) score += 24;
    else if (item.titleIndex.startsWith(term)) score += 14;
    else if (item.titleIndex.includes(term)) score += 8;
  }

  if (item.type === "artifact") score += 3;
  if (item.type === "collection") score += 2;
  return score;
}

export function searchRecords(index, query, { limit = 80 } = {}) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];
  const terms = unique(normalizedQuery.split(" ").filter(Boolean));

  return asArray(index)
    .map((item) => ({ item, score: scoreRecord(item, terms, normalizedQuery) }))
    .filter((match) => match.score > 0)
    .sort((left, right) => right.score - left.score || left.item.title.localeCompare(right.item.title))
    .slice(0, limit)
    .map(({ item, score }) => ({ ...item, score }));
}

export function groupSearchResults(results) {
  const order = ["folder", "collection", "edition", "artifact", "command", "system"];
  const labels = {
    folder: "Lineage folders",
    collection: "Collections",
    edition: "Curatorial editions",
    artifact: "Artifacts",
    command: "Commands",
    system: "Systems",
  };

  return order
    .map((type) => ({
      type,
      label: labels[type],
      items: asArray(results).filter((result) => result.type === type),
    }))
    .filter((group) => group.items.length);
}
