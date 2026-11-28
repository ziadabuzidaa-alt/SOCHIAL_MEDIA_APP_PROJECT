import { NextFunction, Request, Response } from "express";
import { RoleEnum } from "../common/enums";
import { ForBiddenRequestException, IUser, MapGraphQLError } from "../common";
import { HydratedDocument } from "mongoose";

export const authorization = (accessRoles: RoleEnum[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!accessRoles.includes(req.user?.role as RoleEnum)) {
      throw new ForBiddenRequestException("Not authorized account");
    }
    return next();
  };
};
export const gqlAuthorization = (
  accessRoles: RoleEnum[],
  user: HydratedDocument<IUser>,
) => {
  if (!accessRoles.includes(user?.role as RoleEnum)) {
    throw MapGraphQLError(
      new ForBiddenRequestException("Not authorized account"),
    );
  }
  return true;
};
