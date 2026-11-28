import z from "zod";
import { profileGQL } from "./user.validation";

export type profileDto = z.infer<typeof profileGQL>;
