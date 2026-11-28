import { PostService } from "../post.service";
import { IAuathUser } from "../../../common/types/express.types";
import { GQLValidation } from "../../../middleware";
import {
  IPost,
  PaginateDto,
  paginationValidationSchema,
} from "../../../common";
import { reactPostGqlDTO } from "../post.dto";
import { reactPostGQL } from "../post.validation";

export class PostResolver {
  private postServices: PostService;
  constructor() {
    this.postServices = new PostService();
  }
  public postList = async (
    parent: unknown,
    args: { page?: number; size?: number; search?: string },
    { user }: IAuathUser,
  ): Promise<any> => {
    await GQLValidation<PaginateDto>(paginationValidationSchema.query, args);
    const result = await this.postServices.postList(
      { page: args.page, size: args.size, search: args.search } as any,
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

  public reactOnPost = async (
    parent: unknown,
    { postId, react }: reactPostGqlDTO,
    { user }: IAuathUser,
  ): Promise<{ message: string; data: IPost }> => {
    await GQLValidation<reactPostGqlDTO>(reactPostGQL, { postId, react });
    const data = await this.postServices.reactPost({ postId }, { react }, user);
    return { message: "Done", data };
  };
}
export const postResolver = new PostResolver();
