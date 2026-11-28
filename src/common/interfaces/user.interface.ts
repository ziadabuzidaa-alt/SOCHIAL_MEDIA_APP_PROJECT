import { Types } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../enums";
export interface IUser {
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  gallery?: string[];
  password: string;
  phone?: string;
  FRIENDS: Types.ObjectId[];
  slug?: string;
  profilePicture?: string;
  profileCoverPicture?: string[];
  changeCredientialsTime?: Date;
  DOB?: Date;
  gender?: GenderEnum;
  role?: RoleEnum;
  provider?: ProviderEnum;
  confirmEmail?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  restoredAt?: Date;
}
