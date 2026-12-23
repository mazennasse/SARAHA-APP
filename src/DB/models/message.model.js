import mongoose from "mongoose";

const MessageSchema=new mongoose.Schema({
    content:{
        type:String,
        minLength:2,
        maxLength:5000,
        required:function(){
            return this.attachments?.length>0 ? false:true 
        }
    
    },
    attachments:[String],
    senderId:{type:mongoose.Types.ObjectId,ref:"User"},
    receiverId:{type:mongoose.Types.ObjectId,ref:"User",required:true},
    receiverState: {
        reaction: { type: String, enum: ["like", "love", "laugh", "support", "insightful"], default: null },
        isArchived: { type: Boolean, default: false },
        isPinned: { type: Boolean, default: false },
        readAt: { type: Date, default: null }
    },
    publicReply: {
        content: { type: String, maxlength: 1000, default: null },
        publishedAt: { type: Date, default: null }
    },
    isPubliclyShared: { type: Boolean, default: false },
    sharedAt: { type: Date, default: null },
    moderation: {
        category: { type: String, enum: ["safe", "potential_harassment", "potential_spam"], default: "safe" },
        requiresReview: { type: Boolean, default: false }
    },
       
   

   

},{
    timestamps:true,
    strict:true,
    strictQuery:true,
    validateBeforeSave:true,
    autoIndex:true,
    toJSON:{
        virtuals:true
    },
    toObject:{
        virtuals:true
    },
    
    
})

MessageSchema.index({ receiverId: 1, createdAt: -1 });
MessageSchema.index({ receiverId: 1, "receiverState.isArchived": 1, createdAt: -1 });

export const MessageModel=mongoose.models.message || mongoose.model("message",MessageSchema)