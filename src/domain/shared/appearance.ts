export type SurfaceTheme = "dark" | "light";
export type SurfaceDensity = "compact" | "comfortable";
export type SurfaceChrome = "minimal" | "comfortable";

export type SurfaceAppearance = {
  theme?: SurfaceTheme;
  density?: SurfaceDensity;
  chrome?: SurfaceChrome;
};

export type ResolvedSurfaceAppearance = {
  theme: SurfaceTheme;
  density: SurfaceDensity;
  chrome: SurfaceChrome;
};

const defaultAppearance: ResolvedSurfaceAppearance = {
  theme: "dark",
  density: "compact",
  chrome: "minimal",
};

export function normalizeSurfaceAppearance(
  appearance?: SurfaceAppearance,
): ResolvedSurfaceAppearance {
  return {
    ...defaultAppearance,
    ...appearance,
  };
}