import {
  artifactHref,
  asArray,
  classNames,
  commandShape,
  escapeAttribute,
  escapeHTML,
  humanize,
  listShape,
  projectHref,
  relationShape,
  routeSegment,
  textFrom,
  truncate,
  unique,
} from "../utils.js";

export function lineageHref(lineageOrId) {
  const id = typeof lineageOrId === "object" ? lineageOrId?.id : lineageOrId;
  return `#/folder/${routeSegment(id)}`;
}

export function sectionHeading({ number, title, note = "", id = "" }) {
  const headingId = id || `section-${String(number).padStart(2, "0")}`;
  return `
    <header class="section-heading section-head">
      <p class="section-number">${escapeHTML(String(number).padStart(2, "0"))}</p>
      <h2 class="section-title" id="${escapeAttribute(headingId)}">${escapeHTML(title)}</h2>
      ${note ? `<p class="section-note">${escapeHTML(note)}</p>` : ""}
    </header>`;
}

export function museumSection({ number, title, note = "", id, className = "", body = "" }) {
  const sectionId = id || `section-${String(number).padStart(2, "0")}`;
  return `
    <section class="${classNames("museum-section", "section", className)}" id="${escapeAttribute(sectionId)}" aria-labelledby="${escapeAttribute(sectionId)}-title">
      ${sectionHeading({ number, title, note, id: `${sectionId}-title` })}
      <div class="section-body">${body}</div>
    </section>`;
}

export function emptyState(title, message, action = null) {
  return `
    <div class="empty-state" role="status">
      <p class="meta-line">${escapeHTML(title)}</p>
      <p>${escapeHTML(message)}</p>
      ${action ? `<a class="museum-control" href="${escapeAttribute(action.href)}">${escapeHTML(action.label)}</a>` : ""}
    </div>`;
}

export function tagList(tags) {
  const values = unique(tags);
  if (!values.length) return "";
  return `<ul class="tag-list" aria-label="Tags">${values.map((tag) => `<li class="tag">${escapeHTML(tag)}</li>`).join("")}</ul>`;
}

function artifactSize(artifact, index = 0) {
  const allowed = new Set(["small", "medium", "large", "wide", "tall", "quote", "compact"]);
  const declared = String(artifact?.size || "").toLocaleLowerCase();
  if (allowed.has(declared)) return declared;
  if (!artifact?.code && artifact?.caption) return "quote";
  return ["medium", "wide", "small", "tall"][index % 4];
}

export function artifactCard(artifact, projectsById, index = 0, lineageByProjectId = new Map()) {
  const project = projectsById.get(String(artifact.projectId));
  const lineage = lineageByProjectId.get(String(artifact.projectId));
  const projectName = project?.name || artifact.projectId || "Unassigned collection";
  const title = artifact.title || artifact.source || artifact.id || "Untitled artifact";
  const size = artifactSize(artifact, index);
  const code = artifact.code === null || artifact.code === undefined ? "" : String(artifact.code);
  const formenAnswered = [project?.archiveQuestion, lineage?.archiveQuestion].some((archiveQuestion) => Boolean(
    String(archiveQuestion?.answer || "").trim()
      && String(archiveQuestion?.artifactId || "") === String(artifact.id || ""),
  ));
  const cardClasses = classNames(
    "artifact-card",
    `artifact-card--${size}`,
    artifact.favorite && "artifact-card--favorite",
    artifact.permanent && "artifact-card--permanent",
  );

  return `
    <article class="${cardClasses}" data-project-id="${escapeAttribute(artifact.projectId || "")}">
      <div class="artifact-card__top">
        <span>${escapeHTML(artifact.category ? humanize(artifact.category) : "Archive fragment")}</span>
        <span>${escapeHTML(artifact.trace || project?.trace || "Preserved trace")}</span>
      </div>
      <h3 class="artifact-card__title">${escapeHTML(title)}</h3>
      ${code ? `<div class="artifact-card__code"><pre class="code-frame" tabindex="0" aria-label="Selectable code from ${escapeAttribute(title)}"><code>${escapeHTML(code)}</code></pre></div>` : ""}
      ${artifact.caption ? `<p class="artifact-card__caption">${escapeHTML(artifact.caption)}</p>` : ""}
      <div class="artifact-card__meta">
        <span>${escapeHTML(projectName)}</span>
        <span>${escapeHTML(artifact.source || "Source path not recorded")}</span>
      </div>
      ${tagList(artifact.tags)}
      ${formenAnswered ? `<p class="artifact-card__answered">FORMEN ANSWERED THIS</p>` : ""}
      <div class="artifact-card__actions">
        <a class="museum-control" href="${escapeAttribute(artifactHref(artifact))}" data-artifact-link="${escapeAttribute(artifact.id)}">VIEW ARTIFACT</a>
        ${project ? `<a class="museum-control" href="${escapeAttribute(projectHref(project))}">OPEN COLLECTION</a>` : ""}
      </div>
    </article>`;
}

