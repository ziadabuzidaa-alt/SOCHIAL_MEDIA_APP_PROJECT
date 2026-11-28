import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../../common";
export const GenderGQLEnumType = new GraphQLEnumType({
  name: "GenderGQLEnumType",
  values: {
    Male: { value: GenderEnum.MALE },
    Female: { value: GenderEnum.FEMALE },
  },
});

export const ProviderGQLEnumType = new GraphQLEnumType({
  name: "ProviderGQLEnumType",
  values: {
    Google: { value: ProviderEnum.GOOGLE },
    System: { value: ProviderEnum.SYSTEM },
  },
});

export const RoleGQLEnumType = new GraphQLEnumType({
  name: "RoleGQLEnumType",
  values: {
    Admin: { value: RoleEnum.ADMIN },
    User: { value: RoleEnum.USER },
  },
});
export const OneUserType: GraphQLObjectType = new GraphQLObjectType({
  name: "OneUserType",
  fields: () => ({
    _id: { type: new GraphQLNonNull(GraphQLID) },
    firstName: { type: new GraphQLNonNull(GraphQLString) },
    lastName: { type: new GraphQLNonNull(GraphQLString) },
    slug: { type: GraphQLString },
    username: { type: GraphQLString },
    email: { type: new GraphQLNonNull(GraphQLString) },
    // password: { type: GraphQLString },
    phone: { type: GraphQLString },
    gallery: { type: new GraphQLList(GraphQLString) },
    profilePicture: { type: GraphQLString },
    profileCoverPicture: { type: new GraphQLList(GraphQLString) },

    DOB: { type: GraphQLString },
    deletedAt: { type: GraphQLString },
    restoredAt: { type: GraphQLString },
    confirmEmail: { type: GraphQLString },
    changeCredientialsTime: { type: GraphQLString },
    createdAt: { type: new GraphQLNonNull(GraphQLString) },
    updatedAt: { type: GraphQLString },

    gender: { type: GenderGQLEnumType },
    provider: { type: ProviderGQLEnumType },
    role: { type: RoleGQLEnumType },

    FRIENDS: { type: new GraphQLList(OneUserType) },
  }),
});

export const profile = new GraphQLNonNull(
  new GraphQLObjectType({
    name: "ProfileResponse",
    description: "",
    fields: {
      message: { type: new GraphQLNonNull(GraphQLString) },
      data: { type: OneUserType },
    },
  }),
);
