import { GraphQLObjectType, GraphQLSchema } from "graphql";
import userSchemaGql from "../../modules/user/graphql/user.schema.gql";
import postSchemaGql from "../../modules/post/graphql/post.schema.gql";
import commentSchemaGql from "../../modules/comment/graphql/comment.schema.gql";

const query = new GraphQLObjectType({
  name: "RootSchemaQuery",
  fields: {
    ...userSchemaGql.registerQuery(),
    ...postSchemaGql.registerQuery(),
    ...commentSchemaGql.registerQuery(),
  },
});
const mutation = new GraphQLObjectType({
  name: "RootSchemaMutiation",
  fields: {
    ...postSchemaGql.registerMuitation(),
  },
});

export const schema = new GraphQLSchema({ query, mutation });
