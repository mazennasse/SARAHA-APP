import { badRequestException, conflictException, notFoundException } from "../../common/exceptions/index.js";
import * as questionRepo from "../../common/repository/question.repository.js";
import * as answerRepo from "../../common/repository/question-answer.repository.js";
import { analyzeMessageContent } from "../../common/services/content-moderation.service.js";

const isExpired = (question) => question.expiresAt && question.expiresAt.getTime() <= Date.now();

export const createQuestion = async (input, user) => questionRepo.createOne({ data: { ...input, ownerId: user._id } });

export const getPublicQuestion = async ({ questionId }) => {
    const question = await questionRepo.findOne({ filter: { _id: questionId, isActive: true } });
    if (!question || isExpired(question)) throw notFoundException("question not found or expired");
    return { id: question._id, prompt: question.prompt, type: question.type, options: question.options, expiresAt: question.expiresAt, isAcceptingAnswers: question.responseCount < question.responseLimit };
};

export const listMyQuestions = async ({ page, size }, user) => questionRepo.paginate({
    filter: { ownerId: user._id }, options: { sort: { createdAt: -1 } }, page, size
});

export const updateQuestion = async ({ questionId }, input, user) => {
    const question = await questionRepo.findOneAndUpdate({
        filter: { _id: questionId, ownerId: user._id }, update: input
    });
    if (!question) throw notFoundException("question not found");
    return question;
};

export const deleteQuestion = async ({ questionId }, user) => {
    const question = await questionRepo.findOneAndDelete({ filter: { _id: questionId, ownerId: user._id } });
    if (!question) throw notFoundException("question not found");
    await answerRepo.deleteMany({ filter: { questionId: question._id } });
    return { deleted: true };
};

export const answerQuestion = async ({ questionId }, answer) => {
    const question = await questionRepo.findOne({ filter: { _id: questionId, isActive: true } });
    if (!question) throw notFoundException("question not found or closed");
    if (isExpired(question)) throw conflictException("this question has expired");
    if (question.type === "open" && !answer.content) throw badRequestException("text answer is required");
    if (question.type === "multiple_choice" && !question.options.includes(answer.selectedOption)) throw badRequestException("select one of the available options");
    if (question.type === "open" && answer.selectedOption) throw badRequestException("this question accepts text answers only");
    if (question.type === "multiple_choice" && answer.content) throw badRequestException("this question accepts one of the listed options only");

    // Atomic counter update prevents responses from exceeding the configured limit.
    const reservedQuestion = await questionRepo.findOneAndUpdate({
        filter: { _id: question._id, isActive: true, responseCount: { $lt: question.responseLimit }, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
        update: { $inc: { responseCount: 1 } }
    });
    if (!reservedQuestion) throw conflictException("this question is closed, expired, or has reached its response limit");

    try {
        const moderation = analyzeMessageContent(answer.content ?? answer.selectedOption ?? "");
        if (!moderation.isAllowed) throw badRequestException("answer was blocked by the content safety filter");
        const savedAnswer = await answerRepo.createOne({ data: { questionId: question._id, ...answer } });
        return { id: savedAnswer._id, createdAt: savedAnswer.createdAt, message: "answer submitted anonymously" };
    } catch (error) {
        await questionRepo.findOneAndUpdate({ filter: { _id: question._id, responseCount: { $gt: 0 } }, update: { $inc: { responseCount: -1 } } });
        throw error;
    }
};

export const getQuestionAnswers = async ({ questionId }, { page, size }, user) => {
    const question = await questionRepo.findOne({ filter: { _id: questionId, ownerId: user._id } });
    if (!question) throw notFoundException("question not found");
    return answerRepo.paginate({ filter: { questionId }, options: { sort: { createdAt: -1 } }, page, size });
};
