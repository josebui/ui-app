import { z } from "zod";

export const nonEmptyStringSchema = z.string().trim().min(1);

export const formOptionSchema = z.object({
  id: nonEmptyStringSchema,
  label: nonEmptyStringSchema,
  description: z.string().trim().optional(),
});

export const formFieldVisibilityRuleSchema = z.object({
  fieldId: nonEmptyStringSchema,
  equals: z.union([z.string(), z.number()]).optional(),
  includes: z.string().optional(),
});

export const formFieldSchema = z.object({
  id: nonEmptyStringSchema,
  type: z.enum(["select", "radio", "checkbox-group", "textarea", "text", "range"]),
  label: nonEmptyStringSchema,
  description: z.string().trim().optional(),
  placeholder: z.string().trim().optional(),
  required: z.boolean().optional(),
  options: z.array(formOptionSchema).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  value: z.union([z.string(), z.number(), z.array(z.string())]).optional(),
  showWhen: z
    .array(formFieldVisibilityRuleSchema)
    .optional()
    .describe(
      "Optional conditional visibility rules. A field is shown when any rule matches the current widget state. Use equals for radio/select/text/range values and includes for checkbox-group selections.",
    ),
});

export const surfaceAppearanceSchema = z.object({
  theme: z.enum(["dark", "light"]).optional(),
  density: z.enum(["compact", "comfortable"]).optional(),
  chrome: z.enum(["minimal", "comfortable"]).optional(),
});

export const mermaidColorSchema = z.object({
  bg: z.string().trim().optional(),
  fg: z.string().trim().optional(),
  line: z.string().trim().optional(),
  accent: z.string().trim().optional(),
  muted: z.string().trim().optional(),
  surface: z.string().trim().optional(),
  border: z.string().trim().optional(),
});

export const submitValueSchema = z.union([z.string(), z.number(), z.array(z.string())]);