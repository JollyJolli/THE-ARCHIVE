import { artifacts } from "./data/artifacts.js";
import { lineages } from "./data/lineages.js";
import { projects } from "./data/projects.js";
import { timelineEntries } from "./data/timeline-data.js";
import { createArtifactViewer } from "./artifact-viewer.js";
import { navigate, parseHash, routeGroup, startRouter } from "./router.js";
import { createSearchIndex, searchRecords } from "./search.js";
import {
  artifactReturnHash,
  enterRoute,
  getState,
  markRendered,
  setArtifactReturnHash,
  setSearchQuery,
} from "./state.js";
import { renderPage, renderSearchResults } from "./render/pages.js";
import { asArray, findByLooseId } from "./utils.js";

const safeProjects = asArray(projects);
const safeArtifacts = asArray(artifacts);
const safeLineages = asArray(lineages);
const safeTimelineEntries = asArray(timelineEntries);
const projectsById = new Map(safeProjects.map((project) => [String(project.id), project]));
const lineagesById = new Map(safeLineages.map((lineage) => [String(lineage.id), lineage]));
const lineageByProjectId = new Map();
for (const lineage of safeLineages) {
  for (const drop of asArray(lineage.drops)) {
    lineageByProjectId.set(String(drop.projectId), lineage);
  }
}
const searchIndex = createSearchIndex(safeProjects, safeArtifacts, safeLineages);

const context = Object.freeze({
  projects: safeProjects,
  artifacts: safeArtifacts,
  lineages: safeLineages,
  timelineEntries: safeTimelineEntries,
  projectsById,
  lineagesById,
  lineageByProjectId,
  searchIndex,
});

const app = document.querySelector("#app");
const overlay = document.querySelector("#artifact-overlay");
const randomButton = document.querySelector("#random-artifact");
const skipLink = document.querySelector(".skip-link");
const navLinks = [...document.querySelectorAll(".primary-nav a[href^='#/']")];

if (!app) throw new Error("THE ARCHIVE requires an #app element.");

skipLink?.addEventListener("click", (event) => {
  event.preventDefault();
  app.focus({ preventScroll: true });
  app.scrollIntoView({ block: "start", behavior: "auto" });
});

let visibleContentHash = null;

const viewer = createArtifactViewer({
  overlay,
  artifacts: safeArtifacts,
  projects: safeProjects,
  onNavigate(artifactId) {
    navigate("artifact", { id: artifactId });
  },
  onClose() {
    navigate(artifactReturnHash());
  },
});

function setNavigationState(route) {
  const activeGroup = routeGroup(route);
  for (const link of navLinks) {
    const linkRoute = parseHash(link.getAttribute("href"));
    const active = routeGroup(linkRoute) === activeGroup;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function focusRenderedPage({ search = false } = {}) {
  requestAnimationFrame(() => {
    if (search) {
      app.querySelector("[data-search-input]")?.focus();
      return;
    }
    app.focus({ preventScroll: true });
  });
}

function bindSearchPage() {
  const form = app.querySelector("[data-search-form]");
  const input = app.querySelector("[data-search-input]");
  const output = app.querySelector("#search-results");
  if (!form || !input || !output) return;

  form.addEventListener("submit", (event) => event.preventDefault());
  input.addEventListener("input", () => {
    const query = input.value;
    setSearchQuery(query);
    const results = searchRecords(searchIndex, query);
    output.innerHTML = renderSearchResults(results, query);
  });
}

function renderRoute(route, previousRoute) {
  const state = enterRoute(route, previousRoute);
  setNavigationState(route);

  if (route.name === "artifact") {
    const artifact = findByLooseId(safeArtifacts, route.params.id);
    if (!artifact) {
      const missing = renderPage(route, context, { searchQuery: state.searchQuery });
      viewer.hide({ restoreFocus: false });
      app.innerHTML = missing.html;
      document.title = missing.title;
      visibleContentHash = route.hash;
      window.scrollTo({ top: 0, behavior: "auto" });
      focusRenderedPage();
      return;
    }

    const routeView = renderPage(route, context, { searchQuery: state.searchQuery });
    document.title = routeView.title;
    if (!visibleContentHash) {
      app.innerHTML = routeView.html;
    }
    viewer.open(artifact.id);
    markRendered();
    return;
  }

  const returningToPreservedPage = previousRoute?.name === "artifact" && visibleContentHash === route.hash;
  viewer.hide({ restoreFocus: returningToPreservedPage });
  const page = renderPage(route, context, { searchQuery: state.searchQuery });
  document.title = page.title;

  if (!returningToPreservedPage) {
    app.innerHTML = page.html;
    visibleContentHash = route.hash;
    window.scrollTo({ top: 0, behavior: "auto" });
    if (route.name === "search") bindSearchPage();
    focusRenderedPage({ search: route.name === "search" });
  }

  markRendered();
}

app.addEventListener("click", (event) => {
  const artifactLink = event.target.closest?.("[data-artifact-link]");
  if (!artifactLink) return;
  const route = getState().route;
  if (route?.name !== "artifact") setArtifactReturnHash(route?.hash || "#/museum");
});

if (randomButton) {
  randomButton.disabled = safeArtifacts.length === 0;
  randomButton.addEventListener("click", () => {
    if (!safeArtifacts.length) return;
    const route = getState().route;
    if (route?.name !== "artifact") setArtifactReturnHash(route?.hash || "#/museum");

    let index;
    if (globalThis.crypto?.getRandomValues) {
      const value = new Uint32Array(1);
      globalThis.crypto.getRandomValues(value);
      index = value[0] % safeArtifacts.length;
    } else {
      index = Math.floor(Math.random() * safeArtifacts.length);
    }
    navigate("artifact", { id: safeArtifacts[index].id });
  });
}

startRouter(renderRoute);
