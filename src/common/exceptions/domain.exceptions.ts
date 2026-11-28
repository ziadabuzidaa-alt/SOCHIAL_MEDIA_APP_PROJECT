import { GraphQLError } from "graphql";
import { ApplicationException } from "./index";
export const MapGraphQLError = (error: ApplicationException) => {
  throw new GraphQLError(error.message || "internalServerError", {
    extensions: {
      statusCode: error.statusCode || 500,
      cause: error.cause,
    },
  });
};
export class BadRequestException extends ApplicationException {
  constructor(message: string = "BadRequest", cause?: unknown) {
    super(message, 400, cause);
  }
}
export class ConflictRequestException extends ApplicationException {
  constructor(message: string = "ConflictRequest", cause?: unknown) {
    super(message, 409, cause);
  }
}
export class NotFoundRequestException extends ApplicationException {
  constructor(message: string = "NotFoundRequest", cause?: unknown) {
    super(message, 404, cause);
  }
}
export class ForBiddenRequestException extends ApplicationException {
  constructor(message: string = "ForBiddenRequest", cause?: unknown) {
    super(message, 403, cause);
  }
}
export class UnUthorizedRequestException extends ApplicationException {
  constructor(message: string = "UnUthorizedRequest", cause?: unknown) {
    super(message, 401, cause);
  }
}
