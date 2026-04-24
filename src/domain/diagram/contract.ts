import {
  normalizeSurfaceAppearance,
  type ResolvedSurfaceAppearance,
  type SurfaceAppearance,
} from "../shared/appearance.js";
import { getDefaultMermaidThemeName } from "./render-options.js";

export type MermaidDiagramPayload = {
  widgetType?: "mermaid-diagram";
  diagramId?: string;
  title?: string;
  description?: string;
  mermaid?: string;
  svg?: string;
  ascii?: string;
  themeName?: string;
  appearance?: SurfaceAppearance;
};

const defaultAppearance = normalizeSurfaceAppearance();

const defaultMermaidDiagramPayload: MermaidDiagramPayload = {
  widgetType: "mermaid-diagram",
  diagramId: "mermaid-diagram",
  title: "Mermaid Diagram",
  description: "Rendered from Mermaid source.",
  themeName: getDefaultMermaidThemeName(defaultAppearance.theme),
  appearance: defaultAppearance,
};

export function normalizeMermaidDiagramPayload(
  payload?: MermaidDiagramPayload,
): MermaidDiagramPayload {
  const appearance = normalizeSurfaceAppearance(payload?.appearance);

  return {
    ...defaultMermaidDiagramPayload,
    ...payload,
    appearance,
    themeName:
      payload?.themeName?.trim() ||
      defaultMermaidDiagramPayload.themeName ||
      getDefaultMermaidThemeName(appearance.theme),
  };
}

export function getMermaidDiagramAppearance(
  payload: MermaidDiagramPayload,
): ResolvedSurfaceAppearance {
  return normalizeSurfaceAppearance(payload.appearance);
}

export function isMermaidDiagramPayload(
  value: unknown,
): value is MermaidDiagramPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { widgetType?: unknown }).widgetType === "mermaid-diagram"
  );
}

export function getMermaidDiagramValidationError(
  payload: MermaidDiagramPayload,
): string | null {
  if (!payload.mermaid?.trim()) {
    return "Mermaid diagram payload requires non-empty Mermaid source.";
  }

  if (!payload.svg?.trim()) {
    return "Mermaid diagram payload requires rendered SVG output.";
  }

  return null;
}