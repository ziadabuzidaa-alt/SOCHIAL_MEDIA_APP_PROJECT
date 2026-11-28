import { Types } from "mongoose";
import { z } from "zod";
export const generalValidationFields = {
  email: z.email(),
  id: z.string().refine((value) => {
    return Types.ObjectId.isValid(value);
  }, "invalid Object"),
  password: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
  username: z
    .string({ error: "username is mandatory" })
    .min(2, { error: "Username must be at least 2 characters long" })
    .max(100, { error: "Username must be at most 100 characters long" }),
  confirmPassword: z.string(),
  phone: z.string().regex(/^(?:\+20|0020|0)?1[0125][0-9]{8}$/),
  otp: z.string().regex(/^\d{6}$/),
  FCM: z.string().optional(),
  file: function (mimetype: string[]) {
    return z
      .strictObject({
        fieldname: z.string(),
        originalname: z.string(),
        encoding: z.string(),
        mimetype: z.enum(mimetype),
        buffer: z.any().optional(),
        path: z.string().optional(),
        size: z.number(),
      })
      .superRefine((args, ctx) => {
        if (!args.path && !args.buffer) {
          ctx.addIssue({
            code: "custom",
            message: "buffer is required",
            path: ["buffer"],
          });
        }
      });
  },
};

export const paginationValidationSchema = {
  query: z.strictObject({
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    search: z.string().optional(),
  }),
};

export type PaginateDto = z.infer<typeof paginationValidationSchema.query>;
