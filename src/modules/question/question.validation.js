import { z } from "zod";
import { generalValidation } from "../../common/validation.js";

const questionId = (lang) => generalValidation.id(lang);

export const createQuestion = (lang) => z.object({
    body: z.strictObject({
        prompt: z.string().trim().min(3).max(300),
        type: z.enum(["open", "multiple_choice"]).default("open"),
        options: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
        expiresAt: z.coerce.date().optional(),
        responseLimit: z.coerce.number().int().min(1).max(10000).optional()
    })
}).superRefine(({ body }, ctx) => {
    if (body.type === "multiple_choice" && (!body.options || body.options.length < 2)) {
        ctx.addIssue({ code: "custom", path: ["options"], message: "Multiple-choice questions require at least two options" });
    }
    if (body.type === "open" && body.options?.length) {
        ctx.addIssue({ code: "custom", path: ["options"], message: "Open questions cannot contain options" });
    }
    if (body.expiresAt && body.expiresAt <= new Date()) {
        ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "Expiration must be in the future" });
    }
});

export const listQuestions = () => z.object({
    query: z.strictObject({ page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(1).max(50).default(10) })
});

export const questionParams = (lang) => z.object({ params: z.strictObject({ questionId: questionId(lang) }) });

export const answerQuestion = (lang) => z.object({
    params: z.strictObject({ questionId: questionId(lang) }),
    body: z.strictObject({ content: z.string().trim().max(2000).optional(), selectedOption: z.string().trim().max(120).optional() })
}).superRefine(({ body }, ctx) => {
    if (!body.content && !body.selectedOption) ctx.addIssue({ code: "custom", path: ["content"], message: "An answer is required" });
});

export const updateQuestion = (lang) => z.object({
    params: z.strictObject({ questionId: questionId(lang) }),
    body: z.strictObject({ isActive: z.boolean().optional(), prompt: z.string().trim().min(3).max(300).optional(), expiresAt: z.union([z.null(), z.coerce.date()]).optional() }).refine((body) => Object.keys(body).length > 0, { message: "at least one field is required" })
});

export const questionAnswers = (lang) => z.object({
    params: z.strictObject({ questionId: questionId(lang) }),
    query: z.strictObject({ page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(1).max(50).default(10) })
});
