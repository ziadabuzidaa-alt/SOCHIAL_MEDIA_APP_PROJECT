import { NextFunction, Request, Response } from "express";
import { TokenTypeEnum } from "../common/enums/token.enums";
import { tokenService, UnUthorizedRequestException } from "../common";

export const authentication = (
  tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const tokenServices = new tokenService();

    const [key, credential] = req.headers?.authorization?.split(" ") || [];
    console.log({ key, credential });
    if (!key || !credential) {
      throw new UnUthorizedRequestException("Missing authorization");
    }
    switch (key) {
      case "Basic":
        break;
      default:
        const { decoded, user } = await tokenServices.decodeToken({
          token: credential,
          tokenType,
        });
        req.user = user;
        req.decoded = decoded;
        break;
    }
    next();
  };
};
