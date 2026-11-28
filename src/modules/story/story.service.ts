import { HydratedDocument } from "mongoose";
import {
  BadRequestException,
  ISTORY,
  IUser,
  NotFoundRequestException,
  RedisService,
  redisServices,
  s3Services,
} from "../../common";
import {
  notificationService,
  NotificationService,
} from "../../common/services/notification.services";
import { UserRepository } from "../../DB/repository";
import { randomUUID } from "node:crypto";
import { createStoryBodyDto } from "./story.dto";
import { StoryRepository } from "../../DB/repository/story.repository";

export class StoryServices {
  private s3: s3Services;
  private userRepo: UserRepository;
  private story: StoryRepository;
  private notification: NotificationService;
  private redis: RedisService;
  constructor() {
    this.s3 = new s3Services();
    this.redis = redisServices;
    this.userRepo = new UserRepository();
    this.story = new StoryRepository();
    this.notification = notificationService;
  }

  async createStory(
    {
      content,
      files = [],
      tags,
      avalibillity,
      expiresInHours,
    }: createStoryBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<ISTORY> {
    const fcm_Tokens: string[] = [];
    const myStoryTokens = await this.redis.getFCMs(user._id);

    if (tags?.length) {
      const users = await this.userRepo.find({
        filter: { _id: { $in: tags } },
      });
      if (users.length !== tags.length) {
        throw new NotFoundRequestException("Some tagged users do not exist");
      }
      for (const tag of tags) {
        fcm_Tokens.push(...(await this.redis.getFCMs(tag)));
      }
    }

    let folderID = randomUUID();
    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.s3.UploadAssets({
        files: files as Express.Multer.File[],
        path: `Posts/${folderID}/Story`,
      });
    }

    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);

    const story = await this.story.createOne({
      data: {
        createdBy: user._id,
        updatedBy: user._id,
        content: content as string,
        attachments,
        folderID,
        avalibillity,
        tags,
        expiresAt,
      },
    });

    if (!story) {
      if (attachments.length) {
        await this.s3.deleteFiles({
          Keys: attachments.map((ele) => {
            return { Key: ele };
          }),
        });
      }
      throw new BadRequestException("Fail To Create Story");
    }

    if (myStoryTokens?.length) {
      await this.notification.sendNotifications({
        tokens: myStoryTokens,
        data: {
          title: "Sochial App",
          body: JSON.stringify({
            message: `Story Uploaded Successfully`,
            storyId: story._id,
          }),
        },
      });
    }

    if (fcm_Tokens.length) {
      await this.notification.sendNotifications({
        tokens: fcm_Tokens,
        data: {
          title: "Post mention",
          body: JSON.stringify({
            message: `${user.username} mentioned you in his Story`,
            storyId: story._id,
          }),
        },
      });
    }

    return story.toJSON();
  }
}
export default new StoryServices();
