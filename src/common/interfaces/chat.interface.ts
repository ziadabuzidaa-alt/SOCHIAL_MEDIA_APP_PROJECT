import { Types } from "mongoose";
import { IReaction } from "./likes.interface";
import { ChatEnums } from "../enums/chat.enums";
import { IUser } from "./user.interface";

export interface IMessage {
  content: string;
  attachments: string[];
  likes?: IReaction[];
  tags: Types.ObjectId[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  deletedAt: Date;
  restoredAt: Date;
}
export interface IChat {
  type: ChatEnums;
  messages: IMessage[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  deletedAt: Date;
  restoredAt: Date;
  group: string;
  roomId: string;
  group_image: string;
  participants: Types.ObjectId[] | IUser;
}
