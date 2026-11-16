import type { ProjectPlatform } from "@firstfive/shared";

/** Websites have pages; apps have screens. */
export function pathLabel(platform: ProjectPlatform): "Page" | "Screen" {
  return platform === "web" ? "Page" : "Screen";
}

export const PLATFORM_LABELS: Record<ProjectPlatform, string> = { web: "Website", ios: "iOS app", android: "Android app" };

/** Element keys the SDK made up because the element had no developer-assigned identifier. */
export const isUnstableElementKey = (key: string) => key.startsWith("auto:");
