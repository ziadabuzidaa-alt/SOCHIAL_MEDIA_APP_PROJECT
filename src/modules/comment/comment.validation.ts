import { z } from "zod";
import { Types } from "mongoose";
import { generalValidationFields } from "../../common";

export const createComment = {
  body: z
    .strictObject({
      content: z.string().optional(),
      files: z.array(z.any()).optional(),
      tags: z.array(z.string()).optional(),
    })
    .superRefine((args, ctx) => {
      if (!args.files?.length && !args.content) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Content is required",
        });
      }

      if (args.tags?.length) {
        const uniqueTags = [...new Set(args.tags)];
        if (uniqueTags.length != args.tags.length) {
          ctx.addIssue({
            code: "custom",
            path: ["tags"],
            message: "Duplicated tag",
          });
        }
      }
      for (const tag of args.tags ?? []) {
        if (!Types.ObjectId.isValid(tag)) {
          ctx.addIssue({
            code: "custom",
            path: ["tags"],
            message: `Invalid  tagged objectId ${tag}`,
          });
        }
      }
    }),
  params: z.strictObject({
    postId: generalValidationFields.id,
  }),
};
export const ReplyOnComments = {
  body: createComment.body,
  params: z.strictObject({
    postId: generalValidationFields.id,
    commentId: generalValidationFields.id,
  }),
};

export const commentListGQL = z.strictObject({
  postId: generalValidationFields.id,
  page: z.coerce.number().int().min(1).optional(),
  size: z.coerce.number().int().min(1).max(50).optional(),
  search: z.string().min(2).nullish(),
});


