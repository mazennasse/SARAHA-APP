import mongoose from "mongoose";

const QuestionSchema = new mongoose.Schema({
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    prompt: { type: String, required: true, trim: true, minlength: 3, maxlength: 300 },
    type: { type: String, enum: ["open", "multiple_choice"], default: "open", required: true },
    options: [{ type: String, trim: true, maxlength: 120 }],
    isActive: { type: Boolean, default: true, index: true },
    expiresAt: { type: Date, default: null },
    responseLimit: { type: Number, min: 1, max: 10000, default: 1000 },
    responseCount: { type: Number, min: 0, default: 0 }
}, { timestamps: true, versionKey: false });

QuestionSchema.index({ ownerId:  1, createdAt: -1 });

export const QuestionModel = mongoose.models.Question || mongoose.model("Question", QuestionSchema);
