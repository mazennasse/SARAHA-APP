import { Router } from "express";
import { successResponse } from "../../common/utils/success.response.js";
import { addPublicReply, createMessage, deleteMessage, getAllMessages, getMessageById, getPubliclySharedMessages, setMessagePublicSharing, updateMessageInteraction } from "./message.service.js";
import { uploadMiddleware } from "../../middleware/multer.middleware.js";
import { fileValidation, localFileUpload } from "../../common/utils/index.js";
import { validation } from "../../middleware/validation.middleware.js";
import * as validators from "./message.validation.js";
import { authentication, bearerauth } from "../../middleware/authentication.middleware.js";

const router = Router();
const messageFolderName = "message";

router.post("/", async (req, res, next) => {
    if (req.headers.authorization) await bearerauth({ req });
    next();
}, uploadMiddleware({
    multermiddleware: localFileUpload().array("attachments", 3),
    validation: fileValidation.image,
    customPath: messageFolderName,
    isrequired: false
}), validation(validators.createMessage), async (req, res) => {
    const data = await createMessage(req.validate.body, req.files, req.user);
    return successResponse({ res, data, status: 201 });
});

router.get("/public/:userId", validation(validators.publicMessages), async (req, res) => {
    const data = await getPubliclySharedMessages({ userId: req.validate.params.userId, ...req.validate.query });
    return successResponse({ res, data });
});

router.get("/", authentication(), validation(validators.allmessages), async (req, res) => {
    const data = await getAllMessages(req.validate.query, req.user);
    return successResponse({ res, data });
});

router.patch("/:messageId/interaction", authentication(), validation(validators.updateInteraction), async (req, res) => {
    const data = await updateMessageInteraction(req.validate.params, req.validate.body, req.user);
    return successResponse({ res, data });
});

router.post("/:messageId/reply", authentication(), validation(validators.publicReply), async (req, res) => {
    const data = await addPublicReply(req.validate.params, req.validate.body, req.user);
    return successResponse({ res, data });
});

router.patch("/:messageId/share", authentication(), validation(validators.shareMessage), async (req, res) => {
    const data = await setMessagePublicSharing(req.validate.params, req.validate.body.isPubliclyShared ?? true, req.user);
    return successResponse({ res, data });
});

router.delete("/:messageId", authentication(), validation(validators.deleteMessage), async (req, res) => {
    const data = await deleteMessage(req.validate.params, req.user);
    return successResponse({ res, data });
});

router.get("/:messageId", authentication(), validation(validators.messageById), async (req, res) => {
    const data = await getMessageById(req.validate.params, req.user);
    return successResponse({ res, data });
});

export default router;
