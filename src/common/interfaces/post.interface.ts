import { Types } from "mongoose";
import { AvallibillityEnums } from "../enums/post.enums";
import { IReaction } from "./likes.interface";

export interface IPost {
  folderID: string;
  content?: string;
  attachments: string[];
  avalibillity: AvallibillityEnums;
  likes?: IReaction[];
  tags: Types.ObjectId[];
  postId: Types.ObjectId;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  deletedAt: Date;
  restoredAt: Date;
  group_image: string;
}
