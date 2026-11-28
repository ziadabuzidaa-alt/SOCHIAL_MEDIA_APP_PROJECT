import { UserService } from "../user.service";
import { IUser } from "../../../common";
import { IAuathUser } from "../../../common/types/express.types";
import { gqlAuthorization, GQLValidation } from "../../../middleware";
import { endpoint } from "../user.authorization";
import { profileDto } from "../user.dto";
import { profileGQL } from "../user.validation";

export class UserResolver {
  private userServices: UserService;
  constructor() {
    this.userServices = new UserService();
  }
  profile = async (
    parent: unknown,
    args: { search?: string },
    { user }: IAuathUser,
  ): Promise<{ message: string; data: IUser }> => {
    await GQLValidation<profileDto>(profileGQL, args);
    await gqlAuthorization(endpoint.profile, user);
    let data = await this.userServices.profile(user);
    return { message: `Hello`, data };
  };
}
export default new UserResolver();
