import {
  type NextFunction,
  type Request,
  type Response,
  Router,
} from "express";
import { authentication, validation } from "../../middleware";
import { cloudFileUpload } from "../../common/utils/multer";
import * as validators from "./story.validation";
import { fileFeildValidation } from "../../common/utils/multer/validation.multer";
import storyService from "./story.service";
import { successResponse } from "../../common";

const router = Router();

router.post(
  "/createStory",
  authentication(),
  cloudFileUpload({ validation: fileFeildValidation.Image }).array(
    "attachments",
    2,
  ),
  validation(validators.createStory),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await storyService.createStory(
      { ...req.body, files: req.files },
      req.user,
    );
    return successResponse({
      res,
      status: 201,
      message: "Story Created Successfully",
      data,
    });
  },
);

export default router;
