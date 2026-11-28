import { z } from "zod";
import {
  createPost,
  reactPost,
  reactPostGQL,
  updatePost,
} from "./post.validation";

export type createPostBodyDto = z.infer<typeof createPost.body>;
export type updatePostBodyDto = z.infer<typeof updatePost.body>;
export type updatePostParamsDto = z.infer<typeof updatePost.params>;
export type reactPostGqlDTO = z.infer<typeof reactPostGQL>;
export type reactPostParamsDto = z.infer<typeof reactPost.params>;
export type reactPostQueryDto = z.infer<typeof reactPost.query>;
