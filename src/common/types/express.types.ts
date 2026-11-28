import { HydratedDocument } from "mongoose";
import { IUser } from "../interfaces";
import { JwtPayload } from "jsonwebtoken";
import { Socket } from "socket.io";

declare module "express-serve-static-core" {
  interface Request {
    user: HydratedDocument<IUser>;
    decoded: JwtPayload;
  }
}

export interface IAuathUser {
  user: HydratedDocument<IUser>;
  decoded: JwtPayload;
}
export interface IAuthSoket extends Socket {
  data: IAuathUser;
}