export function artifactGrid(artifacts, projectsById, { className = "", emptyMessage = "No artifacts are assigned to this section.", lineageByProjectId = new Map() } = {}) {
  const values = asArray(artifacts);
  if (!values.length) return emptyState("No selected artifacts", emptyMessage);
  return `<div class="${classNames("artifact-grid", "contact-sheet", className)}">${values.map((artifact, index) => artifactCard(artifact, projectsById, index, lineageByProjectId)).join("")}</div>`;
}

function isZeroByteEvidence(firstLine) {
  const evidence = `${firstLine?.source || ""} ${firstLine?.note || ""}`;
  return /(?:^|\D)0[\s-]*bytes?\b|zero[\s-]*bytes?|\bempty\b/i.test(evidence);
}

export function firstLineExhibit(projects) {
  const values = asArray(projects);
  if (!values.length) return emptyState("No preserved openings", "No project records are available for this exhibition.");

  return `<div class="first-line-wall" role="list" aria-label="Preserved opening lines by collection">${values.map((project, index) => {
    const firstLine = project?.firstLine && typeof project.firstLine === "object" ? project.firstLine : {};
    const source = String(firstLine.source || "").trim();
    const code = typeof firstLine.code === "string" ? firstLine.code : null;
    const hasCode = Boolean(code?.length);
    const zeroBytes = !hasCode && isZeroByteEvidence(firstLine);
    const projectName = project?.name || project?.id || `Collection ${index + 1}`;
    return `
      <article class="first-line-entry${hasCode ? "" : " first-line-entry--absence"}" role="listitem">
        <header class="first-line-entry__header">
          <p>OPENING TRACE / ${String(index + 1).padStart(2, "0")}</p>
          <h3><a href="${escapeAttribute(projectHref(project))}">${escapeHTML(projectName)}</a></h3>
          <p>${escapeHTML(project.collection || project.id || "Collection not recorded")}</p>
        </header>
        <div class="first-line-entry__source"><span>SOURCE</span><code>${escapeHTML(source || "Source path not recorded")}</code></div>
        ${hasCode
          ? `<pre class="first-line-entry__code" tabindex="0" aria-label="Selectable preserved opening line from ${escapeAttribute(projectName)}"><code>${escapeHTML(code)}</code></pre>`
          : `<div class="first-line-entry__absence"><strong>${zeroBytes ? "0 BYTES / ABSENCE PRESERVED" : "NO OPENING LINE PRESERVED"}</strong>${firstLine.note ? `<p>${escapeHTML(firstLine.note)}</p>` : ""}</div>`}
        ${hasCode && firstLine.note ? `<p class="first-line-entry__note">${escapeHTML(firstLine.note)}</p>` : ""}
      </article>`;
  }).join("")}</div>`;
}

