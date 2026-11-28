import { HydratedDocument } from "mongoose";
import { AvallibillityEnums } from "../enums";
import { IUser } from "../interfaces";

export const getAvalibality = (user: HydratedDocument<IUser>) => {
  return [
    { avalibillity: AvallibillityEnums.PUBLIC },
    { avalibillity: AvallibillityEnums.ONLYME, createdBy: user._id },
    {
      avalibillity: AvallibillityEnums.FRIENDS,
      createdBy: { $in: [user._id, ...(user.FRIENDS || [])] },
    },
    { tags: { $in: [user._id] } },
  ];
};
