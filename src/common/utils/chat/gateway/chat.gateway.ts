import { Server } from "socket.io";
import { IAuthSoket } from "../../../types/express.types";
import { chatEvent, ChatEvent } from "./chat.events";

export class ChatGateway {
  private chatEvent: ChatEvent;
  constructor() {
    this.chatEvent = chatEvent;
  }

  registerEvents = (socket: IAuthSoket, io: Server) => {
    this.chatEvent.sayHi(socket);
    this.chatEvent.sendMessage(socket, io);
    this.chatEvent.sendGroupMessage(socket, io);
    this.chatEvent.joinRoom(socket);
  };
}
export const chatGateway = new ChatGateway();