function hazardShape(project) {
  const rawLevel = Number(project?.hazard?.level);
  const level = Number.isInteger(rawLevel) && rawLevel >= 1 && rawLevel <= 5 ? rawLevel : null;
  return {
    level,
    label: String(project?.hazard?.label || (level ? `Level ${level}` : "Not rated")).trim(),
    rationale: String(project?.hazard?.rationale || "").trim(),
  };
}

export function hazardStamp(project) {
  const hazard = hazardShape(project);
  return `
    <aside class="hazard-stamp" data-hazard-level="${escapeAttribute(hazard.level || "unrated")}" aria-label="Museographic revival risk: ${escapeAttribute(hazard.label)}">
      <div class="hazard-stamp__scale">
        <p>MUSEOGRAPHIC REVIVAL RISK</p>
        <strong>${hazard.level ? `LEVEL ${hazard.level} / 5` : "LEVEL NOT RATED"}</strong>
      </div>
      <p class="hazard-stamp__label">${escapeHTML(hazard.label)}</p>
      ${hazard.rationale ? `<p class="hazard-stamp__rationale">${escapeHTML(hazard.rationale)}</p>` : ""}
      <p class="hazard-stamp__caveat">Measures the risk of reviving this preserved snapshot, not the quality of the project.</p>
    </aside>`;
}

export function worstFileExhibit(projects, artifacts) {
  const project = asArray(projects).find((candidate) => candidate?.worstFile && typeof candidate.worstFile === "object");
  if (!project) return emptyState("No worst file selected", "The archive has not assigned this file-level distinction.");

  const worstFile = project.worstFile;
  const artifactMap = new Map(asArray(artifacts).map((artifact) => [String(artifact.id), artifact]));
  const evidence = asArray(worstFile.artifactIds)
    .map((artifactId) => artifactMap.get(String(artifactId)))
    .filter(Boolean);
  const snippetArtifact = evidence.find((artifact) => typeof artifact.code === "string" && artifact.code.length);
  const categories = unique(evidence.map((artifact) => artifact.category ? humanize(artifact.category) : "").filter(Boolean));

  return `
    <article class="worst-file">
      <header class="worst-file__header">
        <p class="worst-file__label">FILE-LEVEL DISTINCTION / PRESERVED EVIDENCE</p>
        <h3>${escapeHTML(worstFile.title || worstFile.source || "Untitled file")}</h3>
        ${worstFile.verdict ? `<blockquote>${escapeHTML(worstFile.verdict)}</blockquote>` : ""}
      </header>
      <dl class="worst-file__facts">
        <div><dt>Collection</dt><dd><a href="${escapeAttribute(projectHref(project))}">${escapeHTML(project.name || project.id)}</a></dd></div>
        <div><dt>Source</dt><dd><code>${escapeHTML(worstFile.source || "Source path not recorded")}</code></dd></div>
        <div><dt>Linked evidence</dt><dd>${evidence.length} curated artifact${evidence.length === 1 ? "" : "s"}</dd></div>
        <div><dt>Evidence types</dt><dd>${escapeHTML(categories.join(" / ") || "Not classified")}</dd></div>
      </dl>
      ${snippetArtifact ? `<div class="worst-file__snippet">
        <p>ONE SELECTED EXCERPT / ${escapeHTML(snippetArtifact.source || worstFile.source || "SOURCE NOT RECORDED")}</p>
        <pre tabindex="0" aria-label="Selectable excerpt from ${escapeAttribute(worstFile.source || "the selected file")}"><code>${escapeHTML(snippetArtifact.code)}</code></pre>
      </div>` : ""}
      <div class="worst-file__artifacts">
        <p>EVIDENCE LINKS / OPEN IN ARTIFACT VIEWER</p>
        ${evidence.length ? `<ol>${evidence.map((artifact, index) => `
          <li>
            <a href="${escapeAttribute(artifactHref(artifact))}" data-artifact-link="${escapeAttribute(artifact.id)}">
              <span>${String(index + 1).padStart(2, "0")}</span>
              <strong>${escapeHTML(artifact.title || artifact.source || artifact.id)}</strong>
              <small>${escapeHTML(artifact.caption || artifact.context || artifact.source || "Curated file evidence")}</small>
            </a>
          </li>`).join("")}</ol>` : `<p>No linked public artifacts were resolved.</p>`}
      </div>
      <p class="worst-file__caveat">WORST FILE DOES NOT MEAN WORST PROJECT. This exhibit judges one preserved file, not the collection that contains it.</p>
    </article>`;
}

