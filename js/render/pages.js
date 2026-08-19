import { groupSearchResults, searchRecords } from "../search.js";
import {
  artifactHref,
  asArray,
  diversifyByProject,
  escapeAttribute,
  escapeHTML,
  findByLooseId,
  humanize,
  listShape,
  normalizeText,
  projectHref,
  searchableText,
  sortByExactDate,
  textFrom,
  unique,
} from "../utils.js";
import {
  architectureFlow,
  artifactGrid,
  awardPlaques,
  collectionDirectory,
  collectionIndex,
  commandIndex,
  curatorialEdition,
  emptyState,
  endFile,
  evidenceGrid,
  fileTree,
  firstLineExhibit,
  hazardStamp,
  lineageDropIndex,
  lineageFolderFacts,
  lineageMembership,
  museumSection,
  ownerMemory,
  plainList,
  projectEpitaph,
  relationList,
  searchResult,
  systemRows,
  tagList,
  timelineList,
  topBugList,
  worstFileExhibit,
} from "./components.js";

const SECTION_NOTES = Object.freeze({
  origin: "A reference point, not a claim of perfect beginnings.",
  permanent: "A cross-project edit of code, comments, interfaces, and evidence worth keeping close.",
  chronology: "Dates are preserved filesystem or repository traces. They are not automatically authorship dates, and identical bulk timestamps are treated with caution.",
  naming: "Affectionate labels for memorable names, typos, placeholders, and wonderfully specific file paths—never a scorecard.",
  evolution: "Technical relationships are stated only where copies, structures, dates, or preserved behavior support them.",
});

function contextMaps(context) {
  const projects = asArray(context.projects);
  const lineages = asArray(context.lineages);
  return {
    projects,
    lineages,
    artifacts: asArray(context.artifacts),
    timeline: sortByExactDate(context.timelineEntries),
    projectsById: context.projectsById || new Map(projects.map((project) => [String(project.id), project])),
    lineagesById: context.lineagesById || new Map(lineages.map((lineage) => [String(lineage.id), lineage])),
    lineageByProjectId: context.lineageByProjectId || new Map(),
  };
}

function archiveArtifactGrid(artifacts, projectsById, lineageByProjectId, options = {}) {
  return artifactGrid(artifacts, projectsById, { ...options, lineageByProjectId });
}

function artifactIndexText(artifact) {
  return searchableText(
    artifact.category,
    artifact.title,
    artifact.source,
    artifact.trace,
    artifact.code,
    artifact.caption,
    artifact.context,
    artifact.tags,
  );
}

function selectBySignals(artifacts, signals, limit = 8) {
  const normalizedSignals = asArray(signals).map(normalizeText).filter(Boolean);
  const matches = asArray(artifacts).filter((artifact) => {
    const index = artifactIndexText(artifact);
    return normalizedSignals.some((signal) => index.includes(signal));
  });
  return diversifyByProject(matches, limit);
}

function permanentSelection(artifacts) {
  const selected = diversifyByProject(asArray(artifacts).filter((artifact) => artifact.permanent === true), 10);
  const ids = new Set(selected.map((artifact) => artifact.id));
  const fallback = diversifyByProject(asArray(artifacts).filter((artifact) => !ids.has(artifact.id)), 10);
  for (const artifact of fallback) {
    if (selected.length >= 9) break;
    selected.push(artifact);
  }
  return selected.slice(0, 10);
}

function findProject(projects, ...signals) {
  const normalizedSignals = signals.flat().map(normalizeText).filter(Boolean);
  return asArray(projects).find((project) => {
    const index = searchableText(project.id, project.name, project.collection);
    return normalizedSignals.some((signal) => index.includes(signal));
  }) || null;
}

function findArtifactForProject(artifacts, project, signals) {
  if (!project) return null;
  const candidates = asArray(artifacts).filter((artifact) => String(artifact.projectId) === String(project.id));
  const matches = selectBySignals(candidates, signals, candidates.length || 1);
  return matches[0] || candidates[0] || null;
}

