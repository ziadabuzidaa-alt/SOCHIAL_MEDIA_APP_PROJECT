import { NextFunction, Request, Response } from "express";
import { ZodType, ZodError } from "zod";
import { BadRequestException, MapGraphQLError } from "../common";

type keyReqKey = keyof Request;
type schemaKey = Partial<Record<keyReqKey, ZodType>>;
type IssuesType = Array<{
  key: keyReqKey;
  Issues: Array<{
    message: string;
    path: (string | number | null | undefined | symbol)[];
  }>;
}>;

export const validation = (schema: schemaKey) => {
  return (req: Request, res: Response, next: NextFunction) => {
    req.body ??= {};

    if (req.file) {
      req.body.file = req.file;
    }

    if (req.files) {
      req.body.files = req.files;
    }

    const Issues: IssuesType = [];

    for (const key of Object.keys(schema) as keyReqKey[]) {
      if (!schema[key]) continue;

      const validationResult = schema[key]!.safeParse(req[key]);

      if (!validationResult.success) {
        const error = validationResult.error as ZodError;

        Issues.push({
          key,
          Issues: error.issues.map((issue) => ({
            message: issue.message,
            path: issue.path,
          })),
        });
      }
    }

    if (Issues.length > 0) {
      throw new BadRequestException("validation error", { Issues });
    }

    next();
  };
};

export const GQLValidation = async <T>(
  schema: ZodType,
  args: T,
): Promise<boolean> => {
  const validationResult = schema.safeParse(args);
  if (!validationResult.success) {
    throw MapGraphQLError(
      new BadRequestException("Validation Error", {
        issues: validationResult.error.issues.map((issue) => {
          return { path: issue.path, message: issue.message };
        }),
      }),
    );
  }
  return true;
};
export const SocketValidation = async <T>(
  schema: ZodType,
  args: T,
): Promise<boolean> => {
  const validationResult = schema.safeParse(args);
  if (!validationResult.success) {
    throw new BadRequestException("Validation Error", {
      issues: validationResult.error.issues.map((issue) => {
        return { path: issue.path, message: issue.message };
      }),
    });
  }
  return true;
};
