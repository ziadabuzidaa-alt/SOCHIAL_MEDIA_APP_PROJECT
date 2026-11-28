import {
  GraphQLID,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import { OneUserType } from "../../user/graphql/user.types.gql";

export const OneCommentType = new GraphQLObjectType({
  name: "OneCommentType",
  fields: {
    _id: { type: new GraphQLNonNull(GraphQLID) },
    content: { type: GraphQLString },
    attachments: { type: new GraphQLList(GraphQLString) },
    likes: { type: new GraphQLList(OneUserType) },
    tags: { type: new GraphQLList(GraphQLID) },
    postId: { type: new GraphQLNonNull(GraphQLID) },
    commentId: { type: GraphQLID },
    createdBy: { type: OneUserType },
    updatedBy: { type: GraphQLID },
    createdAt: { type: GraphQLString },
    updatedAt: { type: GraphQLString },
    deletedAt: { type: GraphQLString },
    restoredAt: { type: GraphQLString },
  },
});

export const commentList = new GraphQLNonNull(
  new GraphQLObjectType({
    name: "CommentListResponse",
    description: "Comment list endpoint",
    fields: {
      message: { type: new GraphQLNonNull(GraphQLString) },
      data: { type: new GraphQLList(OneCommentType) },
      currentPage: { type: GraphQLInt },
      size: { type: GraphQLInt },
      pages: { type: GraphQLInt },
    },
  }),
);