function interleavedAwardRecords(artifacts) {
  const buckets = new Map();

  for (const artifact of asArray(artifacts)) {
    for (const award of asArray(artifact?.awards)) {
      if (!award || typeof award !== "object" || !String(award.title || "").trim()) continue;
      const key = String(artifact.projectId || "unassigned");
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push({ artifact, award });
    }
  }

  const records = [];
  while (buckets.size) {
    for (const [key, bucket] of [...buckets.entries()]) {
      const record = bucket.shift();
      if (record) records.push(record);
      if (!bucket.length) buckets.delete(key);
    }
  }
  return records;
}

export function awardPlaques(artifacts, projectsById) {
  const records = interleavedAwardRecords(artifacts);
  if (!records.length) {
    return emptyState("No trophies awarded", "The Hall of Shame only accepts explicitly curated awards. None are recorded yet.");
  }

  return `<div class="award-wall" role="list" aria-label="Hall of Shame awards">${records.map(({ artifact, award }, index) => {
    const project = projectsById.get(String(artifact.projectId));
    const artifactTitle = artifact.title || artifact.source || artifact.id || "Untitled artifact";
    return `
      <article class="award-plaque" role="listitem">
        <p class="award-plaque__index">HALL OF SHAME / ${String(index + 1).padStart(2, "0")}</p>
        <h3><a href="${escapeAttribute(artifactHref(artifact))}" data-artifact-link="${escapeAttribute(artifact.id)}">${escapeHTML(award.title)}</a></h3>
        ${award.citation ? `<blockquote>${escapeHTML(award.citation)}</blockquote>` : ""}
        <footer class="award-plaque__source">
          <a href="${escapeAttribute(artifactHref(artifact))}" data-artifact-link="${escapeAttribute(artifact.id)}">${escapeHTML(artifactTitle)}</a>
          <span>${escapeHTML(project?.name || artifact.projectId || "Unassigned collection")}</span>
        </footer>
      </article>`;
  }).join("")}</div>`;
}

export function projectEpitaph(project) {
  const epitaph = String(project?.epitaph || "").trim();
  if (!epitaph) {
    return emptyState("No epitaph recorded", "This collection has no curated epitaph yet.");
  }
  return `
    <figure class="project-epitaph">
      <figcaption>EPITAPH / COLLECTION ${escapeHTML(project.collection || project.id || "UNKNOWN")}</figcaption>
      <blockquote>${escapeHTML(epitaph)}</blockquote>
    </figure>`;
}

export function topBugList(bugs) {
  const values = asArray(bugs).filter((bug) => bug && typeof bug === "object" && String(bug.title || "").trim());
  if (!values.length) {
    return emptyState("No top bugs selected", "The audit did not identify a defensible bug for this collection, so the museum leaves the podium empty.");
  }

  return `<ol class="top-bug-list">${values.map((bug, index) => `
    <li class="top-bug">
      <p class="top-bug__rank">BUG ${String(index + 1).padStart(2, "0")}</p>
      <div class="top-bug__body">
        <h3>${escapeHTML(bug.title)}</h3>
        ${bug.observation ? `<p>${escapeHTML(bug.observation)}</p>` : ""}
        ${bug.source ? `<code>${escapeHTML(bug.source)}</code>` : ""}
      </div>
    </li>`).join("")}</ol>`;
}

