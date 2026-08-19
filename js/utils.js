const HTML_ENTITIES = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

export function asArray(value) {
  if (Array.isArray(value)) return value.filter((item) => item !== null && item !== undefined);
  if (value === null || value === undefined || value === "") return [];
  return [value];
}

export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

export const escapeAttribute = escapeHTML;

export function routeSegment(value = "") {
  return encodeURIComponent(String(value));
}

export function decodeRouteSegment(value = "") {
  try {
    return decodeURIComponent(String(value));
  } catch {
    return String(value);
  }
}

export function normalizeText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(value = "") {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function humanize(value = "") {
  return String(value)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function unique(values) {
  return [...new Set(asArray(values).map((value) => String(value)).filter(Boolean))];
}

export function compact(values) {
  return asArray(values).filter((value) => value !== "");
}

export function classNames(...values) {
  return values.flatMap(asArray).filter(Boolean).join(" ");
}

export function truncate(value = "", maximum = 180) {
  const text = String(value);
  if (text.length <= maximum) return text;
  return `${text.slice(0, Math.max(0, maximum - 1)).trimEnd()}…`;
}

export function textFrom(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(textFrom).filter(Boolean).join(" · ");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${humanize(key)}: ${textFrom(item)}`)
      .join(" · ");
  }
  return String(value);
}

export function searchableText(...values) {
  return normalizeText(values.map(textFrom).filter(Boolean).join(" "));
}

export function stableDateValue(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return Number.POSITIVE_INFINITY;
  const timestamp = Date.parse(raw);
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

export function sortByExactDate(entries) {
  return [...asArray(entries)].sort((left, right) => {
    const difference = stableDateValue(left?.date) - stableDateValue(right?.date);
    if (Number.isFinite(difference) && difference !== 0) return difference;
    return String(left?.date ?? "").localeCompare(String(right?.date ?? ""));
  });
}

export function groupBy(values, getKey) {
  return asArray(values).reduce((groups, value, index) => {
    const key = String(getKey(value, index) ?? "other");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(value);
    return groups;
  }, new Map());
}

export function projectHref(projectOrId) {
  const id = typeof projectOrId === "object" ? projectOrId?.id : projectOrId;
  return `#/collection/${routeSegment(id)}`;
}

export function artifactHref(artifactOrId) {
  const id = typeof artifactOrId === "object" ? artifactOrId?.id : artifactOrId;
  return `#/artifact/${routeSegment(id)}`;
}

export function commandShape(command, index = 0) {
  if (typeof command === "string") {
    return { name: command, aliases: [], source: "", category: "", note: "" };
  }

  const safe = command && typeof command === "object" ? command : {};
  return {
    name: safe.name || safe.command || safe.id || `Command ${index + 1}`,
    aliases: unique(safe.aliases || safe.alias || []),
    source: safe.source || safe.path || safe.file || "",
    category: safe.category || safe.group || safe.type || "",
    note: safe.note || safe.description || safe.summary || "",
  };
}

export function relationShape(relation) {
  if (typeof relation === "string") return { projectId: relation, label: relation, note: "" };
  const safe = relation && typeof relation === "object" ? relation : {};
  return {
    projectId: safe.projectId || safe.id || safe.target || "",
    label: safe.label || safe.name || safe.projectId || safe.id || safe.target || "Related collection",
    note: safe.note || safe.description || safe.relation || "",
  };
}

export function listShape(value) {
  if (Array.isArray(value)) return value.map(textFrom).filter(Boolean);
  if (value && typeof value === "object") {
    return Object.entries(value).map(([key, item]) => `${humanize(key)} — ${textFrom(item)}`);
  }
  return value ? [String(value)] : [];
}

export function findByLooseId(values, requestedId) {
  const target = normalizeText(requestedId);
  return asArray(values).find((value) => normalizeText(value?.id) === target) || null;
}

export function diversifyByProject(values, limit, projectKey = "projectId") {
  const source = asArray(values);
  const chosen = [];
  const usedIds = new Set();
  const buckets = groupBy(source, (item) => item?.[projectKey] || "unknown");

  while (chosen.length < limit && buckets.size) {
    for (const [key, bucket] of [...buckets.entries()]) {
      const next = bucket.shift();
      if (next && !usedIds.has(next.id)) {
        chosen.push(next);
        usedIds.add(next.id);
      }
      if (!bucket.length) buckets.delete(key);
      if (chosen.length >= limit) break;
    }
  }

  return chosen;
}

export function setText(element, value) {
  if (element) element.textContent = value === null || value === undefined ? "" : String(value);
  return element;
}

export function getFocusable(container) {
  if (!container) return [];
  return [...container.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )].filter((element) => !element.hidden && element.getAttribute("aria-hidden") !== "true");
}
