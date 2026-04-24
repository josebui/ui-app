import { describe, expect, it, vi } from "vitest";
import type { FormPayload } from "../../domain/form/contract.js";
import { buildInitialFormState } from "../../domain/form/state.js";
import { submitFormResponse } from "./submit.js";

function createFormPayload(): FormPayload {
  return {
    widgetId: "review-form",
    title: "Quick Review",
    submitLabel: "Submit",
    fields: [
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
      {
        id: "notes",
        type: "textarea",
        label: "Notes",
      },
    ],
  };
}

describe("submitFormResponse", () => {
  it("stops when the submit tool returns an error", async () => {
    const formPayload = createFormPayload();
    const fieldState = buildInitialFormState(formPayload.fields ?? []);
    fieldState.goal = "polish";

    const callServerTool = vi.fn().mockResolvedValue({
      isError: true,
      content: [{ text: "Server submit failed." }],
    });
    const sendMessage = vi.fn();

    const result = await submitFormResponse(
      { callServerTool, sendMessage },
      formPayload,
      fieldState,
    );

    expect(result).toEqual({
      kind: "tool-error",
      statusMessage: "Server submit failed.",
      submitted: false,
    });
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("falls back to a generated next-turn message when the server omits one", async () => {
    const formPayload = createFormPayload();
    const fieldState = buildInitialFormState(formPayload.fields ?? []);
    fieldState.goal = "workflow";
    fieldState.notes = "Need a workflow demo";

    const callServerTool = vi.fn().mockResolvedValue({
      structuredContent: {
        widgetId: "review-form",
      },
    });
    const sendMessage = vi.fn().mockResolvedValue({ isError: false });

    const result = await submitFormResponse(
      { callServerTool, sendMessage },
      formPayload,
      fieldState,
    );

    expect(result).toEqual({
      kind: "success",
      statusMessage: "Submitted. Starting the next step.",
      submitted: true,
    });
    expect(sendMessage).toHaveBeenCalledWith({
      role: "user",
      content: [
        {
          type: "text",
          text: expect.stringContaining("- Goal: workflow"),
        },
      ],
    });
  });

  it("returns a message error when the host rejects the next turn", async () => {
    const formPayload = createFormPayload();
    const fieldState = buildInitialFormState(formPayload.fields ?? []);
    fieldState.goal = "workflow";

    const callServerTool = vi.fn().mockResolvedValue({
      structuredContent: {
        nextTurnMessage: "Continue from this form submission.",
      },
    });
    const sendMessage = vi.fn().mockResolvedValue({ isError: true });

    const result = await submitFormResponse(
      { callServerTool, sendMessage },
      formPayload,
      fieldState,
    );

    expect(result).toEqual({
      kind: "message-error",
      statusMessage:
        "Submitted. The next step did not start automatically, so continue from chat instead of resubmitting.",
      submitted: true,
    });
  });

  it("locks the form when sending the next turn throws after submission", async () => {
    const formPayload = createFormPayload();
    const fieldState = buildInitialFormState(formPayload.fields ?? []);
    fieldState.goal = "workflow";

    const callServerTool = vi.fn().mockResolvedValue({
      structuredContent: {
        nextTurnMessage: "Continue from this form submission.",
      },
    });
    const sendMessage = vi.fn().mockRejectedValue(new Error("Host unavailable"));

    const result = await submitFormResponse(
      { callServerTool, sendMessage },
      formPayload,
      fieldState,
    );

    expect(result).toEqual({
      kind: "message-error",
      statusMessage:
        "Submitted. The next step did not start automatically, so continue from chat instead of resubmitting.",
      submitted: true,
    });
  });
});