function evidenceItem(project, artifact, evidence) {
  if (!project) return null;
  return {
    title: artifact?.title || project.name || project.id,
    href: artifact ? artifactHref(artifact) : projectHref(project),
    evidence,
  };
}

function buildEvolutionThreads(projects, artifacts) {
  const jolly = asArray(projects).find((project) => {
    const key = normalizeText(`${project.id} ${project.name}`);
    return (key.includes("jollybot") || key.includes("jolly bot")) && !key.includes("utilities");
  }) || findProject(projects, "jolly");
  const chizuru = findProject(projects, "chizuru");
  const nyox = findProject(projects, "nyox");
  const papi = findProject(projects, "papiedger", "papi edger");
  const mascotas = findProject(projects, "mascotas");
  const violet = findProject(projects, "violet");
  const bad = findProject(projects, "bad-bunny-oficial", "bad bunny oficial");
  const benito = findProject(projects, "benito-bot", "benito bot");
  const madrid = asArray(projects).find((project) => {
    const key = normalizeText(`${project.id} ${project.name}`);
    return key.includes("madrid") && key.includes("oficial");
  }) || findProject(projects, "madrid");
  const bbbv5 = findProject(projects, "bbb v5", "bbbv5");

  const threads = [
    {
      title: "A command becomes a module",
      note: "The preserved play/p behavior moves from Jolly’s copied command surface toward Chizuru’s explicit alias module.",
      items: [
        evidenceItem(jolly, findArtifactForProject(artifacts, jolly, ["play", "duplication", "command"]), "The Jolly snapshot preserves play and p as two complete copied command bodies."),
        evidenceItem(chizuru, findArtifactForProject(artifacts, chizuru, ["alias", "play", "module"]), "Chizuru preserves the alias behavior as its own module-level concern."),
      ].filter(Boolean),
    },
    {
      title: "Configuration moves outward; interactions move inward",
      note: "This is a structural thread across snapshots, not proof that every project directly descended from the previous one.",
      items: [
        evidenceItem(nyox, findArtifactForProject(artifacts, nyox, ["reaction", "help", "variables", "vars"]), "Nyox keeps variables and reaction-driven help close to the main implementation."),
        evidenceItem(papi, findArtifactForProject(artifacts, papi, ["require/vars", "vars.js", "escuchadas"]), "Papi separates reusable defaults into require/vars.js."),
        evidenceItem(mascotas, findArtifactForProject(artifacts, mascotas, ["loadcommands", "modal", "custom function", "nebere"]), "Mascotas preserves a loader, modal flow, and custom-function experiment."),
      ].filter(Boolean),
    },
    {
      title: "Violet and Papi: a shared code family",
      note: "Similar music commands and conventions support kinship. The museum deliberately avoids turning that evidence into a ‘bad to good’ ranking.",
      items: [
        evidenceItem(violet, findArtifactForProject(artifacts, violet, ["music", "play", "queue", "voice"]), "Violet preserves the earlier/shared music-command vocabulary."),
        evidenceItem(papi, findArtifactForProject(artifacts, papi, ["music", "play", "queue", "nueva musica"]), "Papi preserves closely related command shapes with separate variables and callbacks."),
      ].filter(Boolean),
    },
    {
      title: "Bad Bunny → Benito → Madrid: technical code fork",
      note: "Technical code fork, not identity or drop membership. Bad Bunny and Benito belong to the Bunny folder; Madrid belongs to Bot Perdido. These arrows state supported code derivation only.",
      items: [
        evidenceItem(bad, findArtifactForProject(artifacts, bad, ["120", "boletos", "handler", "git"]), "Bad Bunny supplies the Git-backed 2021 base and command organization."),
        evidenceItem(benito, findArtifactForProject(artifacts, benito, ["trivia", "lastfm", "bread", "120"]), "Benito shares 84 relative paths with Bad while adding LastFM, trivia, idle, and staff systems."),
        evidenceItem(madrid, findArtifactForProject(artifacts, madrid, ["buy-items", "minar", "fish", "120"]), "Madrid narrows the fork to economy while retaining copied handlers and stale server references."),
      ].filter(Boolean),
    },
    {
      title: "BBBv5: owner-confirmed Bunny drop",
      note: "OWNER-CONFIRMED DROP / FILE-LEVEL ANCESTRY UNCERTAIN. Its Bunny membership comes from the owner; no Git history or cross-project exact-copy evidence proves a direct file lineage.",
      items: [
        evidenceItem(bbbv5, findArtifactForProject(artifacts, bbbv5, ["empty index", "index.js", "package", "handler"]), "The command corpus survives, but index.js is empty and the package/lock Aoi versions disagree."),
      ].filter(Boolean),
    },
  ];

  return threads.filter((thread) => thread.items.length);
}

