import type { NextFunction, Request, Response } from "express";

interface IError extends Error {
  statusCode: number;
}

export const globalErrorHandler = (
  error: IError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const status = error.statusCode || 500;
  if (error.name == "MulterError") {
    error.statusCode = 400;
  }
  return res.status(status).json({
    message: error.message || "Internal Server Error",
    cause: error.cause,
    stack: error.stack,
    error,
  });
};
