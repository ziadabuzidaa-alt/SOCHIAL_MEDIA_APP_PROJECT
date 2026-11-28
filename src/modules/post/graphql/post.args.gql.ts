import { GraphQLID, GraphQLInt, GraphQLString } from "graphql";
import { ReactionGQLEnumType } from "./post.types.gql";

export const postArgs = {
  page: { type: GraphQLInt, defaultValue: 1 },
  size: { type: GraphQLInt, defaultValue: 5 },
  search: { type: GraphQLString },
};
export const reactOnPostArgs = {
  postId: { type: GraphQLID },
  react: { type: ReactionGQLEnumType },
};