function pageHeader(kicker, title, copy, meta = "") {
  return `
    <header class="page-hero">
      <p class="hero-kicker">${escapeHTML(kicker)}</p>
      <h1 class="collection-hero">${escapeHTML(title)}</h1>
      ${copy ? `<p class="origin-copy">${escapeHTML(copy)}</p>` : ""}
      ${meta ? `<p class="hero-meta">${escapeHTML(meta)}</p>` : ""}
    </header>`;
}

export function renderOriginPage(context) {
  const { projects, artifacts, lineages, projectsById, lineageByProjectId } = contextMaps(context);
  const preview = permanentSelection(artifacts).slice(0, 4);
  const independentCount = projects.filter((project) => !lineageByProjectId.has(String(project.id))).length;
  return {
    title: "The Archive — Personal Software Museum",
    html: `
      <div class="page route-enter origin-page">
        <section class="hero" aria-labelledby="origin-title">
          <p class="hero-kicker">Personal software museum · code preservation project</p>
          <h1 class="hero-title" id="origin-title"><span class="hero-title-line">THE</span><span class="hero-title-line">ARCHIVE</span></h1>
          <div class="hero-meta"><span>${projects.length} preserved snapshots</span><span>${lineages.length} lineage folders + ${independentCount} independent identities</span><span>${artifacts.length} curated artifacts</span></div>
          <p class="origin-copy">Old bots, copied ideas, experiments, useful mistakes, and the exact traces that survived them. This museum keeps evidence separate from memory and uncertainty visible.</p>
          <div class="hero-actions">
            <a class="museum-control" href="#/museum">ENTER GENERAL MUSEUM</a>
            <a class="museum-control" href="#/collections">BROWSE COLLECTIONS</a>
          </div>
        </section>
        ${museumSection({
          number: 1,
          id: "origin-reference",
          title: "ORIGIN",
          note: SECTION_NOTES.origin,
          body: `<div class="origin-reference"><p>The archive begins with what the files can support: preserved source trees, manifests, database shapes, comments, error copy, and repository traces. It does not treat extraction dates as creation dates or fill gaps with a cleaner story.</p><a class="museum-control" href="#/timeline">READ THE TRACE TIMELINE</a></div>`,
        })}
        ${archiveArtifactGrid(preview, projectsById, lineageByProjectId, { className: "artifact-grid--preview" })}
        ${endFile()}
      </div>`,
  };
}

