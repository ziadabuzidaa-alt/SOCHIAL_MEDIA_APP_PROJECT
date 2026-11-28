import { z } from "zod";
import { AvallibillityEnums, generalValidationFields } from "../../common";
import { Types } from "mongoose";

export const createPost = {
  body: z
    .strictObject({
      content: z.string().optional(),
      files: z.array(z.any()).optional(),
      tags: z.array(z.string()).optional(),
      avalibillity: z.coerce.number().default(AvallibillityEnums.PUBLIC),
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
export const updatePost = {
  params: z.strictObject({
    postId: z
      .string()
      .refine((v) => Types.ObjectId.isValid(v), "Invalid postId"),
  }),
  body: z
    .strictObject({
      content: z.string().optional(),
      files: z.array(z.any()).optional(),
      removedFiles: z.array(z.string()).optional(),
      tags: z.array(z.string()).optional(),
      removedTags: z.array(z.string()).optional(),
    })
    .superRefine((args, ctx) => {
      if (
        !Object.values(args).some(
          (v) => v !== undefined && (!Array.isArray(v) || v.length),
        )
      ) {
        ctx.addIssue({
          code: "custom",
          path: [],
          message: "Nothing to update",
        });
      }

      const tags = args.tags ?? [];
      const removed = args.removedTags ?? [];
      if (new Set(tags).size !== tags.length) {
        ctx.addIssue({
          code: "custom",
          path: ["tags"],
          message: "Duplicated tag",
        });
      }
      if (tags.some((t) => removed.includes(t))) {
        ctx.addIssue({
          code: "custom",
          path: ["tags"],
          message: "Tag can't be added and removed together",
        });
      }
    }),
};

export const reactPost = {
  params: z.strictObject({
    postId: generalValidationFields.id,
  }),
  query: z.strictObject({
    react: z.coerce.number(),
  }),
};
export const reactPostGQL = z.strictObject({
  postId: generalValidationFields.id,
  react: z.coerce.number(),
});
