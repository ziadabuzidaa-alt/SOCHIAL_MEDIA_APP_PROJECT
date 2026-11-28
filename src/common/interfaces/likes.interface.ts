import { Types } from "mongoose";
import { ReactionEnum } from "../enums";

export interface IReaction {
  user: Types.ObjectId;
  type: ReactionEnum;
}