export function renderMuseumPage(context) {
  const { projects, lineages, artifacts, timeline, projectsById, lineageByProjectId } = contextMaps(context);
  const permanent = permanentSelection(artifacts);
  const notes = selectBySignals(artifacts, ["note", "comment", "comentario", "todo", "past"], 8);
  const names = selectBySignals(artifacts, ["naming", "name", "typo", "placeholder", "crime", "uwu", "handler", "fraise", "gananciaaaaa"], 8);
  const worked = selectBySignals(artifacts, ["worked", "actually", "functional", "author-bound", "weighted", "loader", "voice", "button"], 8);
  const errors = selectBySignals(artifacts, ["error", "bug", "syntax", "missing", "undefined", "unbalanced", "typo"], 8);
  const earliestProjectId = timeline.find((entry) => entry.projectId)?.projectId;
  const earliest = diversifyByProject([
    ...artifacts.filter((artifact) => String(artifact.projectId) === String(earliestProjectId)),
    ...selectBySignals(artifacts, ["earliest", "initial", "origin"], 8),
  ], 6);
  const learning = selectBySignals(artifacts, ["learning", "experiment", "callback", "awaited", "reaction", "slash", "modal", "database", "cooldown"], 10);
  const wtfArtifacts = diversifyByProject(artifacts.filter((artifact) => artifact.wtf === true), artifacts.length);
  const forgotten = diversifyByProject(artifacts.filter((artifact) => artifact.forgotten === true), 10);
  const favorites = diversifyByProject(artifacts.filter((artifact) => artifact.favorite === true), 10);
  const selectedIds = new Set([...permanent, ...notes, ...names, ...worked, ...errors, ...learning].map((artifact) => artifact.id));
  const deepCuts = diversifyByProject(artifacts.filter((artifact) => !selectedIds.has(artifact.id)), 10);
  const originArtifacts = selectBySignals(artifacts, ["origin", "initial", "first", "readme", "package"], 4);
  const evolutionThreads = buildEvolutionThreads(projects, artifacts);
  const independentCount = projects.filter((project) => !lineageByProjectId.has(String(project.id))).length;
  const editionCount = lineages.filter((lineage) => lineage.edition?.isSnapshot === false).length;

  return {
    title: "General Museum — The Archive",
    html: `
      <div class="page route-enter museum-page">
        ${pageHeader("Full cross-project edit", "GENERAL MUSEUM", "A mixed exhibition across preserved snapshots, lineage folders, and independent identities—not a ranking or reconstructed memory.", `${projects.length} snapshots · ${lineages.length} folders · ${independentCount} independent · ${editionCount} curatorial editions`)}
        ${museumSection({ number: 1, id: "origin", title: "ORIGIN", note: SECTION_NOTES.origin, body: archiveArtifactGrid(originArtifacts, projectsById, lineageByProjectId, { emptyMessage: "The dataset has no artifact explicitly marked as an origin reference." }) })}
        ${museumSection({ number: "01A", id: "the-first-line", className: "museum-section--first-line", title: "THE FIRST LINE", note: "The opening line visible in each preserved snapshot or entry point. This is file evidence, not a claim about the first line ever written.", body: firstLineExhibit(projects) })}
        ${museumSection({ number: 2, id: "permanent-collection", title: "PERMANENT COLLECTION", note: SECTION_NOTES.permanent, body: archiveArtifactGrid(permanent, projectsById, lineageByProjectId, { className: "artifact-grid--permanent" }) })}
        ${museumSection({ number: 3, id: "notes-from-the-past", title: "NOTES FROM THE PAST", note: "Comments and text that show the maker speaking to a future self, a user, or the runtime.", body: archiveArtifactGrid(notes, projectsById, lineageByProjectId) })}
        ${museumSection({ number: 4, id: "naming-crimes", title: "NAMING CRIMES", note: SECTION_NOTES.naming, body: archiveArtifactGrid(names, projectsById, lineageByProjectId) })}
        ${museumSection({ number: 5, id: "it-actually-worked", title: "IT ACTUALLY WORKED", note: "Small systems whose surviving implementation has a coherent input, state change, and output—even when the surrounding snapshot is incomplete.", body: archiveArtifactGrid(worked, projectsById, lineageByProjectId) })}
        ${museumSection({ number: 6, id: "error-messages", title: "ERROR MESSAGES", note: "Runtime copy, syntax failures, and implementation defects are displayed as evidence, not punchlines.", body: archiveArtifactGrid(errors, projectsById, lineageByProjectId) })}
        ${museumSection({ number: "06A", id: "what-the-fuck", className: "museum-section--wtf", title: "WHAT THE FUCK WAS I THINKING?", note: "Inexplicable decisions, cursed variables, impossible branches, and code that deserves one affectionate question. Only explicitly curated WTF artifacts enter this room.", body: archiveArtifactGrid(wtfArtifacts, projectsById, lineageByProjectId, { className: "artifact-grid--wtf", emptyMessage: "Nothing is marked as a WTF artifact. The museum will not manufacture a bad decision for the joke." }) })}
        ${museumSection({ number: "06B", id: "hall-of-shame", className: "museum-section--hall", title: "HALL OF SHAME", note: "A trophy room for superlatives the code earned honestly: best comment, worst line, boldest typo, and other lovingly documented achievements.", body: awardPlaques(artifacts, projectsById) })}
        ${museumSection({ number: "06C", id: "worst-file", className: "museum-section--worst-file", title: "WORST FILE IN THE ARCHIVE", note: "A file-level distinction supported by curated evidence. It identifies one preserved file; it does not rank JollyBot—or any other collection—as the worst project.", body: worstFileExhibit(projects, artifacts) })}
        ${museumSection({ number: 7, id: "earliest-found", title: "EARLIEST FOUND", note: SECTION_NOTES.chronology, body: archiveArtifactGrid(earliest, projectsById, lineageByProjectId) })}
        ${museumSection({ number: 8, id: "evolution", title: "EVOLUTION", note: `${SECTION_NOTES.evolution} ${SECTION_NOTES.chronology}`, body: evidenceGrid(evolutionThreads) })}
        ${museumSection({ number: 9, id: "what-i-was-learning", title: "WHAT I WAS LEARNING", note: "Loaders, variables, queues, persistence, permissions, interactions, and the habit of turning repeated code into systems.", body: archiveArtifactGrid(learning, projectsById, lineageByProjectId) })}
        ${museumSection({ number: 10, id: "forgotten", title: "I FORGOT THIS EXISTED", note: "This shelf is populated only by an explicit forgotten flag in the curated record.", body: forgotten.length ? archiveArtifactGrid(forgotten, projectsById, lineageByProjectId) : emptyState("No claims made", "Nothing is marked as forgotten. The museum will not infer memory from an old timestamp.") })}
        ${museumSection({ number: 11, id: "owners-picks", title: "OWNER’S PICKS", note: "Only explicit favorite flags appear here.", body: favorites.length ? archiveArtifactGrid(favorites, projectsById, lineageByProjectId) : emptyState("No owner’s picks yet", "No artifact is marked as a favorite in the curated record.") })}
        ${museumSection({ number: 12, id: "systems", title: "SYSTEMS", note: "Systems are indexed across 12 preserved snapshots; lineage folders and curatorial editions are identities and edits, not extra bots.", body: systemRows(projects) })}
        ${museumSection({ number: 13, id: "collections", title: "COLLECTIONS", note: `${lineages.length} lineage folders and ${independentCount} independent identities preserve all ${projects.length} snapshot routes.`, body: collectionDirectory(projects, lineages, projectsById, lineageByProjectId, { headingLevel: 3 }) })}
        ${museumSection({ number: 14, id: "global-timeline", title: "GLOBAL TIMELINE", note: SECTION_NOTES.chronology, body: timelineList(timeline, projectsById) })}
        ${museumSection({ number: 15, id: "deep-cuts", title: "DEEP CUTS", note: "Artifacts outside the main edit, kept discoverable rather than forced into a narrative.", body: archiveArtifactGrid(deepCuts, projectsById, lineageByProjectId) })}
        ${endFile()}
      </div>`,
  };
}

