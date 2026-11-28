import * as postArgsGql from "./post.args.gql";
import { PostResolver } from "./post.resolver";
import * as postTypesGql from "./post.types.gql";
export class postGqlSchema {
  private postResolve: PostResolver;
  constructor() {
    this.postResolve = new PostResolver();
  }

  public registerQuery() {
    return {
      postList: {
        description: "get posts list",
        type: postTypesGql.postList,
        args: postArgsGql.postArgs,
        resolve: this.postResolve.postList,
      },
    };
  }
  public registerMuitation() {
    return {
      reactOnPost: {
        description: "react on post",
        type: postTypesGql.reactOnPost,
        args: postArgsGql.reactOnPostArgs,
        resolve: this.postResolve.reactOnPost,
      },
    };
  }
}
export default new postGqlSchema();
