import { QuestionAnswerModel } from "../../DB/models/question-answer.model.js";
import * as base from "./db.repository.js";

export const createOne = ({ data, options = {} }) => base.createOne({ model: QuestionAnswerModel, data, options });
export const paginate = ({ filter = {}, options = {}, page = 1, size = 10 }) => base.paginate({ model: QuestionAnswerModel, filter, options, page, size });
export const deleteMany = ({ filter = {}, options = {} }) => base.deleteMany({ model: QuestionAnswerModel, filter, options });
