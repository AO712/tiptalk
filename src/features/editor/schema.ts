import { z } from "zod";

import type { TipKind } from "@/features/tips/types";

export const TITLE_MIN = 3;
export const TITLE_MAX = 80;
export const BODY_MIN = 10;
export const TIP_BODY_MAX = 500;
export const GUIDE_BODY_MAX = 600;
export const STEP_MIN = 3;
export const STEP_MAX = 280;
export const STEPS_MIN = 1;
export const STEPS_MAX = 20;

/**
 * The editor's values. Steps stay in the form for both kinds so switching
 * Tip → Guide → Tip does not throw away writing; only a Guide submits them.
 */
export type EditorValues = {
  kind: TipKind;
  title: string;
  categoryId: string;
  body: string;
  steps: { body: string }[];
};

/** What the data layer writes: trimmed, with ordered Step bodies. */
export type EditorPayload = {
  kind: TipKind;
  title: string;
  categoryId: string;
  body: string;
  steps: string[];
};

export const emptyEditorValues: EditorValues = {
  kind: "tip",
  title: "",
  categoryId: "",
  body: "",
  steps: [],
};

function lengthOf(value: string) {
  return value.trim().length;
}

/**
 * One schema for both kinds; `superRefine` applies the Guide-only rules so the
 * inline message matches the kind the author is actually writing.
 */
export const editorSchema = z
  .object({
    kind: z.enum(["tip", "guide"]),
    title: z.string(),
    categoryId: z.string(),
    body: z.string(),
    steps: z.array(z.object({ body: z.string() })),
  })
  .superRefine((values, ctx) => {
    const titleLength = lengthOf(values.title);

    if (titleLength < TITLE_MIN) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: `A title needs at least ${TITLE_MIN} characters.`,
      });
    } else if (titleLength > TITLE_MAX) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: `A title can be at most ${TITLE_MAX} characters.`,
      });
    }

    if (!values.categoryId) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryId"],
        message: "Choose a category.",
      });
    }

    const bodyLength = lengthOf(values.body);
    const bodyMax = values.kind === "guide" ? GUIDE_BODY_MAX : TIP_BODY_MAX;

    if (bodyLength < BODY_MIN) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: `Add at least ${BODY_MIN} characters.`,
      });
    } else if (bodyLength > bodyMax) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message:
          values.kind === "guide"
            ? `A guide intro can be at most ${GUIDE_BODY_MAX} characters.`
            : `A tip can be at most ${TIP_BODY_MAX} characters.`,
      });
    }

    if (values.kind !== "guide") return;

    if (values.steps.length < STEPS_MIN) {
      ctx.addIssue({
        code: "custom",
        path: ["steps"],
        message: `A guide needs at least one step.`,
      });
    } else if (values.steps.length > STEPS_MAX) {
      ctx.addIssue({
        code: "custom",
        path: ["steps"],
        message: `A guide can have at most ${STEPS_MAX} steps.`,
      });
    }

    values.steps.forEach((step, index) => {
      const stepLength = lengthOf(step.body);

      if (stepLength < STEP_MIN) {
        ctx.addIssue({
          code: "custom",
          path: ["steps", index, "body"],
          message: `A step needs at least ${STEP_MIN} characters.`,
        });
      } else if (stepLength > STEP_MAX) {
        ctx.addIssue({
          code: "custom",
          path: ["steps", index, "body"],
          message: `A step can be at most ${STEP_MAX} characters.`,
        });
      }
    });
  });

/** Trim what gets written; a Tip never carries Steps. */
export function toPayload(values: EditorValues): EditorPayload {
  return {
    kind: values.kind,
    title: values.title.trim(),
    categoryId: values.categoryId,
    body: values.body.trim(),
    steps: values.kind === "guide" ? values.steps.map((step) => step.body.trim()) : [],
  };
}
