import { decodeRouteSegment, routeSegment } from "./utils.js";

const ROUTES = Object.freeze([
  { name: "origin", pattern: /^\/$/ },
  { name: "museum", pattern: /^\/museum\/?$/ },
  { name: "collections", pattern: /^\/collections\/?$/ },
  { name: "folder", pattern: /^\/folder\/([^/]+)\/?$/, keys: ["id"] },
  { name: "collection", pattern: /^\/collection\/([^/]+)\/?$/, keys: ["id"] },
  { name: "timeline", pattern: /^\/timeline\/?$/ },
  { name: "search", pattern: /^\/search\/?$/ },
  { name: "artifact", pattern: /^\/artifact\/([^/]+)\/?$/, keys: ["id"] },
]);

export function normalizeHash(hash = window.location.hash) {
  const raw = String(hash || "#/" ).trim();
  const withoutHash = raw.startsWith("#") ? raw.slice(1) : raw;
  const path = withoutHash.startsWith("/") ? withoutHash : `/${withoutHash}`;
  return `#${path.replace(/\/{2,}/g, "/") || "/"}`;
}

export function parseHash(hash = window.location.hash) {
  const normalized = normalizeHash(hash);
  const path = normalized.slice(1).split("?")[0] || "/";

  for (const route of ROUTES) {
    const match = path.match(route.pattern);
    if (!match) continue;
    const params = {};
    for (const [index, key] of (route.keys || []).entries()) {
      params[key] = decodeRouteSegment(match[index + 1]);
    }
    return { name: route.name, params, path, hash: normalized };
  }

  return { name: "not-found", params: {}, path, hash: normalized };
}

export function routeHash(name, params = {}) {
  switch (name) {
    case "origin": return "#/";
    case "museum": return "#/museum";
    case "collections": return "#/collections";
    case "folder": return `#/folder/${routeSegment(params.id)}`;
    case "collection": return `#/collection/${routeSegment(params.id)}`;
    case "timeline": return "#/timeline";
    case "search": return "#/search";
    case "artifact": return `#/artifact/${routeSegment(params.id)}`;
    default: return "#/";
  }
}

export function navigate(hashOrName, params = {}, { replace = false } = {}) {
  const destination = hashOrName.startsWith?.("#")
    ? normalizeHash(hashOrName)
    : routeHash(hashOrName, params);

  if (replace) {
    window.history.replaceState(null, "", destination);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }

  if (window.location.hash === destination) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = destination;
  }
}

export function routeGroup(route) {
  if (!route) return "origin";
  if (route.name === "collection" || route.name === "folder") return "collections";
  if (route.name === "artifact") return "museum";
  return route.name;
}

export function startRouter(onRoute) {
  let previousRoute = null;

  const dispatch = () => {
    const route = parseHash();
    onRoute(route, previousRoute);
    previousRoute = route;
  };

  window.addEventListener("hashchange", dispatch);
  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/");
  }
  dispatch();

  return () => window.removeEventListener("hashchange", dispatch);
}
