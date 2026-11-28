import { HydratedDocument, Types } from "mongoose";
import {
  createPostBodyDto,
  reactPostParamsDto,
  reactPostQueryDto,
  updatePostBodyDto,
  updatePostParamsDto,
} from "./post.dto";
import { IUser } from "../../common/interfaces";
import {
  BadRequestException,
  NotFoundRequestException,
  PaginateDto,
  RedisService,
  s3Services,
} from "../../common";
import { randomUUID } from "node:crypto";
import { UserRepository } from "../../DB/repository";
import { PostRepository } from "../../DB/repository/post.repository";
import { IPost } from "../../common/interfaces/post.interface";
import {
  NotificationService,
  notificationService,
} from "../../common/services/notification.services";
import { redisServices } from "../../common/services";
import s3Service from "../../common/services/s3.services";
import { getAvalibality } from "../../common/utils/post.utils";
import { IPaginate } from "../../common/interfaces/paginate.interface";
import { RealtimeGateway } from "../../common/utils/gateway";
const USER_SELECT = "firstName lastName email createdAt";

const POST_POPULATE = [
  { path: "likes.user", select: USER_SELECT },
  { path: "createdBy", select: USER_SELECT },
];
export class PostService {
  private s3: s3Services;
  private userRepo: UserRepository;
  private post: PostRepository;
  private notification: NotificationService;
  private redis: RedisService;
  private realTime: RealtimeGateway;

  constructor() {
    this.s3 = s3Service;
    this.redis = redisServices;
    this.userRepo = new UserRepository();
    this.post = new PostRepository();
    this.notification = notificationService;
    this.realTime = new RealtimeGateway();
  }
  async reactPost(
    { postId }: reactPostParamsDto,
    { react }: reactPostQueryDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    let removedLike = await this.post.findOneAndUpdate({
      filter: {
        _id: postId,
        $or: getAvalibality(user),
      },
      update: {
        $pull: { likes: { user: user._id } },
      },
      options: { new: true, populate: POST_POPULATE },
    });
    if (!removedLike) {
      throw new NotFoundRequestException("Invalid Post");
    }
    if (Number(react) === 0) {
      return removedLike.toJSON();
    }
    const post = await this.post.findOneAndUpdate({
      filter: { _id: postId },
      update: { $push: { likes: { user: user._id, type: Number(react) } } },
      options: { new: true, populate: POST_POPULATE },
    });
    if (!post) {
      throw new NotFoundRequestException("Invalid Post");
    }
    const owner = post.createdBy as unknown as HydratedDocument<IUser>;
    const socketIds = await this.redis.getSockets(owner._id);
    if (socketIds.length) {
      this.realTime
        .getIo()
        .to(socketIds)
        .emit("likePost", { postId, userId: user._id, react });
    }
    return post.toJSON();
  }
 
  async postList(
    { page, search, size }: PaginateDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPaginate<IPost>> {
    const posts = await this.post.paginate({
      filter: {
        $or: getAvalibality(user),
        ...(search ? { content: { $regex: search, $options: "i" } } : {}),
      },
      options: {
        populate: [{ path: "comments" }, ...POST_POPULATE],
      },
      page,
      size,
    });
    return posts;
  }
  async createPost(
    { content, files = [], tags, avalibillity }: createPostBodyDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    const fcm_Tokens: string[] = [];
    const myPostTokens = await this.redis.getFCMs(user._id);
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
        path: `Posts/${folderID}`,
      });
    }
    const post = await this.post.createOne({
      data: {
        createdBy: user._id,
        updatedBy: user._id,
        content: content as string,
        attachments,
        folderID,
        avalibillity,
        tags,
      },
    });
    if (!post) {
      if (attachments.length) {
        await this.s3.deleteFiles({
          Keys: attachments.map((ele) => {
            return { Key: ele };
          }),
        });
      }
      throw new BadRequestException("Fail To Create Post");
    }
    if (myPostTokens?.length) {
      await this.notification.sendNotifications({
        tokens: myPostTokens,
        data: {
          title: "Sochial App",
          body: JSON.stringify({
            message: `Post Uploaded Successfully`,
            postId: post._id,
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
            message: `${user.username} mentioned you in post`,
            postId: post._id,
          }),
        },
      });
    }
    return post.toJSON();
  }

  async updatePost(
    {
      content,
      files = [],
      removedFiles = [],
      removedTags = [],
      tags = [],
    }: updatePostBodyDto,
    { postId }: updatePostParamsDto,
    user: HydratedDocument<IUser>,
  ): Promise<IPost> {
    const post = await this.post.findOne({
      filter: {
        _id: postId,
        createdBy: user._id,
      },
    });
    if (!post) throw new NotFoundRequestException("Invalid Post");
    const invalid = removedFiles.filter((k) => !post.attachments?.includes(k));
    if (invalid.length)
      throw new BadRequestException("Invalid files to remove");
    const finalContent = content !== undefined ? content : post.content;
    const finalFilesCount =
      (post.attachments?.length ?? 0) - removedFiles.length + files.length;
    if (!finalContent?.trim() && finalFilesCount <= 0) {
      throw new BadRequestException("The Post cannot be empty");
    }
    const fcm_Tokens: string[] = [];
    if (tags.length) {
      const users = await this.userRepo.find({
        filter: {
          _id: { $in: tags },
        },
      });
      if (users.length !== tags.length) {
        throw new NotFoundRequestException("Some tagged users do not exist");
      }
      for (const tag of tags) {
        fcm_Tokens.push(...(await this.redis.getFCMs(tag)));
      }
    }

    let attachments: string[] = [];
    if (files.length) {
      attachments = await this.s3.UploadAssets({
        files: files as Express.Multer.File[],
        path: `Posts/${post.folderID}`,
      });
    }
    const updated = await this.post.findOneAndUpdate({
      filter: { _id: postId, createdBy: user._id },
      update: [
        {
          $set: {
            content: content !== undefined ? { $literal: content } : "$content",
            updatedBy: user._id,
            attachments: {
              $setUnion: [
                {
                  $setDifference: [
                    { $ifNull: ["$attachments", []] },
                    removedFiles,
                  ],
                },
                attachments,
              ],
            },
            tags: {
              $setUnion: [
                {
                  $setDifference: [
                    { $ifNull: ["$tags", []] },
                    removedTags.map((id) => new Types.ObjectId(id)),
                  ],
                },
                tags.map((id) => new Types.ObjectId(id)),
              ],
            },
          },
        },
      ],
    });
    if (!updated) {
      if (attachments.length) {
        await this.s3.deleteFiles({
          Keys: attachments.map((Key) => ({ Key })),
        });
      }
      throw new BadRequestException("Fail to update post");
    }
    if (removedFiles.length) {
      await this.s3
        .deleteFiles({ Keys: removedFiles.map((Key) => ({ Key })) })
        .catch(console.error);
    }

    const myPostTokens = await this.redis.getFCMs(user._id);
    if (myPostTokens?.length) {
      await this.notification.sendNotifications({
        tokens: myPostTokens,
        data: {
          title: "Sochial App",
          body: JSON.stringify({
            message: `Post Updated Successfully`,
            postId: post._id,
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
            message: `${user.username} mentioned you in post`,
            postId: post._id,
          }),
        },
      });
    }

    return updated.toJSON();
  }
}

export const postService = new PostService();
