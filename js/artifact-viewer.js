import { asArray, findByLooseId, getFocusable, humanize, setText, textFrom, unique } from "./utils.js";

function ensureOverlay(element) {
  if (element) return element;
  const overlay = document.createElement("div");
  overlay.id = "artifact-overlay";
  overlay.hidden = true;
  document.body.append(overlay);
  return overlay;
}

function appendList(container, values, emptyLabel) {
  container.replaceChildren();
  const items = asArray(values).map(textFrom).filter(Boolean);
  if (!items.length) {
    const item = document.createElement("li");
    item.textContent = emptyLabel;
    container.append(item);
    return;
  }
  for (const value of items) {
    const item = document.createElement("li");
    item.textContent = value;
    container.append(item);
  }
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Copy is unavailable in this browser.");
}

export function createArtifactViewer({
  overlay: suppliedOverlay,
  artifacts,
  projects,
  onNavigate = () => {},
  onClose = () => {},
}) {
  const overlay = ensureOverlay(suppliedOverlay);
  const records = asArray(artifacts);
  const projectsById = new Map(asArray(projects).map((project) => [String(project.id), project]));
  let currentArtifact = null;
  let returnFocus = null;
  let previousBodyOverflow = "";
  let isOpen = false;

  // This is application-owned static structure. Curated values are assigned only with textContent below.
  overlay.innerHTML = `
    <section class="artifact-viewer" role="document">
      <header class="artifact-viewer__header">
        <div>
          <p class="meta-line" data-viewer-position></p>
          <p class="artifact-viewer__eyebrow meta-line" data-viewer-eyebrow></p>
          <h2 id="artifact-viewer-title" data-viewer-title></h2>
        </div>
        <div class="artifact-viewer__controls">
          <button class="copy-button" type="button" data-viewer-copy>COPY CODE</button>
          <button class="viewer-nav" type="button" data-viewer-previous aria-label="Previous artifact">←</button>
          <button class="viewer-nav" type="button" data-viewer-next aria-label="Next artifact">→</button>
          <button class="overlay-close artifact-viewer__close" type="button" data-viewer-close aria-label="Close artifact viewer">CLOSE <span aria-hidden="true">×</span></button>
        </div>
      </header>
      <div class="artifact-viewer__body">
        <pre class="artifact-viewer__code" tabindex="0" aria-label="Selectable artifact code"><code data-viewer-code></code></pre>
        <aside class="artifact-viewer__details">
          <dl class="artifact-viewer__metadata">
            <div><dt>Collection</dt><dd data-viewer-project></dd></div>
            <div><dt>Source</dt><dd data-viewer-source></dd></div>
            <div><dt>Trace</dt><dd data-viewer-trace></dd></div>
            <div><dt>Category</dt><dd data-viewer-category></dd></div>
          </dl>
          <section><h3>Context</h3><p id="artifact-viewer-context" data-viewer-context></p></section>
          <section><h3>Redactions</h3><ul class="artifact-viewer__redactions" data-viewer-redactions></ul></section>
          <section><h3>Tags</h3><ul class="tag-list" data-viewer-tags></ul></section>
        </aside>
      </div>
    </section>`;

  const dialog = overlay.querySelector(".artifact-viewer");
  overlay.setAttribute("aria-labelledby", "artifact-viewer-title");
  overlay.setAttribute("aria-describedby", "artifact-viewer-context");
  const closeButtons = overlay.querySelectorAll("[data-viewer-close]");
  const copyButton = overlay.querySelector("[data-viewer-copy]");
  const previousButton = overlay.querySelector("[data-viewer-previous]");
  const nextButton = overlay.querySelector("[data-viewer-next]");
  const closeButton = overlay.querySelector(".artifact-viewer__close");
  const fields = {
    position: overlay.querySelector("[data-viewer-position]"),
    eyebrow: overlay.querySelector("[data-viewer-eyebrow]"),
    title: overlay.querySelector("[data-viewer-title]"),
    code: overlay.querySelector("[data-viewer-code]"),
    project: overlay.querySelector("[data-viewer-project]"),
    source: overlay.querySelector("[data-viewer-source]"),
    trace: overlay.querySelector("[data-viewer-trace]"),
    category: overlay.querySelector("[data-viewer-category]"),
    context: overlay.querySelector("[data-viewer-context]"),
    redactions: overlay.querySelector("[data-viewer-redactions]"),
    tags: overlay.querySelector("[data-viewer-tags]"),
  };

  function currentIndex() {
    return records.findIndex((artifact) => artifact === currentArtifact || String(artifact.id) === String(currentArtifact?.id));
  }

  function adjacent(direction) {
    if (records.length < 2 || !currentArtifact) return;
    const index = currentIndex();
    const nextIndex = (index + direction + records.length) % records.length;
    onNavigate(records[nextIndex].id);
  }

  function render(artifact) {
    const index = records.findIndex((item) => String(item.id) === String(artifact.id));
    const project = projectsById.get(String(artifact.projectId));
    const title = artifact.title || artifact.source || artifact.id || "Untitled artifact";
    const code = artifact.code === null || artifact.code === undefined ? "" : String(artifact.code);

    setText(fields.position, `ARTIFACT ${String(index + 1).padStart(2, "0")} / ${String(records.length).padStart(2, "0")}`);
    setText(fields.eyebrow, `${project?.name || artifact.projectId || "Unassigned collection"} · ${humanize(artifact.category || "Archive fragment")}`);
    setText(fields.title, title);
    setText(fields.code, code || "No code excerpt is included in the public artifact record.");
    setText(fields.project, project?.name || artifact.projectId || "Not recorded");
    setText(fields.source, artifact.source || "Not recorded");
    setText(fields.trace, artifact.trace || project?.trace || "Preserved trace");
    setText(fields.category, humanize(artifact.category || "Archive fragment"));
    setText(fields.context, artifact.context || artifact.caption || "No additional context is recorded.");
    appendList(fields.redactions, artifact.redactions, "No artifact-specific public redactions are listed.");
    appendList(fields.tags, unique(artifact.tags), "No tags");
    copyButton.disabled = !code;
    previousButton.disabled = records.length < 2;
    nextButton.disabled = records.length < 2;
  }

  function open(artifactId) {
    const artifact = findByLooseId(records, artifactId);
    if (!artifact) return false;

    if (!isOpen) {
      returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      previousBodyOverflow = document.body.style.overflow;
    }

    currentArtifact = artifact;
    render(artifact);
    isOpen = true;
    overlay.hidden = false;
    overlay.classList.add("artifact-overlay--open");
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("artifact-viewer-open");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => closeButton?.focus());
    return true;
  }

  function hide({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove("artifact-overlay--open");
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    overlay.hidden = true;
    document.body.classList.remove("artifact-viewer-open");
    document.body.style.overflow = previousBodyOverflow;
    currentArtifact = null;

    if (restoreFocus && returnFocus?.isConnected) {
      requestAnimationFrame(() => returnFocus.focus({ preventScroll: true }));
    }
  }

  function requestClose() {
    hide({ restoreFocus: true });
    onClose();
  }

  function onKeydown(event) {
    if (!isOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      requestClose();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      adjacent(-1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      adjacent(1);
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = getFocusable(dialog);
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function onCopy() {
    if (!currentArtifact?.code) return;
    const originalLabel = copyButton.textContent;
    try {
      await copyText(String(currentArtifact.code));
      copyButton.textContent = "COPIED";
    } catch {
      copyButton.textContent = "COPY FAILED";
    }
    window.setTimeout(() => {
      if (copyButton.isConnected) copyButton.textContent = originalLabel;
    }, 1500);
  }

  closeButtons.forEach((button) => button.addEventListener("click", requestClose));
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) requestClose();
  });
  copyButton.addEventListener("click", onCopy);
  previousButton.addEventListener("click", () => adjacent(-1));
  nextButton.addEventListener("click", () => adjacent(1));
  document.addEventListener("keydown", onKeydown);

  overlay.hidden = true;

  return {
    open,
    hide,
    isOpen: () => isOpen,
    current: () => currentArtifact,
    destroy() {
      hide({ restoreFocus: false });
      document.removeEventListener("keydown", onKeydown);
      overlay.replaceChildren();
    },
  };
}
