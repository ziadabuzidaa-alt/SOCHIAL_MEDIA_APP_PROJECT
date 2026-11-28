import { HydratedDocument, Types } from "mongoose";
import { chatRepository, UserRepository } from "../../../DB/repository";
import { IChat, IUser } from "../../interfaces";
import {
  BadRequestException,
  NotFoundRequestException,
} from "../../exceptions";
import { ChatEnums } from "../../enums/chat.enums";
import { randomUUID } from "node:crypto";
import { s3Services } from "../../services";

export class ChatService {
  private chatRepos: chatRepository;
  private userRepo: UserRepository;
  private s3: s3Services;
  constructor() {
    this.chatRepos = new chatRepository();
    this.userRepo = new UserRepository();
    this.s3 = new s3Services();
  }

  sayHi = () => {
    return "Done";
  };

  async getChat(
    participantId: string,
    user: HydratedDocument<IUser>,
    query: { page?: number; size?: number },
  ) {
    const page = Math.max(Number(query.page) || 1, 1);
    const size = Math.min(Number(query.size) || 20, 50);

    const filter = {
      participants: {
        $all: [user._id, new Types.ObjectId(participantId)],
      },
      type: ChatEnums.ovo,
    };

    const meta = await this.chatRepos.findOne({
      filter,
      projection: { total: { $size: "$messages" } },
      options: { lean: true },
    });

    if (!meta) {
      return { chat: null, currentPage: page, size, pages: 0, total: 0 };
    }

    const total = (meta as unknown as { total: number }).total;
    const start = Math.max(total - page * size, 0);
    const count = Math.max(total - (page - 1) * size - start, 0);

    const chat = await this.chatRepos.findOne({
      filter,
      projection: { messages: { $slice: [start, Math.max(count, 1)] } },
      options: {
        populate: [
          {
            path: "participants",
            select: "firstName lastName profilePicture",
          },
        ],
      },
    });

    if (!chat) {
      return { chat: null, currentPage: page, size, pages: 0, total: 0 };
    }

    const data = chat.toJSON() as IChat;
    if (count === 0) {
      data.messages = [];
    }

    return {
      chat: data,
      currentPage: page,
      size,
      total,
      pages: Math.ceil(total / size),
    };
  }
  async sendMessage(
    { content, sendTo }: { content: string; sendTo: string },
    user: HydratedDocument<IUser>,
  ) {
    if (String(user._id) === sendTo) {
      throw new BadRequestException("You cannot message yourself");
    }
    const receiver = await this.userRepo.findOne({
      filter: { _id: sendTo },
    });
    if (!receiver) {
      throw new NotFoundRequestException("Invalid receiver");
    }
    let chat = await this.chatRepos.findOneAndUpdate({
      filter: {
        participants: { $all: [user._id, receiver._id] },
        type: ChatEnums.ovo,
      },
      update: {
        $push: {
          messages: {
            content,
            createdBy: user._id,
          },
        },
      },
    });

    if (!chat) {
      chat = await this.chatRepos.createOne({
        data: {
          participants: [user._id, receiver._id],
          createdBy: user._id,
          type: ChatEnums.ovo,
          messages: [
            {
              content,
              createdBy: user._id,
            },
          ],
        },
      });
    }
    return chat;
  }
  async createGroup(
    {
      participantsIds = [],
      group,
    }: {
      participantsIds?: string[] | string;
      group: string;
    },
    file: Express.Multer.File | undefined,
    user: HydratedDocument<IUser>,
  ): Promise<IChat> {
    const ids = Array.isArray(participantsIds)
      ? participantsIds
      : participantsIds
        ? [participantsIds]
        : [];
    const uniqueIds = [...new Set(ids.map(String))]
      .filter((id) => id !== String(user._id))
      .map((id) => new Types.ObjectId(id));
    if (!uniqueIds.length) {
      throw new BadRequestException("Group must have at least one participant");
    }

    const users = await this.userRepo.find({
      filter: {
        _id: { $in: uniqueIds },
        FRIENDS: { $in: [user._id] },
      },
    });
    if (users.length !== uniqueIds.length) {
      throw new NotFoundRequestException(
        "Fail to find all participants or some of them are not your friends",
      );
    }
    const roomId = randomUUID();
    let group_image: string | undefined;
    if (file) {
      group_image = await this.s3.UploadAsset({
        path: `Chat/group/${roomId}`,
        file,
      });
    }

    const chat = await this.chatRepos.createOne({
      data: {
        participants: [...uniqueIds, user._id],
        createdBy: user._id,
        messages: [],
        type: ChatEnums.ovm,
        group,
        roomId,
        group_image,
      },
    });

    return chat;
  }
  async getGroup(
    groupId: string,
    user: HydratedDocument<IUser>,
    query: { page?: number; size?: number },
  ) {
    const page = Math.max(Number(query.page) || 1, 1);
    const size = Math.min(Number(query.size) || 20, 50);

    const filter = {
      _id: new Types.ObjectId(groupId),
      participants: user._id,
      type: ChatEnums.ovm,
    };

    const meta = await this.chatRepos.findOne({
      filter,
      projection: { total: { $size: "$messages" } },
      options: { lean: true },
    });

    if (!meta) {
      throw new NotFoundRequestException("Fail to find matching group");
    }

    const total = (meta as unknown as { total: number }).total;
    const start = Math.max(total - page * size, 0);
    const count = Math.max(total - (page - 1) * size - start, 0);

    const chat = await this.chatRepos.findOne({
      filter,
      projection: { messages: { $slice: [start, Math.max(count, 1)] } },
      options: {
        populate: [
          {
            path: "participants",
            select: "firstName lastName profilePicture",
          },
        ],
      },
    });

    if (!chat) {
      throw new NotFoundRequestException("Fail to find matching group");
    }

    const data = chat.toJSON() as IChat;
    if (count === 0) {
      data.messages = [];
    }

    return {
      chat: data,
      currentPage: page,
      size,
      total,
      pages: Math.ceil(total / size),
    };
  }
  async getGroupRoom(groupId: string, user: HydratedDocument<IUser>) {
    const chat = await this.chatRepos.findOne({
      filter: {
        _id: new Types.ObjectId(groupId),
        participants: user._id,
        type: ChatEnums.ovm,
      },
      projection: { roomId: 1 },
    });

    if (!chat) {
      throw new NotFoundRequestException("Fail to find matching group");
    }

    return chat;
  }
  async sendGroupMessage(
    { content, groupId }: { content: string; groupId: string },
    user: HydratedDocument<IUser>,
  ) {
    const chat = await this.chatRepos.findOneAndUpdate({
      filter: {
        _id: new Types.ObjectId(groupId),
        participants: user._id,
        type: ChatEnums.ovm,
      },
      update: {
        $push: {
          messages: {
            content,
            createdBy: user._id,
          },
        },
      },
    });

    if (!chat) {
      throw new NotFoundRequestException("Fail to find matching group");
    }

    return chat;
  }
}

export const chatService = new ChatService();
