import z from "zod";
import { generalValidationFields } from "../../validation";

export const sayHi = z.strictObject({
  name: z.string().min(2).max(10),
});

export const sendMessage = z.strictObject({
  content: z.string().min(1).max(1000),
  sendTo: generalValidationFields.id,
});
export const getChat = {
  query: z.strictObject({
    page: z.coerce.number().int().min(1).optional(),
    size: z.coerce.number().int().min(1).max(50).optional(),
  }),
};
export const joinRoom = z.strictObject({
  groupId: generalValidationFields.id,
});

export const createGroup = {
  body: z.strictObject({
    group: z.string().min(2).max(50),
    participantsIds: z
      .union([
        generalValidationFields.id,
        z.array(generalValidationFields.id).min(1),
      ])
      .optional(),
    file: z.any().optional(),
  }),
};

export const getGroup = {
  query: z.strictObject({
    page: z.coerce.number().int().min(1).optional(),
    size: z.coerce.number().int().min(1).max(50).optional(),
  }),
};

export const sendGroupMessage = z.strictObject({
  content: z.string().min(1).max(1000),
  groupId: generalValidationFields.id,
});
