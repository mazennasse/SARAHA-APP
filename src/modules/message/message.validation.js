import { z } from "zod";
import { generalValidation } from "../../common/validation.js";

export const createMessage = (lang) => z.object({
    body: z.strictObject({
        content: z.string().trim().min(2).max(5000).optional(),
        receiverId: generalValidation.id(lang)
    }),
    files: z.array(generalValidation.files(lang)).max(3).optional()
}).superRefine((data, ctx) => {
    if (!data.body.content && !data.files?.length) ctx.addIssue({ code: "custom", path: ["content"], message: "message content or attachment is required" });
});

export const allmessages = () => z.object({
    query: z.strictObject({
        type: z.enum(["0", "1", "2"]).default("0"),
        page: z.coerce.number().int().min(1).default(1),
        size: z.coerce.number().int().min(1).max(50).default(10),
        archived: z.enum(["true", "false"]).optional()
    })
});

export const deleteMessage = (lang) => z.object({ params: z.strictObject({ messageId: generalValidation.id(lang) }) });
export const messageById = deleteMessage;

export const updateInteraction = (lang) => z.object({
    params: z.strictObject({ messageId: generalValidation.id(lang) }),
    body: z.strictObject({
        reaction: z.enum(["like", "love", "laugh", "support", "insightful"]).nullable().optional(),
        isArchived: z.boolean().optional(),
        isPinned: z.boolean().optional(),
        isRead: z.boolean().optional()
    }).refine((body) => Object.keys(body).length > 0, { message: "at least one interaction field is required" })
});

export const publicReply = (lang) => z.object({
    params: z.strictObject({ messageId: generalValidation.id(lang) }),
    body: z.strictObject({ content: z.string().trim().min(1).max(1000) })
});

export const shareMessage = (lang) => z.object({
    params: z.strictObject({ messageId: generalValidation.id(lang) }),
    body: z.strictObject({ isPubliclyShared: z.boolean().optional() }).default({})
});

export const publicMessages = (lang) => z.object({
    params: z.strictObject({ userId: generalValidation.id(lang) }),
    query: z.strictObject({ page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(1).max(50).default(10) })
});
