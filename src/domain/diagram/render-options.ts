import { THEMES, type DiagramColors, type RenderOptions } from "beautiful-mermaid";
import {
  normalizeSurfaceAppearance,
  type ResolvedSurfaceAppearance,
  type SurfaceAppearance,
} from "../shared/appearance.js";

export type MermaidDiagramColors = Partial<DiagramColors>;

export type MermaidDiagramOptions = {
  themeName?: string;
  colors?: MermaidDiagramColors;
  appearance?: SurfaceAppearance;
  font?: string;
  transparent?: boolean;
  interactive?: boolean;
  padding?: number;
  nodeSpacing?: number;
  layerSpacing?: number;
  componentSpacing?: number;
};

export function getSupportedMermaidThemes(): string[] {
  return Object.keys(THEMES).sort();
}

export function getDefaultMermaidThemeName(
  theme: ResolvedSurfaceAppearance["theme"],
): string {
  return theme === "light" ? "github-light" : "github-dark";
}

function parseHexColor(value: string): [number, number, number] | null {
  const normalized = value.trim();

  if (!/^#[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }

  return [
    Number.parseInt(normalized.slice(1, 3), 16),
    Number.parseInt(normalized.slice(3, 5), 16),
    Number.parseInt(normalized.slice(5, 7), 16),
  ];
}

function toHexColor(red: number, green: number, blue: number): string {
  return `#${[red, green, blue]
    .map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0"))
    .join("")}`;
}

function mixHexColors(base: string, overlay: string, ratio: number): string | null {
  const baseRgb = parseHexColor(base);
  const overlayRgb = parseHexColor(overlay);

  if (!baseRgb || !overlayRgb) {
    return null;
  }

  const weight = Math.max(0, Math.min(1, ratio));

  return toHexColor(
    baseRgb[0] * (1 - weight) + overlayRgb[0] * weight,
    baseRgb[1] * (1 - weight) + overlayRgb[1] * weight,
    baseRgb[2] * (1 - weight) + overlayRgb[2] * weight,
  );
}

function getSoftenedMermaidColors(baseTheme: DiagramColors): MermaidDiagramColors {
  const softenedBorder = mixHexColors(baseTheme.bg, baseTheme.fg, 0.14);
  const softenedLine = mixHexColors(baseTheme.bg, baseTheme.fg, 0.2);
  const softenedSurface = mixHexColors(baseTheme.bg, baseTheme.fg, 0.025);

  return {
    border: softenedBorder ?? baseTheme.border,
    line: softenedLine ?? baseTheme.line,
    surface: softenedSurface ?? baseTheme.surface,
  };
}

export function resolveMermaidRenderOptions(options: MermaidDiagramOptions): {
  appearance: ResolvedSurfaceAppearance;
  themeName: string;
  renderOptions: RenderOptions;
} {
  const appearance = normalizeSurfaceAppearance(options.appearance);
  const themeName = options.themeName?.trim() || getDefaultMermaidThemeName(appearance.theme);
  const baseTheme = THEMES[themeName];

  if (!baseTheme) {
    throw new Error(
      `Unknown Mermaid theme "${themeName}". Supported themes: ${getSupportedMermaidThemes().join(", ")}`,
    );
  }

  const colors = {
    ...baseTheme,
    ...getSoftenedMermaidColors(baseTheme),
    ...(options.colors ?? {}),
  };

  return {
    appearance,
    themeName,
    renderOptions: {
      ...colors,
      font: options.font?.trim() || undefined,
      transparent: options.transparent ?? true,
      interactive: options.interactive,
      padding: options.padding,
      nodeSpacing: options.nodeSpacing,
      layerSpacing: options.layerSpacing,
      componentSpacing: options.componentSpacing,
    },
  };
}