import z from "zod";
import { AvallibillityEnums } from "../../common";
import { Types } from "mongoose";

export const createStory = {
  body: z
    .strictObject({
      content: z.string().optional(),
      files: z.array(z.any()).optional(),
      tags: z.array(z.string()).optional(),
      avalibillity: z.coerce.number().default(AvallibillityEnums.PUBLIC),
      expiresInHours: z.coerce.number().int().min(1).max(24).default(24),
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
            message: `Invalid tagged objectId ${tag}`,
          });
        }
      }
    }),
};
