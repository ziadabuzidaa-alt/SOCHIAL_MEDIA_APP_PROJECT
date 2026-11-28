import * as commentArgsGql from "./comment.args.gql";
import { CommentResolver } from "./comment.resolver";
import * as commentTypesGql from "./comment.types.gql";
export class commentGqlSchema {
  private commentRes: CommentResolver;
  constructor() {
    this.commentRes = new CommentResolver();
  }
  public registerQuery() {
    return {
      commentList: {
        description: "get comments list",
        type: commentTypesGql.commentList,
        args: commentArgsGql.commentArgs,
        resolve: this.commentRes.commentList,
      },
    };
  }
}
export default new commentGqlSchema();
