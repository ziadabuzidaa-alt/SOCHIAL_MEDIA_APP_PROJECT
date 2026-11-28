import { UserResolver } from "./user.resolver";
import * as UserArgsGQL from "./user.args.gql";
import * as UserTypesGQL from "./user.types.gql";

export class userGQlSchema {
  private userResolver: UserResolver;
  constructor() {
    this.userResolver = new UserResolver();
  }
  public registerQuery() {
    return {
      profile: {
        description: "test profile point",
        type: UserTypesGQL.profile,
        args: UserArgsGQL.profile,
        resolve: this.userResolver.profile,
      },
    };
  }
  public registerMuitaion() {
    return {
      profile: {
        description: "test profile point",
        type: UserTypesGQL.profile,
        args: UserArgsGQL.profile,
        resolve: this.userResolver.profile,
      },
    };
  }
}

export default new userGQlSchema();
