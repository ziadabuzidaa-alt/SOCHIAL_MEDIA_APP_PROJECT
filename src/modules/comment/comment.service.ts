import { HydratedDocument, Types } from "mongoose";
import { IPaginate, IUser } from "../../common/interfaces";
import {
  BadRequestException,
  NotFoundRequestException,
  PaginateDto,
  RedisService,
  s3Services,
} from "../../common";
import { UserRepository } from "../../DB/repository";
import { PostRepository } from "../../DB/repository/post.repository";
import {
  NotificationService,
  notificationService,
} from "../../common/services/notification.services";
import { redisServices } from "../../common/services";
import s3Service from "../../common/services/s3.services";
import {
  createcommentBodyDto,
  createcommentParamsDto,
  replyCommentParamsDto,
} from "./comment.dto";
import { IComment } from "../../common/interfaces/comment.interface";
import { CommentRepository } from "../../DB/repository/comment.repository";
import { getAvalibality } from "../../common/utils/post.utils";
const USER_SELECT = "firstName lastName email createdAt";

const Comment_POPULATE = [
  { path: "likes", select: USER_SELECT },
  { path: "createdBy", select: USER_SELECT },
];
export class CommentServices {
  private s3: s3Services;
  private userRepo: UserRepository;
  private post: PostRepository;
  private notification: NotificationService;
  private redis: RedisService;
  private comment: CommentRepository;
  constructor() {
    this.s3 = s3Service;
    this.redis = redisServices;
    this.userRepo = new UserRepository();
    this.post = new PostRepository();
    this.notification = notificationService;
    this.comment = new CommentRepository();
  }

  async createComment(
    { content, files = [], tags }: createcommentBodyDto,
    user: HydratedDocument<IUser>,
    { postId }: createcommentParamsDto,
  ): Promise<IComment> {
    const fcm_Tokens: string[] = [];
    let post = await this.post.findOne({
      filter: { _id: postId, $or: getAvalibality(user) },
    });
    if (!post) {
      throw new BadRequestException("Invalid Post");
    }
    const myCommentTokens = await this.redis.getFCMs(user._id);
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
    let folderID = post.folderID;
    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.s3.UploadAssets({
        files: files as Express.Multer.File[],
        path: `Posts/${folderID}/Comments`,
      });
    }
    const comment = await this.comment.createOne({
      data: {
        createdBy: user._id,
        updatedBy: user._id,
        content: content as string,
        attachments,
        tags,
        postId: post._id,
      },
    });
    if (!comment) {
      if (attachments.length) {
        await this.s3.deleteFiles({
          Keys: attachments.map((ele) => {
            return { Key: ele };
          }),
        });
      }
      throw new NotFoundRequestException("Fail To Create comment");
    }
    if (myCommentTokens?.length) {
      await this.notification.sendNotifications({
        tokens: myCommentTokens,
        data: {
          title: "Sochial App",
          body: JSON.stringify({
            message: `comment published Successfully`,
            comment: comment._id,
          }),
        },
      });
    }
    if (post.createdBy.toString() !== user._id.toString()) {
      const ownerTokens = await this.redis.getFCMs(
        post.createdBy as Types.ObjectId,
      );
      if (ownerTokens.length) {
        this.notification
          .sendNotifications({
            tokens: ownerTokens,
            data: {
              title: "New Comment",
              body: JSON.stringify({
                message: `${user.username} commented on your post`,
                postId: post._id,
                commentId: comment._id,
              }),
            },
          })
          .catch(console.error);
      }
    }
    if (fcm_Tokens.length) {
      await this.notification.sendNotifications({
        tokens: fcm_Tokens,
        data: {
          title: "comment mention",
          body: JSON.stringify({
            message: `${user.username} mentioned you in comment`,
            commntId: comment._id,
          }),
        },
      });
    }
    return comment.toJSON();
  }

  async commentList(
    { page, search, size }: PaginateDto,
    { postId }: { postId: string },
    user: HydratedDocument<IUser>,
  ): Promise<IPaginate<IComment>> {
    const post = await this.post.findOne({
      filter: {
        _id: postId,
        $or: getAvalibality(user),
      },
    });
    if (!post) {
      throw new NotFoundRequestException("Invalid Post");
    }
    const comments = await this.comment.paginate({
      filter: {
        postId,
        ...(search ? { content: { $regex: search, $options: "i" } } : {}),
      },
      options: {
        populate: Comment_POPULATE,
      },
      page,
      size,
    });
    return comments;
  }

  async replyOnComment(
    { content, files = [], tags }: createcommentBodyDto,
    user: HydratedDocument<IUser>,

    { postId, commentId }: replyCommentParamsDto,
  ): Promise<IComment> {
    const parent = await this.comment.findOne({
      filter: { _id: commentId, postId },
    });
    if (!parent) throw new NotFoundRequestException("Invalid Comment");

    const post = await this.post.findOne({
      filter: { _id: postId, $or: getAvalibality(user) },
    });
    if (!post) throw new NotFoundRequestException("Invalid Post");

    const isOwner = post.createdBy.toString() === user._id.toString();
    if (!isOwner) {
      const owner = await this.userRepo.findOne({
        filter: { _id: post.createdBy },
      });
      const isFriend = owner?.FRIENDS?.some(
        (id) => id.toString() === user._id.toString(),
      );
      if (!isFriend) {
        throw new BadRequestException(
          "Only the post owner's friends can reply",
        );
      }
    }

    if (tags?.length) {
      const users = await this.userRepo.find({
        filter: { _id: { $in: tags } },
      });
      if (users.length !== tags.length) {
        throw new NotFoundRequestException("Some tagged users do not exist");
      }
    }

    let attachments: string[] = [];
    if (files.length) {
      attachments = await this.s3.UploadAssets({
        files: files as Express.Multer.File[],
        path: `Posts/${post.folderID}/Comments`,
      });
    }

    let reply;
    try {
      reply = await this.comment.createOne({
        data: {
          postId: post._id,
          commentId: parent._id,
          createdBy: user._id,
          updatedBy: user._id,
          content,
          attachments,
          tags,
        },
      });
    } catch (err) {
      if (attachments.length) {
        await this.s3
          .deleteFiles({ Keys: attachments.map((Key) => ({ Key })) })
          .catch(console.error);
      }
      throw err;
    }

    if (parent.createdBy.toString() !== user._id.toString()) {
      const tokens = await this.redis.getFCMs(
        parent.createdBy as Types.ObjectId,
      );
      if (tokens.length) {
        this.notification
          .sendNotifications({
            tokens,
            data: {
              title: "New Reply",
              body: `${user.username} replied to your comment`,
            },
          })
          .catch(console.error);
      }
    }

    return reply.toJSON();
  }
}

export const commentServices = new CommentServices();