export function ownerMemory(project, { showOpenQuestion = false } = {}) {
  const value = String(project?.ownerMemory || "").trim();
  const question = String(project?.archiveQuestion?.prompt || "").trim();
  const answer = String(project?.archiveQuestion?.answer || "").trim();
  const showQuestion = Boolean(question && (answer || showOpenQuestion));
  if (!value && !answer && !showQuestion) return "";
  return `
    <figure class="owner-memory">
      <figcaption>OWNER MEMORY / ORAL HISTORY</figcaption>
      ${value ? `<blockquote class="owner-memory__note">${escapeHTML(value)}</blockquote>` : ""}
      ${showQuestion || answer ? `<div class="owner-memory__qa">
        ${showQuestion ? `<div><p class="owner-memory__label">ARCHIVE QUESTION</p><p class="owner-memory__question">${escapeHTML(question)}</p></div>` : ""}
        ${answer ? `<div><p class="owner-memory__label">FORMEN'S ANSWER / ORAL HISTORY</p><blockquote>${escapeHTML(answer)}</blockquote></div>` : ""}
      </div>` : ""}
    </figure>`;
}

function dropForProject(lineage, projectId) {
  return asArray(lineage?.drops).find((drop) => String(drop.projectId) === String(projectId)) || null;
}

export function lineageMembership(project, lineage) {
  const drop = dropForProject(lineage, project?.id);
  if (!lineage || !drop) {
    return `
      <aside class="lineage-membership lineage-membership--independent" aria-label="Independent collection membership">
        <strong>INDEPENDENT COLLECTION</strong>
        <span>NO LINEAGE FOLDER</span>
        <p>This preserved snapshot is cataloged as its own collection identity.</p>
      </aside>`;
  }
  const ownerConfirmed = String(project.id) === "bbb-v5"
    ? `<strong>OWNER-CONFIRMED DROP / FILE-LEVEL ANCESTRY UNCERTAIN</strong>`
    : "";
  return `
    <nav class="lineage-membership" aria-label="Collection lineage membership">
      <a href="${escapeAttribute(lineageHref(lineage))}">LINEAGE FOLDER / ${escapeHTML(lineage.name || lineage.id)}</a>
      <span>${escapeHTML(drop.label || "PRESERVED DROP")}</span>
      ${ownerConfirmed}
      <p>DROP means a recovered snapshot or catalog item here, not a claimed release sequence. Catalog position is not chronology.</p>
    </nav>`;
}

export function lineageFolderFacts(lineage) {
  const drops = asArray(lineage?.drops);
  return `
    <dl class="lineage-folder-facts">
      <div><dt>Identity type</dt><dd>Lineage folder</dd></div>
      <div><dt>Membership basis</dt><dd>${escapeHTML(lineage?.basis || "Not recorded")}</dd></div>
      <div><dt>Preserved drops</dt><dd>${drops.length} snapshot${drops.length === 1 ? "" : "s"}</dd></div>
      <div><dt>Curatorial edition</dt><dd>${lineage?.edition ? "One curatorial cut / not a snapshot" : "None / folder contains only preserved drops"}</dd></div>
    </dl>`;
}

export function lineageDropIndex(lineage, projectsById) {
  const drops = asArray(lineage?.drops);
  if (!drops.length) return emptyState("No preserved drops", "This folder has no linked snapshot records.");
  return `<div class="lineage-drop-index" role="list">${drops.map((drop) => {
    const project = projectsById.get(String(drop.projectId));
    const traceWindow = [drop.traceStart, drop.traceEnd].filter(Boolean).join(" — ") || "Trace window not recorded";
    const ownerConfirmed = String(drop.projectId) === "bbb-v5"
      ? `<p class="lineage-drop__basis">OWNER-CONFIRMED DROP / FILE-LEVEL ANCESTRY UNCERTAIN</p>`
      : "";
    return `
      <article class="lineage-drop" role="listitem">
        <p class="lineage-drop__label">${escapeHTML(drop.label || "PRESERVED DROP")}</p>
        <h3>${escapeHTML(project?.name || drop.projectId)}</h3>
        ${ownerConfirmed}
        <p class="lineage-drop__trace"><span>INDEPENDENT TRACE WINDOW</span> ${escapeHTML(traceWindow)}</p>
        ${drop.note ? `<p>${escapeHTML(drop.note)}</p>` : ""}
        <a class="lineage-drop__open" href="${escapeAttribute(projectHref(drop.projectId))}">OPEN PRESERVED SNAPSHOT</a>
      </article>`;
  }).join("")}</div>`;
}

