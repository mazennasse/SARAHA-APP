import { QuestionModel } from "../../DB/models/question.model.js";
import * as base from "./db.repository.js";

export const createOne = ({ data, options = {} }) => base.createOne({ model: QuestionModel, data, options });
export const findOne = ({ filter = {}, options = {} }) => base.findOne({ model: QuestionModel, filter, options });
export const find = ({ filter = {}, options = {} }) => base.find({ model: QuestionModel, filter, options });
export const findOneAndUpdate = ({ filter = {}, update = {}, options = {} }) => base.findOneAndUpdate({ model: QuestionModel, filter, update, options });
export const findOneAndDelete = ({ filter = {}, options = {} }) => base.findOneAndDelete({ model: QuestionModel, filter, options });
export const paginate = ({ filter = {}, options = {}, page = 1, size = 10 }) => base.paginate({ model: QuestionModel, filter, options, page, size });
