import { Types } from "mongoose";
import { AvallibillityEnums } from "../enums/post.enums";
import { IReaction } from "./likes.interface";

export interface ISTORY {
  folderID: string;
  content?: string;
  attachments: string[];
  avalibillity: AvallibillityEnums;
  likes?: IReaction[];
  tags: Types.ObjectId[];
  expiresAt: Date;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  deletedAt: Date;
  restoredAt: Date;
}