export function renderCollectionsPage(context) {
  const { projects, lineages, projectsById, lineageByProjectId } = contextMaps(context);
  const independentCount = projects.filter((project) => !lineageByProjectId.has(String(project.id))).length;
  const editionCount = lineages.filter((lineage) => lineage.edition?.isSnapshot === false).length;
  return {
    title: "Collections — The Archive",
    html: `
      <div class="page route-enter collections-page">
        ${pageHeader("Identity and snapshot index", "COLLECTIONS", "Lineage folders group related identities without collapsing their recovered snapshots. Independent collections remain standalone.", `${lineages.length} folders · ${editionCount} curatorial editions · ${independentCount} independent · ${projects.length} snapshot routes`)}
        ${collectionDirectory(projects, lineages, projectsById, lineageByProjectId)}
        ${endFile()}
      </div>`,
  };
}

export function renderFolderPage(folderId, context) {
  const { lineages, artifacts, projectsById, lineagesById, lineageByProjectId } = contextMaps(context);
  const lineage = lineagesById.get(String(folderId)) || findByLooseId(lineages, folderId);
  if (!lineage) return renderNotFoundPage(`Lineage folder “${folderId}” was not found.`);

  const drops = asArray(lineage.drops);
  const memoryExhibit = ownerMemory(lineage, { showOpenQuestion: true });
  const edition = lineage.edition;

  return {
    title: `${lineage.name || lineage.id} — Lineage Folder — The Archive`,
    html: `
      <div class="page route-enter lineage-folder-page">
        ${pageHeader("Lineage folder", lineage.name || lineage.id, lineage.overview || "Owner-confirmed identity folder with separately preserved snapshots.", `${drops.length} preserved drops · ${edition ? "1 curatorial edition" : "no curatorial edition"} · 0 added snapshots`)}
        <aside class="lineage-definition"><strong>DROP, DEFINED</strong><p>DROP means a recovered snapshot or catalog item here, not a claimed release sequence. Catalog position is not chronology.</p></aside>
        ${museumSection({ number: 1, id: "folder-identity", title: "FOLDER IDENTITY", note: "Identity membership and technical ancestry are separate claims; each is stated at its supported confidence.", body: `<div class="lineage-folder-identity">${lineageFolderFacts(lineage)}<p>${escapeHTML(lineage.overview || "")}</p></div>` })}
        ${museumSection({ number: 2, id: "preserved-drops", title: "PRESERVED DROPS", note: lineage.chronologyNote || "Trace windows are shown independently and do not establish a release sequence.", body: lineageDropIndex(lineage, projectsById) })}
        ${memoryExhibit ? museumSection({ number: "02B", id: "owner-memory", className: "museum-section--memory", title: "OWNER MEMORY", note: "The primary interview belongs to this shared identity folder and remains distinct from file evidence.", body: memoryExhibit }) : ""}
        ${edition ? museumSection({ number: 3, id: edition.id, className: "museum-section--edition", title: edition.label || "CURATORIAL EDITION", note: "A best-of selection made from existing artifacts. It is not a project, bot, release, drop, or additional snapshot.", body: curatorialEdition(lineage, artifacts, projectsById, lineageByProjectId) }) : ""}
        ${endFile()}
      </div>`,
  };
}

