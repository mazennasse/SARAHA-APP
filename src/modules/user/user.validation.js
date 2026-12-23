import { z } from "zod";

export const updateMessagingSettings = () => z.object({
    body: z.strictObject({
        allowAnonymousMessages: z.boolean().optional(),
        allowRegisteredMessages: z.boolean().optional(),
        allowPublicReplies: z.boolean().optional(),
        positiveFeedbackOnly: z.boolean().optional()
    }).refine((settings) => Object.keys(settings).length > 0, { message: "at least one setting is required" })
});
