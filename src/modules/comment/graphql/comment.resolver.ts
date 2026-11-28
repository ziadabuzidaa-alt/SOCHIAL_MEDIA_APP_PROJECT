import { IAuathUser } from "../../../common/types/express.types";
import { GQLValidation } from "../../../middleware";
import { commentListGqlDTO } from "../comment.dto";
import { CommentServices } from "../comment.service";
import { commentListGQL } from "../comment.validation";

export class CommentResolver {
  private commentServ: CommentServices;
  constructor() {
    this.commentServ = new CommentServices();
  }

  public commentList = async (
    parent: unknown,
    args: commentListGqlDTO,
    { user }: IAuathUser,
  ): Promise<any> => {
    await GQLValidation<commentListGqlDTO>(commentListGQL, args);
    const result = await this.commentServ.commentList(
      {
        page: args.page,
        size: args.size,
        search: args.search ?? undefined,
      } as any,
      { postId: args.postId },
      user,
    );

    return {
      message: "Done",
      data: result.docs,
      currentPage: (result as any).currentPage,
      size: (result as any).size,
      pages: (result as any).pages,
    };
  };
}

export const commentResolver = new CommentResolver();
