import { IPost } from "../../common/interfaces/post.interface";
import { postModel } from "../model";
import { DatabaseRepository } from "./base.repository";

export class PostRepository extends DatabaseRepository<IPost> {
  constructor() {
    super(postModel);
  }
}
