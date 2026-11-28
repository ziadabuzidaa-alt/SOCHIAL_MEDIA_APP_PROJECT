import { GraphQLID, GraphQLInt, GraphQLString } from "graphql";
import { ReactionGQLEnumType } from "../../post/graphql/post.types.gql";

export const commentArgs = {
  postId: { type: GraphQLID },
  page: { type: GraphQLInt, defaultValue: 1 },
  size: { type: GraphQLInt, defaultValue: 5 },
  search: { type: GraphQLString },
};
export const reactOnCommentArgs = {
  commentId: { type: GraphQLID },
  react: { type: ReactionGQLEnumType },
};
