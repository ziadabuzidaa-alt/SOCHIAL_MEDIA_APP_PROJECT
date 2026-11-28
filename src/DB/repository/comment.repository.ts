import { IComment } from "../../common/interfaces/comment.interface";
import { commentModel } from "../model/comment.model";
import { DatabaseRepository } from "./base.repository";

export class CommentRepository extends DatabaseRepository<IComment> {
  constructor() {
    super(commentModel);
  }
}
