import { HydratedDocument, Types } from "mongoose";
import {
  ConflictRequestException,
  IChat,
  IUser,
  LogoutEnum,
  NotFoundRequestException,
  RedisService,
  s3Services,
  tokenService,
} from "../../common";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
} from "../../config/config";
import { chatRepository, UserRepository } from "../../DB/repository";
import { StorageEnum, UploadEnums } from "../../common/enums/storage.enums";
import { ChatEnums } from "../../common/enums/chat.enums";
export class UserService {
  private readonly redis: RedisService;
  private chat: chatRepository;
  private readonly token: tokenService;
  private readonly userREPOSITORY: UserRepository;
  private readonly s3: s3Services;
  constructor() {
    this.redis = new RedisService();
    this.token = new tokenService();
    this.userREPOSITORY = new UserRepository();
    this.s3 = new s3Services();
    this.chat = new chatRepository();
  }
  public async profile(
    user: HydratedDocument<IUser>,
  ): Promise<{ user: IUser; groups: IChat[] }> {
    const data = await this.userREPOSITORY.findOne({
      filter: { _id: user._id },
      options: {
        populate: [
          {
            path: "FRIENDS",
            select: "_id username firstName lastName profilePicture",
          },
        ],
        lean: false,
      },
    });
    if (!data) {
      throw new NotFoundRequestException("User not found");
    }

    const groups = await this.chat.find({
      filter: {
        participants: user._id,
        type: ChatEnums.ovm,
      },
      projection: { messages: 0 },
    });

    return {
      user: data.toJSON(),
      groups: groups.map((g) => g.toJSON() as IChat),
    };
  }
  public async profileImage(
    {
      user,
    }: {
      user: HydratedDocument<IUser>;
    },
    {
      ContentType,
      OriginalName,
    }: {
      ContentType: string;
      OriginalName: string;
    },
  ): Promise<{ user: IUser; url: string }> {
    const { url } = await this.s3.createPreSignedLink({
      path: `Users/${user._id.toString()}/Profile`,
      ContentType,
      OriginalName,
    });
    return { user, url };
  }
  public async profileCoverImages({
    files,
    user,
  }: {
    files: Express.Multer.File[];
    user: HydratedDocument<IUser>;
  }) {
    const oldPics = user.profileCoverPicture;
    const urls = await this.s3.UploadAssets({
      storageApproach: StorageEnum.DISK,
      UploadTypes: UploadEnums.LARGE,
      files,
      path: `Users/${user._id.toString()}/Profile/CocerImages`,
    });
    if (oldPics?.length) {
      await this.s3.deleteFiles({
        Keys: oldPics.map((ele) => {
          return { Key: ele };
        }),
      });
    }
    user.profileCoverPicture = urls;
    await user.save();
    return user.toJSON();
  }
  public async users() {
    const profiles = await this.userREPOSITORY.find({});
    console.log(profiles);
    return profiles;
  }
  async logout(
    { flag }: { flag: LogoutEnum },
    user: HydratedDocument<IUser>,
    {
      jti,
      iat,
      sub,
    }: { jti: string; iat: number; sub: string | Types.ObjectId },
  ): Promise<number> {
    let status = 200;
    switch (flag) {
      case LogoutEnum.ALL:
        user.changeCredientialsTime = new Date();
        await user.save();
        await this.redis.deleteKey(
          await this.redis.keys(this.redis.baseRevokeTokenKey(sub)),
        );
        break;
      default:
        await this.token.createRevokeToken({
          userId: sub,
          jti,
          ttl: iat + REFRESH_TOKEN_EXPIRES_IN,
        });
        status = 201;
        break;
    }
    return status;
  }
  async rotateToken(
    user: HydratedDocument<IUser>,
    {
      jti,
      iat,
      sub,
    }: { jti: string; iat: number; sub: string | Types.ObjectId },
    issuer: string,
  ) {
    if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + 30000) {
      throw new ConflictRequestException("Current access token still valid");
    }
    await this.token.createRevokeToken({
      userId: sub,
      jti,
      ttl: iat + REFRESH_TOKEN_EXPIRES_IN,
    });
    return await this.token.createLoginCredentials(user, issuer);
  }
  async deleteProfile(user: HydratedDocument<IUser>) {
    const account = await this.userREPOSITORY.deleteOne({
      filter: { _id: user._id, force: true },
    });
    if (!account?.deletedCount) {
      throw new NotFoundRequestException("Invalid account");
    }
    await this.s3.deleteFolderByPrefix({
      Prefix: `Users/${user._id.toString()}`,
    });
    return account;
  }
}
export default new UserService();