export function curatorialEdition(lineage, artifacts, projectsById, lineageByProjectId) {
  const edition = lineage?.edition;
  if (!edition) return "";
  const artifactMap = new Map(asArray(artifacts).map((artifact) => [String(artifact.id), artifact]));
  const selection = asArray(edition.artifactIds).map((id) => artifactMap.get(String(id))).filter(Boolean);
  return `
    <div class="curatorial-edition">
      <header class="curatorial-edition__header">
        <p>CURATORIAL CUT / NOT AN ADDITIONAL SNAPSHOT</p>
        <h3>${escapeHTML(edition.label || edition.id)}</h3>
        ${edition.overview ? `<p>${escapeHTML(edition.overview)}</p>` : ""}
        ${edition.selectionNote ? `<aside>${escapeHTML(edition.selectionNote)}</aside>` : ""}
      </header>
      ${artifactGrid(selection, projectsById, {
        className: "artifact-grid--edition",
        emptyMessage: "The curatorial selection contains no resolved public artifacts.",
        lineageByProjectId,
      })}
    </div>`;
}

function lineageFolderRow(lineage, projectsById) {
  const drops = asArray(lineage?.drops);
  return `
    <a class="lineage-folder-row" href="${escapeAttribute(lineageHref(lineage))}">
      <span class="lineage-folder-row__type">LINEAGE FOLDER</span>
      <strong>${escapeHTML(lineage.name || lineage.id)}</strong>
      <span class="lineage-folder-row__count">${drops.length} PRESERVED DROP${drops.length === 1 ? "" : "S"}${lineage.edition ? " / 1 CURATORIAL CUT" : ""}</span>
      <span class="lineage-folder-row__drops">${drops.map((drop) => {
        const project = projectsById.get(String(drop.projectId));
        return `<span>${escapeHTML(drop.label || "PRESERVED DROP")} · ${escapeHTML(project?.name || drop.projectId)}</span>`;
      }).join("")}</span>
      <span class="lineage-folder-row__open">OPEN FOLDER</span>
    </a>`;
}

export function collectionDirectory(projects, lineages, projectsById, lineageByProjectId, { headingLevel = 2 } = {}) {
  const safeProjects = asArray(projects);
  const safeLineages = asArray(lineages);
  const independent = safeProjects.filter((project) => !lineageByProjectId.has(String(project.id)));
  const headingTag = Number(headingLevel) === 3 ? "h3" : "h2";
  return `
    <div class="collection-directory">
      <section class="collection-directory__group" aria-labelledby="folder-directory-title">
        <header><p>${String(safeLineages.length).padStart(2, "0")} IDENTITY CONTAINERS</p><${headingTag} id="folder-directory-title">LINEAGE FOLDERS</${headingTag}><p>Folders group owner-confirmed identities while every recovered snapshot keeps its own collection route. DROP means a recovered snapshot or catalog item, not a claimed release sequence.</p></header>
        <div class="lineage-folder-index">${safeLineages.map((lineage) => lineageFolderRow(lineage, projectsById)).join("")}</div>
      </section>
      <section class="collection-directory__group" aria-labelledby="independent-directory-title">
        <header><p>${String(independent.length).padStart(2, "0")} STANDALONE IDENTITIES</p><${headingTag} id="independent-directory-title">INDEPENDENT COLLECTIONS</${headingTag}><p>Snapshots without a lineage folder remain first-class collection identities.</p></header>
        ${collectionIndex(independent)}
      </section>
    </div>`;
}

