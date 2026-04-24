import { describe, expect, it } from "vitest";
import type { FormFieldDefinition } from "./contract.js";
import {
  buildInitialFormState,
  getVisibleFormFields,
  validateFormFields,
} from "./state.js";

describe("form-state", () => {
  it("requires explicit selection for required choice fields", () => {
    const fields: FormFieldDefinition[] = [
      {
        id: "goal",
        type: "radio",
        label: "Goal",
        required: true,
        options: [
          { id: "polish", label: "Polish UI" },
          { id: "workflow", label: "Build workflow demo" },
        ],
      },
    ];

    const fieldState = buildInitialFormState(fields);

    expect(validateFormFields(fields, fieldState)).toBe("Goal is required.");
  });

  it("reveals conditional fields when the visibility rule matches", () => {
    const fields: FormFieldDefinition[] = [
      {
        id: "goal",
        type: "radio",
        label: "Goal",
        options: [
          { id: "polish", label: "Polish UI" },
          { id: "other", label: "Other" },
        ],
      },
      {
        id: "notes",
        type: "textarea",
        label: "Tell me more",
        showWhen: [{ fieldId: "goal", equals: "other" }],
      },
    ];

    const fieldState = buildInitialFormState(fields);
    expect(getVisibleFormFields(fields, fieldState).map((field) => field.id)).toEqual(["goal"]);

    fieldState.goal = "other";
    expect(getVisibleFormFields(fields, fieldState).map((field) => field.id)).toEqual([
      "goal",
      "notes",
    ]);
  });
});