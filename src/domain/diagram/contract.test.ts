import { describe, expect, it } from "vitest";
import { getMermaidDiagramValidationError } from "./contract.js";
import { resolveMermaidRenderOptions } from "./render-options.js";

describe("diagram-contract", () => {
  it("defaults to a dark Mermaid theme when no theme is provided", () => {
    const { themeName, renderOptions } = resolveMermaidRenderOptions({});

    expect(themeName).toBe("github-dark");
    expect(renderOptions.bg).toBe("#0d1117");
    expect(renderOptions.fg).toBe("#e6edf3");
    expect(renderOptions.border).toBe("#2b3036");
    expect(renderOptions.line).toBe("#383d43");
    expect(renderOptions.surface).toBe("#12171d");
    expect(renderOptions.transparent).toBe(true);
  });

  it("lets color overrides replace theme values", () => {
    const { renderOptions } = resolveMermaidRenderOptions({
      themeName: "github-light",
      colors: {
        accent: "#ff4d4f",
        border: "#d0d7de",
      },
    });

    expect(renderOptions.bg).toBe("#ffffff");
    expect(renderOptions.accent).toBe("#ff4d4f");
    expect(renderOptions.border).toBe("#d0d7de");
  });

  it("rejects diagram payloads without source or svg", () => {
    expect(getMermaidDiagramValidationError({ widgetType: "mermaid-diagram" })).toBe(
      "Mermaid diagram payload requires non-empty Mermaid source.",
    );

    expect(
      getMermaidDiagramValidationError({
        widgetType: "mermaid-diagram",
        mermaid: "graph TD\n  A --> B",
      }),
    ).toBe("Mermaid diagram payload requires rendered SVG output.");
  });
});