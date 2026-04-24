import { describe, expect, it } from "vitest";
import { getFormPayloadValidationError } from "./contract.js";

describe("form-contract", () => {
  it("rejects choice fields without options", () => {
    const validationError = getFormPayloadValidationError({
      fields: [
        {
          id: "goal",
          type: "radio",
          label: "Goal",
        },
      ],
    });

    expect(validationError).toBe('Field "goal" requires at least one option.');
  });

  it("rejects mismatched default value shapes", () => {
    const validationError = getFormPayloadValidationError({
      fields: [
        {
          id: "tags",
          type: "checkbox-group",
          label: "Tags",
          options: [{ id: "frontend", label: "Frontend" }],
          value: "frontend" as never,
        },
      ],
    });

    expect(validationError).toBe('Field "tags" must use an array of string values.');
  });
});