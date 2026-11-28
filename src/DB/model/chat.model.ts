import mongoose, { Types } from "mongoose";
import { ChatEnums } from "../../common/enums/chat.enums";
import { IChat, IMessage } from "../../common/interfaces/chat.interface";
import { ReactionEnum } from "../../common";
const MessageSchema = new mongoose.Schema<IMessage>({
  content: { type: String },
  attachments: { type: [String] },
  likes: [
    {
      user: { type: Types.ObjectId, ref: "User", required: true },
      type: {
        type: Number,
        enum: Object.values(ReactionEnum).filter((v) => typeof v === "number"),
        required: true,
      },
      _id: false,
    },
  ],
  tags: [{ type: Types.ObjectId, ref: "User" }],
  createdBy: Types.ObjectId,
  createdAt: Date,
  deletedAt: Date,
  restoredAt: Date,
});

const chatSchema = new mongoose.Schema<IChat>(
  {
    participants: [{ type: Types.ObjectId, ref: "User", required: true }],
    type: {
      type: String,
      enum: Object.values(ChatEnums),
      default: ChatEnums.ovo,
    },
    group: {
      type: String,
      required: function (this: IChat) {
        return this.type === ChatEnums.ovm;
      },
    },
    roomId: {
      type: String,
      index: true,
      required: function (this: IChat) {
        return this.type === ChatEnums.ovm;
      },
    },
    group_image: { type: String },
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date },
    restoredAt: { type: Date },
    messages: { type: [MessageSchema], default: [] },
  },
  {
    timestamps: true,
    collection: "CHATS",
    optimisticConcurrency: true,
    autoIndex: true,
  },
);

export const chatModel =
  mongoose.models.Chat || mongoose.model<IChat>("Chat", chatSchema);
