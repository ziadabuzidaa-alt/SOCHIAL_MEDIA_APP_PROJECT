import { JwtPayload, SignOptions } from "jsonwebtoken";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  ACCESS_TOKEN_SECRET_KEY,
  REFRESH_TOKEN_EXPIRES_IN,
  SYSTEM_ACCESS_TOKEN_SECRET_KEY,
  SYSTEM_REFRESH_TOKEN_SECRET_KEY,
} from "../../config/config";
import jwt from "jsonwebtoken";
import { RoleEnum } from "../enums";
import { TokenTypeEnum } from "../enums/token.enums";
import {
  BadRequestException,
  NotFoundRequestException,
  UnUthorizedRequestException,
} from "../exceptions";
import { UserRepository } from "../../DB/repository";
import { RedisService } from "./redis.services";
import { HydratedDocument, Types } from "mongoose";
import { IUser } from "../interfaces";
import { randomUUID } from "node:crypto";
import { ILoginResponse } from "../../modules/auth/auth.entity";
type SignaturesType = { accessSignature: string; refreshSignature: string };
export class tokenService {
  private readonly userRepository: UserRepository;
  private readonly redis: RedisService;
  constructor() {
    this.userRepository = new UserRepository();
    this.redis = new RedisService();
  }
  sign = async ({
    payload,
    secret = ACCESS_TOKEN_SECRET_KEY,
    options,
  }: {
    payload: object;
    secret?: string;
    options?: SignOptions;
  }): Promise<string> => {
    return jwt.sign(payload, secret, options);
  };

  verify = async ({
    token,
    secret = ACCESS_TOKEN_SECRET_KEY,
    options,
  }: {
    token: string;
    secret?: string;
    options?: SignOptions;
  }): Promise<JwtPayload> => {
    return jwt.verify(token, secret) as JwtPayload;
  };
  detectSignatureLevel = async (role: RoleEnum): Promise<SignaturesType> => {
    let signatures: SignaturesType;
    switch (role) {
      case RoleEnum.ADMIN:
        signatures = {
          accessSignature: SYSTEM_ACCESS_TOKEN_SECRET_KEY,
          refreshSignature: SYSTEM_REFRESH_TOKEN_SECRET_KEY,
        };
        break;
      default:
        signatures = {
          accessSignature: ACCESS_TOKEN_SECRET_KEY,
          refreshSignature: ACCESS_TOKEN_SECRET_KEY,
        };
        break;
    }
    return signatures;
  };
  getSignature = async (
    tokenType = TokenTypeEnum.ACCESS,
    signatureLevel: RoleEnum,
  ): Promise<string> => {
    const signatures = await this.detectSignatureLevel(signatureLevel);
    let signature;
    switch (tokenType) {
      case TokenTypeEnum.REFRESH:
        signature = signatures.refreshSignature;
        break;
      default:
        signature = signatures.accessSignature;
        break;
    }
    return signature;
  };
  decodeToken = async ({
    token,
    tokenType = TokenTypeEnum.ACCESS,
  }: {
    token: string;
    tokenType: TokenTypeEnum;
  }): Promise<{ user: HydratedDocument<IUser>; decoded: JwtPayload }> => {
    const decoded = jwt.decode(token) as JwtPayload;
    console.log({ decoded });
    if (!decoded?.aud?.length) {
      throw new BadRequestException("Missing token audience");
    }

    const [tokenApproach, signatureLevel] = decoded.aud;
    console.log({ tokenApproach, signatureLevel });
    if (tokenApproach == undefined || signatureLevel == undefined) {
      throw new BadRequestException(`Missing token audience`);
    }
    if (tokenType != (tokenApproach as unknown as TokenTypeEnum)) {
      throw new BadRequestException(
        `Invalid token approach only ${tokenType} allowed for this endpoint`,
      );
    }

    if (
      decoded.jti &&
      (await this.redis.get(
        this.redis.revokeTokenKey({
          userId: decoded.sub as string,
          jti: decoded.jti,
        }),
      ))
    ) {
      throw new UnUthorizedRequestException("Invalid login session");
    }
    console.log(decoded.jti);
    const secret = await this.getSignature(
      tokenApproach as unknown as TokenTypeEnum,
      signatureLevel as unknown as RoleEnum,
    );
    console.log({ secret });
    const verifiedData = await this.verify({ token, secret });
    if (!verifiedData?.sub) {
      throw new BadRequestException("Invalid token payload");
    }

    const user = await this.userRepository.findOne({
      filter: {
        _id: verifiedData.sub,
      },
    });
    if (!user) {
      throw new NotFoundRequestException("Not register account");
    }

    if (
      user.changeCredientialsTime &&
      user.changeCredientialsTime?.getTime() >=
        ((decoded.iat as number) || 0) * 1000
    ) {
      throw new UnUthorizedRequestException("Invalid login session");
    }

    return { user, decoded };
  };
  createLoginCredentials = async (
    user: HydratedDocument<IUser>,
    issuer: string,
  ): Promise<ILoginResponse> => {
    const { accessSignature, refreshSignature } =
      await this.detectSignatureLevel(user.role as RoleEnum);

    const jwtid = randomUUID();

    const access_token = await this.sign({
      payload: { sub: user._id },
      secret: accessSignature,
      options: {
        issuer,
        audience: [
          TokenTypeEnum.ACCESS as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: ACCESS_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    const refresh_token = await this.sign({
      payload: { sub: user._id },
      secret: refreshSignature,
      options: {
        issuer,
        audience: [
          TokenTypeEnum.REFRESH as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: REFRESH_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    return { access_token, refresh_token };
  };
  createRevokeToken = async ({
    userId,
    jti,
    ttl,
  }: {
    userId: Types.ObjectId | string;
    jti: string;
    ttl: number;
  }): Promise<void> => {
    await this.redis.set({
      key: this.redis.revokeTokenKey({ userId, jti }),
      value: jti,
      ttl,
    });
  };
}
export const tokenServ = new tokenService();
