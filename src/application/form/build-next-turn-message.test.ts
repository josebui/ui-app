import { describe, expect, it } from "vitest";
import { buildNextTurnMessage } from "./build-next-turn-message.js";

describe("buildNextTurnMessage", () => {
  it("omits empty values from the generated summary", () => {
    const message = buildNextTurnMessage(
      "review-form",
      "Quick Review",
      {
        rating: 4,
        notes: "",
        tags: [],
      },
      {
        rating: "Rating",
        notes: "Notes",
        tags: "Tags",
      },
    );

    expect(message).toContain("Form: Quick Review");
    expect(message).toContain("- Rating: 4");
    expect(message).not.toContain("Notes");
    expect(message).not.toContain("Tags");
  });
});