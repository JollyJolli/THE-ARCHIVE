const listeners = new Set();

const state = {
  route: null,
  previousRoute: null,
  lastContentHash: "#/",
  artifactReturnHash: "#/museum",
  searchQuery: "",
  renderedOnce: false,
};

function emit() {
  const snapshot = getState();
  for (const listener of listeners) listener(snapshot);
}

export function getState() {
  return Object.freeze({ ...state });
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function enterRoute(route, previousRoute = state.route) {
  state.previousRoute = previousRoute;
  state.route = route;

  if (route?.name === "artifact") {
    if (previousRoute && previousRoute.name !== "artifact") {
      state.artifactReturnHash = previousRoute.hash || state.lastContentHash || "#/museum";
    } else if (!state.renderedOnce) {
      state.artifactReturnHash = "#/museum";
    }
  } else if (route?.hash) {
    state.lastContentHash = route.hash;
  }

  emit();
  return getState();
}

export function markRendered() {
  state.renderedOnce = true;
}

export function setArtifactReturnHash(hash) {
  if (hash && !String(hash).startsWith("#/artifact/")) {
    state.artifactReturnHash = String(hash);
    emit();
  }
}

export function artifactReturnHash() {
  return state.artifactReturnHash || state.lastContentHash || "#/museum";
}

export function setSearchQuery(query) {
  state.searchQuery = String(query ?? "");
  emit();
}

export function resetTransientState() {
  state.route = null;
  state.previousRoute = null;
  state.lastContentHash = "#/";
  state.artifactReturnHash = "#/museum";
  state.searchQuery = "";
  state.renderedOnce = false;
  emit();
}
