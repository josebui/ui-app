import type { MermaidDiagramPayload } from "../../domain/diagram/contract.js";
import type { ResolvedSurfaceAppearance } from "../../domain/shared/appearance.js";

type RenderMermaidDiagramOptions = {
  diagramPayload: MermaidDiagramPayload;
  schemaErrorMessage: string;
  appearance: ResolvedSurfaceAppearance;
  canRequestFullscreen: boolean;
};

export type MermaidDiagramActionClient = {
  requestDisplayMode(params: { mode: "inline" | "fullscreen" | "pip" }): Promise<{
    mode: "inline" | "fullscreen" | "pip";
    isError?: boolean;
  }>;
  getHostContext?: () => {
    availableDisplayModes?: string[];
  } | undefined;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getThemeName(appearance: ResolvedSurfaceAppearance): string {
  return appearance.theme === "light" ? "signal-light" : "signal-dark";
}

function setDiagramActionStatus(root: HTMLElement, message: string): void {
  const status = root.querySelector<HTMLElement>("#diagram-action-status");

  if (!status) {
    return;
  }

  status.textContent = message;
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.focus();
  textarea.select();

  const copied = document.execCommand("copy");
  textarea.remove();

  if (!copied) {
    throw new Error("Copy command failed.");
  }
}

function getZoomPercentage(zoom: number): string {
  return `${Math.round(zoom * 100)}%`;
}

export function hydrateMermaidDiagram(
  root: HTMLElement,
  diagramPayload: MermaidDiagramPayload,
  client?: MermaidDiagramActionClient,
): void {
  const canvas = root.querySelector<HTMLElement>("#mermaid-diagram-canvas");
  const expandButton = root.querySelector<HTMLButtonElement>("#diagram-expand-button");
  const copySvgButton = root.querySelector<HTMLButtonElement>("#diagram-copy-svg-button");
  const copyMermaidButton = root.querySelector<HTMLButtonElement>("#diagram-copy-mermaid-button");
  const zoomOutButton = root.querySelector<HTMLButtonElement>("#diagram-zoom-out-button");
  const zoomInButton = root.querySelector<HTMLButtonElement>("#diagram-zoom-in-button");
  const zoomResetButton = root.querySelector<HTMLButtonElement>("#diagram-zoom-reset-button");
  const zoomValue = root.querySelector<HTMLElement>("#diagram-zoom-value");

  if (!canvas || !diagramPayload.svg) {
    return;
  }

  const zoomLevels = [1, 1.25, 1.5, 2, 3, 4];
  let zoomIndex = 0;

  canvas.innerHTML = diagramPayload.svg;

  const svg = canvas.querySelector<SVGSVGElement>("svg");

  if (!svg) {
    return;
  }

  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", diagramPayload.title?.trim() || "Mermaid diagram");

  const applyZoom = (): void => {
    const zoom = zoomLevels[zoomIndex] ?? 1;
    canvas.style.transform = `scale(${zoom})`;
    canvas.style.transformOrigin = "top left";

    if (zoomValue) {
      zoomValue.textContent = getZoomPercentage(zoom);
    }

    if (zoomOutButton) {
      zoomOutButton.disabled = zoomIndex === 0;
    }

    if (zoomInButton) {
      zoomInButton.disabled = zoomIndex === zoomLevels.length - 1;
    }

    if (zoomResetButton) {
      zoomResetButton.disabled = zoomIndex === 0;
    }
  };

  applyZoom();

  zoomOutButton?.addEventListener("click", () => {
    if (zoomIndex === 0) {
      return;
    }

    zoomIndex -= 1;
    applyZoom();
  });

  zoomInButton?.addEventListener("click", () => {
    if (zoomIndex >= zoomLevels.length - 1) {
      return;
    }

    zoomIndex += 1;
    applyZoom();
  });

  zoomResetButton?.addEventListener("click", () => {
    zoomIndex = 0;
    applyZoom();
  });

  copySvgButton?.addEventListener("click", () => {
    setDiagramActionStatus(root, "");

    void copyTextToClipboard(diagramPayload.svg ?? "")
      .then(() => {
        setDiagramActionStatus(root, "SVG copied to clipboard.");
      })
      .catch(() => {
        setDiagramActionStatus(root, "Copy failed in this host.");
      });
  });

  copyMermaidButton?.addEventListener("click", () => {
    setDiagramActionStatus(root, "");

    void copyTextToClipboard(diagramPayload.mermaid ?? "")
      .then(() => {
        setDiagramActionStatus(root, "Mermaid source copied to clipboard.");
      })
      .catch(() => {
        setDiagramActionStatus(root, "Copy failed in this host.");
      });
  });

  if (expandButton) {
    const availableDisplayModes = client?.getHostContext?.()?.availableDisplayModes ?? [];
    const canRequestFullscreen = availableDisplayModes.includes("fullscreen");

    if (!canRequestFullscreen) {
      return;
    }

    expandButton.addEventListener("click", () => {
      setDiagramActionStatus(root, "");

      void (async () => {
        if (!client) {
          setDiagramActionStatus(root, "Fullscreen mode is not available in this host.");
          return;
        }

        try {
          const result = await client.requestDisplayMode({ mode: "fullscreen" });

          if (result.mode !== "fullscreen") {
            setDiagramActionStatus(root, `Host stayed in ${result.mode} mode.`);
            return;
          }

          setDiagramActionStatus(root, "Expanded to fullscreen mode.");
        } catch {
          setDiagramActionStatus(root, "Host rejected the fullscreen request.");
        }
      })();
    });
  }
}

export function renderMermaidDiagramApp(
  options: RenderMermaidDiagramOptions,
): string {
  const { diagramPayload, schemaErrorMessage, appearance, canRequestFullscreen } = options;
  const themeName = getThemeName(appearance);
  const hasSchemaError = schemaErrorMessage.trim().length > 0;
  const source = diagramPayload.mermaid?.trim();
  const ascii = diagramPayload.ascii?.trim();

  return `
    <div class="widget-shell" data-theme="${themeName}" data-density="${appearance.density}" data-chrome="${appearance.chrome}">
      <header class="widget-head">
        <h1 class="widget-title">${escapeHtml(diagramPayload.title ?? "Mermaid Diagram")}</h1>
        ${
          diagramPayload.description
            ? `<p class="widget-description">${escapeHtml(diagramPayload.description)}</p>`
            : ""
        }
      </header>

      <section class="widget-fields">
        ${
          hasSchemaError
            ? `<div class="alert alert-error widget-alert"><span><strong>Invalid diagram payload.</strong> ${escapeHtml(schemaErrorMessage)}</span></div>`
            : `<div class="diagram-actions">
                ${canRequestFullscreen ? '<button id="diagram-expand-button" type="button" class="btn btn-sm btn-ghost">Fullscreen</button>' : ""}
                <button id="diagram-copy-svg-button" type="button" class="btn btn-sm btn-outline">Copy SVG</button>
                <button id="diagram-copy-mermaid-button" type="button" class="btn btn-sm btn-outline">Copy Mermaid</button>
                <span class="diagram-zoom-group">
                  <button id="diagram-zoom-out-button" type="button" class="btn btn-sm btn-ghost">-</button>
                  <span id="diagram-zoom-value" class="diagram-zoom-value">100%</span>
                  <button id="diagram-zoom-in-button" type="button" class="btn btn-sm btn-ghost">+</button>
                  <button id="diagram-zoom-reset-button" type="button" class="btn btn-sm btn-ghost">Reset</button>
                </span>
                <span id="diagram-action-status" class="diagram-action-status" aria-live="polite"></span>
              </div>
              <div class="diagram-stage"><div class="diagram-canvas-shell"><div id="mermaid-diagram-canvas" class="diagram-canvas"></div></div></div>`
        }

        ${
          !hasSchemaError && source
            ? `<details class="diagram-panel"><summary class="diagram-summary">Mermaid source</summary><pre class="diagram-code">${escapeHtml(source)}</pre></details>`
            : ""
        }

        ${
          !hasSchemaError && ascii
            ? `<details class="diagram-panel"><summary class="diagram-summary">ASCII fallback</summary><pre class="diagram-code">${escapeHtml(ascii)}</pre></details>`
            : ""
        }
      </section>
    </div>
  `;
}