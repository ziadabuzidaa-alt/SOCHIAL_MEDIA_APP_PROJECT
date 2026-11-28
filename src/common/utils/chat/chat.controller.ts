import { NextFunction, Request, Response, Router } from "express";
import { successResponse } from "../../response";
import { chatService } from "./chat.service";
import { authentication, validation } from "../../../middleware";
import * as validators from "./chat.validation";
import { cloudFileUpload } from "../multer";
import { fileFeildValidation } from "../multer/validation.multer";

const app = Router({ mergeParams: true });

app.get(
  "/",
  validation(validators.getChat),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await chatService.getChat(
      req.params.userId as string,
      req.user,
      req.query as { page?: number; size?: number },
    );
    return successResponse({
      res,
      message: "The Messages:",
      status: 200,
      data,
    });
  },
);

app.post(
  "/group",
  authentication(),
  cloudFileUpload({ validation: fileFeildValidation.Image }).single(
    "attachment",
  ),
  validation(validators.createGroup),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await chatService.createGroup(
      req.body,
      req.file as Express.Multer.File,
      req.user,
    );
    return successResponse({ res, data });
  },
);

app.get(
  "/group/:groupId",
  validation(validators.getGroup),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await chatService.getGroup(
      req.params.groupId as string,
      req.user,
      req.query as { page?: number; size?: number },
    );
    return successResponse({ res, data });
  },
);

export default app;