function collectionMeta(project) {
  const entryPoints = listShape(project.entryPoints);
  return `
    <dl class="collection-facts">
      <div><dt>Collection</dt><dd>${escapeHTML(project.collection || project.id)}</dd></div>
      <div><dt>Runtime</dt><dd>${escapeHTML(textFrom(project.runtime) || "Not established")}</dd></div>
      <div><dt>Entrypoint</dt><dd>${escapeHTML(entryPoints.join(" · ") || "Not preserved")}</dd></div>
      <div><dt>Source count</dt><dd>${escapeHTML(project.sourceCount ?? "Not recorded")}</dd></div>
    </dl>`;
}

function sourceIndex(projectArtifacts) {
  const sources = unique(asArray(projectArtifacts).map((artifact) => artifact.source).filter(Boolean));
  return sources.length
    ? `<ul class="source-index">${sources.map((source) => `<li><code>${escapeHTML(source)}</code></li>`).join("")}</ul>`
    : emptyState("No public source paths", "This collection has no artifact source paths in the curated dataset.");
}

export function renderCollectionPage(projectId, context) {
  const { projects, artifacts, timeline, projectsById, lineageByProjectId } = contextMaps(context);
  const project = findByLooseId(projects, projectId);
  if (!project) return renderNotFoundPage(`Collection “${projectId}” was not found.`);

  const projectArtifacts = artifacts.filter((artifact) => String(artifact.projectId) === String(project.id));
  const projectTimeline = timeline.filter((entry) => String(entry.projectId) === String(project.id));
  const deepCuts = projectArtifacts.filter((artifact) => !artifact.permanent && !artifact.favorite).slice(0, 8);
  const traceDetail = project.traceDetail || "The archive records this as a preserved filesystem trace; extraction dates and bulk-copy timestamps are not treated as authorship dates.";
  const memoryExhibit = ownerMemory(project);
  const lineage = lineageByProjectId.get(String(project.id));

  return {
    title: `${project.name || project.id} — The Archive`,
    html: `
      <div class="page route-enter collection-page">
        <header class="collection-page__hero">
          <p class="hero-kicker">${escapeHTML(project.collection || "Individual collection")}</p>
          <h1 class="collection-hero">${escapeHTML(project.name || project.id)}</h1>
          <p class="origin-copy">${escapeHTML(project.summary || "No summary is recorded for this snapshot.")}</p>
          <p class="hero-meta">${escapeHTML(project.trace || "Preserved trace")}</p>
        </header>
        ${lineageMembership(project, lineage)}
        ${hazardStamp(project)}
        <aside class="trace-caveat" aria-label="Trace caveat"><strong>TRACE CAVEAT</strong><p>${escapeHTML(traceDetail)}</p></aside>
        ${museumSection({ number: 1, id: "identity", title: "IDENTITY", note: "What this snapshot can safely claim about itself, followed by its curated final word.", body: `<div class="identity-exhibit">${collectionMeta(project)}${projectEpitaph(project)}</div>` })}
        ${museumSection({ number: "01B", id: "top-bugs", className: "museum-section--bugs", title: "TOP BUGS", note: "The most memorable implementation failures supported by the audit. Empty podiums stay empty.", body: topBugList(project.topBugs) })}
        ${memoryExhibit ? museumSection({ number: "01C", id: "owner-memory", className: "museum-section--memory", title: "OWNER MEMORY", note: "Oral history supplied by the maker after the source audit; kept distinct from filesystem evidence.", body: memoryExhibit }) : ""}
        ${museumSection({ number: 2, id: "file-tree", title: "REAL FILE TREE", note: "The tree records author-relevant material preserved in the source.", body: fileTree(project.fileTree) })}
        ${museumSection({ number: 3, id: "architecture", title: "ARCHITECTURE", note: "A map of the surviving execution and data flow—not a reconstructed implementation.", body: architectureFlow(project.architecture) })}
        ${museumSection({ number: 4, id: "systems", title: "SYSTEMS + FILES", note: "Implemented systems paired with the public source paths selected as evidence.", body: `<div class="split-layout"><div>${plainList(project.systems, "system-list")}</div><div>${sourceIndex(projectArtifacts)}</div></div>` })}
        ${museumSection({ number: 5, id: "commands", title: "COMPLETE COMMAND INDEX", note: "Names and aliases are shown as preserved in the curated audit.", body: commandIndex(project.commands) })}
        ${museumSection({ number: 6, id: "timestamps", title: "TIMESTAMPS", note: SECTION_NOTES.chronology, body: project.timestamps?.length ? plainList(project.timestamps, "timestamp-list") : timelineList(projectTimeline, projectsById) })}
        ${museumSection({ number: 7, id: "relations", title: "RELATED COLLECTIONS", note: SECTION_NOTES.evolution, body: relationList(project.relations, projectsById) })}
        ${museumSection({ number: 8, id: "cautions", title: "CAUTIONS", note: "Security, privacy, incompleteness, and interpretation boundaries travel with the artifact.", body: plainList(project.cautions, "caution-list") })}
        ${museumSection({ number: 9, id: "contact-sheet", title: "ARTIFACT CONTACT SHEET", note: `${projectArtifacts.length} curated artifact${projectArtifacts.length === 1 ? "" : "s"} in this snapshot.`, body: archiveArtifactGrid(projectArtifacts, projectsById, lineageByProjectId) })}
        ${museumSection({ number: 10, id: "deep-cuts", title: "DEEP CUTS", note: "Non-permanent, non-favorite fragments that still carry useful evidence.", body: archiveArtifactGrid(deepCuts, projectsById, lineageByProjectId) })}
        ${endFile()}
      </div>`,
  };
}

