import { z } from "zod";
import { commentListGQL, createComment, ReplyOnComments } from "./comment.validation";

export type createcommentBodyDto = z.infer<typeof createComment.body>;
export type createcommentParamsDto = z.infer<typeof createComment.params>;
export type replyCommentParamsDto = z.infer<typeof ReplyOnComments.params>;
export type replyCommentBodyDto = z.infer<typeof ReplyOnComments.body>;
export type commentListGqlDTO = z.infer<typeof commentListGQL>;
