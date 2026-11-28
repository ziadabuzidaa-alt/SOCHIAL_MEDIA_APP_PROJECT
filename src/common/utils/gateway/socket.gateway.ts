import { Server } from "socket.io";
import { RedisService, redisServices, tokenServ } from "../../services";
import { Server as HttpServerType } from "node:http";
import { IAuthSoket } from "../../types/express.types";
import { TokenTypeEnum } from "../../enums";
import { chatGateway } from "../chat/gateway/chat.gateway";

const authentication = async (socket: IAuthSoket, next: any) => {
  try {
    const raw =
      socket.handshake.auth?.authorization ||
      socket.handshake.headers.authorization;
    const token = typeof raw === "string" ? raw.replace(/^Bearer\s+/i, "") : "";
    if (!token) {
      return next(new Error("Missing authorization token"));
    }

    const { user, decoded } = await tokenServ.decodeToken({
      token,
      tokenType: TokenTypeEnum.ACCESS,
    });
    socket.data = { user, decoded };
    next();
  } catch (error) {
    next(error as Error);
  }
};

export class RealtimeGateway {
  private io!: Server;
  private redisService: RedisService;

  constructor() {
    this.redisService = redisServices;
  }

  getIo = (): Server => {
    if (!this.io) {
      throw new Error("Socket.IO is not initialized yet");
    }
    return this.io;
  };

  initializeIo = (httpServer: HttpServerType) => {
    this.io = new Server(httpServer, {
      cors: { origin: "*" },
    });

    this.io.use(authentication);

    this.io.on("connection", async (socket: IAuthSoket) => {
      const userId = socket.data.user._id;

      chatGateway.registerEvents(socket, this.io);

      try {
        await this.redisService.addSocket(userId, socket.id);
      } catch (error) {
        console.error("addSocket failed", error);
      }

      socket.on("disconnect", async () => {
        try {
          await this.redisService.removeSocket(userId, socket.id);
          const connections = await this.redisService.getSockets(userId);
          if (connections.length < 1) {
            this.io.emit("offline_user", { userId });
          }
        } catch (error) {
          console.error("disconnect cleanup failed", error);
        }
      });
    });
  };
}

export const realtimeGateway = new RealtimeGateway();