export function collectionRow(project, index = 0) {
  const sourceCount = project.sourceCount === null || project.sourceCount === undefined
    ? "SOURCE COUNT NOT RECORDED"
    : `${project.sourceCount} SOURCE FILE${Number(project.sourceCount) === 1 ? "" : "S"}`;
  const hazard = hazardShape(project);
  return `
      <a class="collection-row collection-row__link" href="${escapeAttribute(projectHref(project))}">
        <span class="collection-row__number">${escapeHTML(project.collection || String(index + 1).padStart(3, "0"))}</span>
        <span class="collection-row__name">${escapeHTML(project.name || project.id)}</span>
        <span class="collection-row__meta">${escapeHTML(project.collection || sourceCount)} · ${escapeHTML(project.trace || "PRESERVED TRACE")}</span>
        <span class="collection-row__hazard" data-hazard-level="${escapeAttribute(hazard.level || "unrated")}"><strong>${hazard.level ? `LEVEL ${hazard.level}` : "UNRATED"}</strong><span>${escapeHTML(hazard.label)}</span></span>
        <span class="collection-row__arrow" aria-hidden="true">↗</span>
      </a>`;
}

export function collectionIndex(projects) {
  const values = asArray(projects);
  if (!values.length) return emptyState("No collections", "The project index is empty.");
  return `<div class="collection-index">${values.map(collectionRow).join("")}</div>`;
}

export function evidenceBlock({ title, label = "Evidence thread", note = "", items = [] }) {
  const steps = asArray(items);
  return `
    <article class="evidence-block">
      <p class="meta-line">${escapeHTML(label)}</p>
      <h3>${escapeHTML(title)}</h3>
      ${note ? `<p>${escapeHTML(note)}</p>` : ""}
      <div class="evolution-thread">
        ${steps.map((item, index) => `${index ? `<span class="evolution-arrow" aria-hidden="true">→</span>` : ""}
          <div class="evolution-step">
            ${item.href ? `<a href="${escapeAttribute(item.href)}">${escapeHTML(item.title || item.label)}</a>` : `<strong>${escapeHTML(item.title || item.label)}</strong>`}
            ${item.evidence ? `<p>${escapeHTML(item.evidence)}</p>` : ""}
          </div>`).join("")}
      </div>
    </article>`;
}

export function evidenceGrid(threads) {
  const values = asArray(threads);
  if (!values.length) return emptyState("No asserted lineage", "The archive does not support a technical evolution claim here.");
  return `<div class="evidence-grid">${values.map(evidenceBlock).join("")}</div>`;
}

export function systemRows(projects) {
  const rows = asArray(projects).filter((project) => asArray(project.systems).length);
  if (!rows.length) return emptyState("No systems index", "No system descriptions were preserved in the public dataset.");
  return `<div class="system-list">${rows.map((project) => `
    <article class="system-row">
      <p class="meta-line"><a href="${escapeAttribute(projectHref(project))}">${escapeHTML(project.name || project.id)}</a></p>
      <ul>${asArray(project.systems).map((system) => `<li>${escapeHTML(textFrom(system))}</li>`).join("")}</ul>
    </article>`).join("")}</div>`;
}

