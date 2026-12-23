import mongoose from "mongoose";

const QuestionAnswerSchema = new mongoose.Schema({
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true, index: true },
    content: { type: String, trim: true, maxlength: 2000, default: "" },
    selectedOption: { type: String, trim: true, maxlength: 120, default: null }
}, { timestamps: true, versionKey: false });

QuestionAnswerSchema.index({ questionId: 1, createdAt: -1 });

export const QuestionAnswerModel = mongoose.models.QuestionAnswer || mongoose.model("QuestionAnswer", QuestionAnswerSchema);
