import { IChat } from "../../common";

import { chatModel } from "../model/chat.model";
import { DatabaseRepository } from "./base.repository";

export class chatRepository extends DatabaseRepository<IChat> {
  constructor() {
    super(chatModel);
  }
}