export function renderTimelinePage(context) {
  const { timeline, projectsById } = contextMaps(context);
  return {
    title: "Timeline — The Archive",
    html: `
      <div class="page route-enter timeline-page">
        ${pageHeader("Preserved dates", "GLOBAL TIMELINE", "Sorted by exact machine-readable date, with uncertainty kept beside the evidence.", `${timeline.length} dated traces`)}
        <aside class="trace-caveat"><strong>CHRONOLOGY CAVEAT</strong><p>${escapeHTML(SECTION_NOTES.chronology)}</p></aside>
        ${timelineList(timeline, projectsById, { headingLevel: 2 })}
        ${endFile()}
      </div>`,
  };
}

export function renderSearchResults(results, query) {
  if (!String(query || "").trim()) {
    return emptyState("Start anywhere", "Search project names, commands, systems, artifact tags, captions, source paths, and preserved code excerpts.");
  }
  if (!results.length) {
    return emptyState("Nothing matched", `No public museum record matched “${query}”. Try a command, project, filename, or system.`);
  }

  const groups = groupSearchResults(results);
  return `<p class="search-summary" role="status">${results.length} result${results.length === 1 ? "" : "s"} for “${escapeHTML(query)}”</p>${groups.map((group) => `
    <section class="search-group" aria-labelledby="search-group-${escapeAttribute(group.type)}">
      <h2 id="search-group-${escapeAttribute(group.type)}">${escapeHTML(group.label)} <span>${group.items.length}</span></h2>
      <div class="search-results">${group.items.map(searchResult).join("")}</div>
    </section>`).join("")}`;
}

