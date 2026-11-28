import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import { AvallibillityEnums, ReactionEnum } from "../../../common";
import { OneUserType } from "../../user/graphql/user.types.gql";

export const AvailabilityGQLEnumType = new GraphQLEnumType({
  name: "AvailabilityGQLEnumType",
  values: {
    Public: { value: AvallibillityEnums.PUBLIC },
    Friends: { value: AvallibillityEnums.FRIENDS },
    OnlyMe: { value: AvallibillityEnums.ONLYME },
  },
});

export const ReactionGQLEnumType = new GraphQLEnumType({
  name: "ReactionGQLEnumType",
  values: {
    Remove: { value: 0 },
    Like: { value: ReactionEnum.LIKE },
    Love: { value: ReactionEnum.LOVE },
    Care: { value: ReactionEnum.CARE },
    Haha: { value: ReactionEnum.HAHA },
    Wow: { value: ReactionEnum.WOW },
    Sad: { value: ReactionEnum.SAD },
    Angry: { value: ReactionEnum.ANGRY },
  },
});

export const ReactionType = new GraphQLObjectType({
  name: "ReactionType",
  fields: {
    user: { type: OneUserType },
    type: { type: new GraphQLNonNull(ReactionGQLEnumType) },
  },
});

export const OnePostType = new GraphQLObjectType({
  name: "OnePostType",
  fields: {
    folderID: { type: new GraphQLNonNull(GraphQLString) },
    content: { type: GraphQLString },
    attachments: { type: new GraphQLList(GraphQLString) },
    avalibillity: { type: AvailabilityGQLEnumType },
    likes: { type: new GraphQLList(ReactionType) },
    tags: { type: new GraphQLList(GraphQLID) },
    _id: { type: new GraphQLNonNull(GraphQLID) },
    createdBy: { type: OneUserType },
    updatedBy: { type: new GraphQLNonNull(GraphQLID) },
    deletedAt: { type: GraphQLString },
    restoredAt: { type: GraphQLString },
  },
});

export const postList = new GraphQLNonNull(
  new GraphQLObjectType({
    name: "PostListResponse",
    description: "Test postList Endpoint",
    fields: {
      message: { type: new GraphQLNonNull(GraphQLString) },
      data: { type: new GraphQLList(OnePostType) },
      currentPage: { type: GraphQLInt },
      size: { type: GraphQLInt },
      pages: { type: GraphQLInt },
    },
  }),
);
export const reactOnPost = new GraphQLNonNull(
  new GraphQLObjectType({
    name: "reactOnPostResponse",
    description: "Test react post Endpoint",
    fields: {
      message: { type: new GraphQLNonNull(GraphQLString) },
      data: { type: OnePostType },
    },
  }),
);
