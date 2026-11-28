import { SocketValidation } from "../../../../middleware";
import * as validators from "../chat.validation";
import { IAuthSoket } from "../../../types/express.types";
import { chatService, ChatService } from "../chat.service";
import { Server } from "socket.io";
import { RedisService, redisServices } from "../../../services";

export class ChatEvent {
  private chatService: ChatService;
  private redis: RedisService;
  constructor() {
    this.chatService = chatService;
    this.redis = redisServices;
  }

  sayHi = (socket: IAuthSoket) => {
    return socket.on("sayHi", async (data, callback) => {
      try {
        await SocketValidation(validators.sayHi, data);
        console.log({ data });
        const result = this.chatService.sayHi();
        callback?.(result);
        socket.emit("sayHiBack", "lol");
      } catch (error: any) {
        socket.emit("custom_error", {
          message: error.message,
          statusCode: error.statusCode ?? 500,
          cause: error.cause,
        });
      }
    });
  };
  sendMessage = (socket: IAuthSoket, io: Server) => {
    return socket.on(
      "sendMessage",
      async ({ content, sendTo }: { sendTo: string; content: string }) => {
        try {
          await SocketValidation(validators.sendMessage, { content, sendTo });
          const user = socket.data.user;
          await this.chatService.sendMessage({ content, sendTo }, user);

          const senderSocketIds = await this.redis.getSockets(user._id);
          if (senderSocketIds.length) {
            io.to(senderSocketIds).emit("successMessage", { content, sendTo });
          }

          const receiverSocketIds = await this.redis.getSockets(sendTo);
          if (receiverSocketIds.length) {
            io.to(receiverSocketIds).emit("newMessage", {
              content,
              from: {
                _id: String(user._id),
                username: user.username,
                profilePicture: user.profilePicture,
              },
            });
          }
        } catch (error: any) {
          socket.emit("custom_error", {
            message: error.message,
            statusCode: error.statusCode ?? 500,
            cause: error.cause,
          });
        }
      },
    );
  };
  joinRoom = (socket: IAuthSoket) => {
    return socket.on(
      "join_room",
      async (data: { groupId: string }, callback) => {
        try {
          await SocketValidation(validators.joinRoom, data);
          const user = socket.data.user;
          const chat = await this.chatService.getGroupRoom(data.groupId, user);
          socket.join(chat.roomId);
          callback?.({ roomId: chat.roomId });
        } catch (error: any) {
          socket.emit("custom_error", {
            message: error.message,
            statusCode: error.statusCode ?? 500,
          });
        }
      },
    );
  };
  sendGroupMessage = (socket: IAuthSoket, io: Server) => {
    return socket.on(
      "sendGroupMessage",
      async ({ content, groupId }: { content: string; groupId: string }) => {
        try {
          await SocketValidation(validators.sendGroupMessage, {
            content,
            groupId,
          });
          const user = socket.data.user;
          const chat = await this.chatService.sendGroupMessage(
            { content, groupId },
            user,
          );
          io.to(chat.roomId).emit("newGroupMessage", {
            content,
            groupId,
            from: {
              _id: String(user._id),
              username: user.username,
              firstName: user.firstName,
              lastName: user.lastName,
              profilePicture: user.profilePicture,
            },
          });
        } catch (error: any) {
          socket.emit("custom_error", {
            message: error.message,
            statusCode: error.statusCode ?? 500,
          });
        }
      },
    );
  };
}
export const chatEvent = new ChatEvent();
