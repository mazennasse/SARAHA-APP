import { badRequestException, conflictException, notFoundException } from "../../common/exceptions/index.js";
import * as messageRepo from "../../common/repository/message.repository.js";
import * as userRepo from "../../common/repository/user.repository.js";
import { analyzeMessageContent, isPositiveFeedback } from "../../common/services/content-moderation.service.js";

const publicMessageProjection = (message) => {
    const data = message.toObject ? message.toObject() : { ...message };
    delete data.senderId;
    delete data.moderation;
    return data;
};

export const createMessage = async ({ content, receiverId }, files = [], sender = undefined) => {
    const receiver = await userRepo.findById({ id: receiverId });
    if (!receiver) throw notFoundException("receiver account was not found");
    if (sender && String(sender._id) === String(receiver._id)) throw badRequestException("you cannot send a message to yourself");

    const settings = receiver.messagingSettings ?? {};
    if (!sender && settings.allowAnonymousMessages === false) throw conflictException("this user is not accepting anonymous messages");
    if (sender && settings.allowRegisteredMessages === false) throw conflictException("this user is not accepting messages from registered users");
    if (sender && receiver.blockedUserIds?.some((id) => String(id) === String(sender._id))) throw conflictException("messages from this account are not accepted");

    const moderation = analyzeMessageContent(content ?? "");
    if (!moderation.isAllowed) throw badRequestException("message was blocked by the content safety filter");
    if (settings.positiveFeedbackOnly && content && !isPositiveFeedback(content)) throw badRequestException("this user currently accepts positive feedback only");

    const message = await messageRepo.createOne({ data: {
        content,
        receiverId,
        attachments: files.map((file) => file.FinalPath),
        ...(sender ? { senderId: sender._id } : {}),
        moderation: { category: moderation.category, requiresReview: moderation.requiresReview }
    } });
    return publicMessageProjection(message);
};

export const getAllMessages = async ({ type, page, size, archived }, user) => {
    let filter = {};
    const options = { sort: { createdAt: -1 } };
    if (type === "0") {
        filter = { receiverId: user._id };
        options.select = "-senderId";
        if (archived === "true") {
            filter["receiverState.isArchived"] = true;
        } else {
            filter.$or = [
                { "receiverState.isArchived": false },
                { "receiverState.isArchived": { $exists: false } }
            ];
        }
    } else if (type === "1") {
        filter = { senderId: user._id };
    } else {
        filter = { $or: [{ senderId: user._id }, { receiverId: user._id }] };
        options.select = "-senderId";
    }
    return messageRepo.paginate({ filter, options, page, size });
};

export const deleteMessage = async ({ messageId }, user) => {
    const deletedMessage = await messageRepo.deleteOne({ filter: { _id: messageId, receiverId: user._id } });
    if (!deletedMessage.deletedCount) throw notFoundException("message not found");
    return { deleted: true };
};

export const getMessageById = async ({ messageId }, user) => {
    const message = await messageRepo.findOne({ filter: { _id: messageId, receiverId: user._id }, options: { select: "-senderId" } });
    if (!message) throw notFoundException("message not found");
    if (!message.receiverState?.readAt) {
        message.receiverState = { ...(message.receiverState?.toObject?.() ?? message.receiverState ?? {}), readAt: new Date() };
        await message.save();
    }
    return publicMessageProjection(message);
};

export const updateMessageInteraction = async ({ messageId }, input, user) => {
    const update = {};
    if (input.reaction !== undefined) update["receiverState.reaction"] = input.reaction;
    if (input.isArchived !== undefined) update["receiverState.isArchived"] = input.isArchived;
    if (input.isPinned !== undefined) update["receiverState.isPinned"] = input.isPinned;
    if (input.isRead !== undefined) update["receiverState.readAt"] = input.isRead ? new Date() : null;
    const message = await messageRepo.findOneAndUpdate({ filter: { _id: messageId, receiverId: user._id }, update: { $set: update }, options: { select: "-senderId" } });
    if (!message) throw notFoundException("message not found");
    return publicMessageProjection(message);
};

export const addPublicReply = async ({ messageId }, { content }, user) => {
    const receiver = await userRepo.findById({ id: user._id });
    if (receiver?.messagingSettings?.allowPublicReplies === false) throw conflictException("public replies are disabled in your messaging settings");
    const moderation = analyzeMessageContent(content);
    if (!moderation.isAllowed) throw badRequestException("reply was blocked by the content safety filter");
    const message = await messageRepo.findOneAndUpdate({
        filter: { _id: messageId, receiverId: user._id },
        update: { $set: { "publicReply.content": content, "publicReply.publishedAt": new Date() } },
        options: { select: "-senderId" }
    });
    if (!message) throw notFoundException("message not found");
    return publicMessageProjection(message);
};

export const setMessagePublicSharing = async ({ messageId }, isPubliclyShared, user) => {
    const message = await messageRepo.findOneAndUpdate({
        filter: { _id: messageId, receiverId: user._id },
        update: { $set: { isPubliclyShared, sharedAt: isPubliclyShared ? new Date() : null } },
        options: { select: "-senderId" }
    });
    if (!message) throw notFoundException("message not found");
    return publicMessageProjection(message);
};

export const getPubliclySharedMessages = async ({ userId, page = 1, size = 10 }) => {
    const owner = await userRepo.findById({ id: userId });
    if (!owner) throw notFoundException("user not found");
    return messageRepo.paginate({
        filter: { receiverId: userId, isPubliclyShared: true },
        options: { select: "content publicReply sharedAt createdAt", sort: { sharedAt: -1 } },
        page, size
    });
};