export function renderSearchPage(context, query = "") {
  const results = searchRecords(context.searchIndex, query);
  return {
    title: "Search — The Archive",
    html: `
      <div class="page route-enter search-page">
        ${pageHeader("Local index", "SEARCH", "Every result comes from the curated data modules. No network request, hidden source scan, or persistent query history.")}
        <form class="search-form" role="search" data-search-form>
          <label class="sr-only" for="museum-search">Search the archive</label>
          <input class="search-input" id="museum-search" name="q" type="search" value="${escapeAttribute(query)}" placeholder="COMMAND, PROJECT, FILE, SYSTEM…" autocomplete="off" spellcheck="false" data-search-input>
        </form>
        <div id="search-results" class="search-results-shell">${renderSearchResults(results, query)}</div>
        ${endFile()}
      </div>`,
  };
}

export function renderArtifactRoutePage(artifactId, context) {
  const { artifacts, projectsById } = contextMaps(context);
  const artifact = findByLooseId(artifacts, artifactId);
  if (!artifact) return renderNotFoundPage(`Artifact “${artifactId}” was not found.`);
  const project = projectsById.get(String(artifact.projectId));
  return {
    title: `${artifact.title || artifact.id} — The Archive`,
    html: `
      <div class="page artifact-route-page" aria-hidden="true">
        ${pageHeader("Artifact viewer", artifact.title || artifact.id, artifact.caption || artifact.context || "Curated source fragment.", project?.name || artifact.projectId || "Unassigned collection")}
      </div>`,
    artifact,
  };
}

export function renderNotFoundPage(message = "This archive route does not exist.") {
  return {
    title: "Not Found — The Archive",
    html: `
      <div class="page route-enter not-found-page">
        ${pageHeader("404", "TRACE NOT FOUND", message)}
        <p><a class="museum-control" href="#/museum">RETURN TO THE GENERAL MUSEUM</a></p>
      </div>`,
  };
}

export function renderPage(route, context, options = {}) {
  switch (route.name) {
    case "origin": return renderOriginPage(context);
    case "museum": return renderMuseumPage(context);
    case "collections": return renderCollectionsPage(context);
    case "folder": return renderFolderPage(route.params.id, context);
    case "collection": return renderCollectionPage(route.params.id, context);
    case "timeline": return renderTimelinePage(context);
    case "search": return renderSearchPage(context, options.searchQuery || "");
    case "artifact": return renderArtifactRoutePage(route.params.id, context);
    default: return renderNotFoundPage();
  }
}