export function timelineEntry(entry, projectsById, { headingLevel = 3 } = {}) {
  const project = projectsById.get(String(entry.projectId));
  const headingTag = Number(headingLevel) === 2 ? "h2" : "h3";
  return `
    <article class="timeline-entry">
      <span class="timeline-entry__marker" aria-hidden="true"></span>
      <time class="timeline-entry__date" datetime="${escapeAttribute(entry.date || "")}">${escapeHTML(entry.displayDate || entry.date || "Undated")}</time>
      <div class="timeline-entry__body">
        <p class="meta-line">${escapeHTML(entry.kind ? humanize(entry.kind) : "Filesystem trace")}${project ? ` · <a href="${escapeAttribute(projectHref(project))}">${escapeHTML(project.name)}</a>` : ""}</p>
        <${headingTag}>${escapeHTML(entry.title || "Untitled trace")}</${headingTag}>
        ${entry.note ? `<p>${escapeHTML(entry.note)}</p>` : ""}
        ${entry.evidence ? `<p class="timeline-entry__evidence">${escapeHTML(entry.evidence)}</p>` : ""}
      </div>
    </article>`;
}

export function timelineList(entries, projectsById, options = {}) {
  const values = asArray(entries);
  if (!values.length) return emptyState("No timeline entries", "No defensible preserved dates are available.");
  return `<div class="timeline timeline-list">${values.map((entry) => timelineEntry(entry, projectsById, options)).join("")}</div>`;
}

export function architectureFlow(architecture) {
  const steps = listShape(architecture);
  if (!steps.length) return emptyState("Architecture not preserved", "No reliable architecture map is recorded for this snapshot.");
  return `<ol class="architecture-flow">${steps.map((step, index) => `<li><span>${String(index + 1).padStart(2, "0")}</span><strong>${escapeHTML(step)}</strong></li>`).join("")}</ol>`;
}

export function fileTree(tree) {
  const content = Array.isArray(tree) ? tree.join("\n") : textFrom(tree);
  if (!content) return emptyState("File tree unavailable", "The curated record does not include a file-tree summary.");
  return `<pre class="file-tree"><code>${escapeHTML(content)}</code></pre>`;
}

export function commandIndex(commands) {
  const values = asArray(commands).map(commandShape);
  if (!values.length) return emptyState("No command index", "No user-facing commands were preserved for this collection.");

  return `
    <div class="command-index" role="list" aria-label="Complete command index">
      ${values.map((command) => `
        <div class="command-item" role="listitem">
          <strong>${escapeHTML(command.name)}</strong>
          <span>${escapeHTML([
            command.aliases.length ? `Aliases: ${command.aliases.join(", ")}` : "No aliases",
            command.category,
            command.source,
            command.note,
          ].filter(Boolean).join(" · "))}</span>
        </div>`).join("")}
    </div>`;
}

export function relationList(relations, projectsById) {
  const values = asArray(relations).map(relationShape);
  if (!values.length) return emptyState("No asserted relationships", "No relation is stated without evidence.");
  return `<ul class="relation-list">${values.map((relation) => {
    const relatedProject = projectsById.get(String(relation.projectId));
    const label = relatedProject?.name || relation.label;
    return `<li>${relatedProject ? `<a href="${escapeAttribute(projectHref(relatedProject))}">${escapeHTML(label)}</a>` : `<span>${escapeHTML(label)}</span>`}${relation.note ? `<p>${escapeHTML(relation.note)}</p>` : ""}</li>`;
  }).join("")}</ul>`;
}

export function plainList(values, className = "evidence-list") {
  const items = listShape(values);
  if (!items.length) return emptyState("Nothing recorded", "This field is intentionally empty in the curated data.");
  return `<ul class="${escapeAttribute(className)}">${items.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`;
}

export function searchResult(result) {
  return `
    <article class="search-result">
      <p class="meta-line">${escapeHTML(result.eyebrow || humanize(result.type))}</p>
      <h3><a href="${escapeAttribute(result.href)}">${escapeHTML(result.title)}</a></h3>
      ${result.description ? `<p>${escapeHTML(truncate(result.description, 260))}</p>` : ""}
    </article>`;
}

export function endFile() {
  return `
    <footer class="end-file">
      <p class="end-file__title">END OF FILE</p>
      <p class="signature">A personal software museum · preserved traces, stated uncertainty, no invented history.</p>
      <a class="museum-control" href="#/">RETURN TO ORIGIN</a>
    </footer>`;
}
