import { Router } from "express";
import { authentication } from "../../middleware/authentication.middleware.js";
import { validation } from "../../middleware/validation.middleware.js";
import { successResponse } from "../../common/utils/success.response.js";
import * as validators from "./question.validation.js";
import { answerQuestion, createQuestion, deleteQuestion, getPublicQuestion, getQuestionAnswers, listMyQuestions, updateQuestion } from "./question.service.js";

const router = Router();

router.get("/:questionId", validation(validators.questionParams), async (req, res) => {
    const data = await getPublicQuestion(req.validate.params);
    return successResponse({ res, data });
});
router.post("/", authentication(), validation(validators.createQuestion), async (req, res) => {
    const data = await createQuestion(req.validate.body, req.user);
    return successResponse({ res, data, status: 201 });
});
router.get("/", authentication(), validation(validators.listQuestions), async (req, res) => {
    const data = await listMyQuestions(req.validate.query, req.user);
    return successResponse({ res, data });
});
router.post("/:questionId/answers", validation(validators.answerQuestion), async (req, res) => {
    const data = await answerQuestion(req.validate.params, req.validate.body);
    return successResponse({ res, data, status: 201 });
});
router.get("/:questionId/answers", authentication(), validation(validators.questionAnswers), async (req, res) => {
    const data = await getQuestionAnswers(req.validate.params, req.validate.query, req.user);
    return successResponse({ res, data });
});
router.patch("/:questionId", authentication(), validation(validators.updateQuestion), async (req, res) => {
    const data = await updateQuestion(req.validate.params, req.validate.body, req.user);
    return successResponse({ res, data });
});
router.delete("/:questionId", authentication(), validation(validators.questionParams), async (req, res) => {
    const data = await deleteQuestion(req.validate.params, req.user);
    return successResponse({ res, data });
});

export default router;
