import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { authentication, validation } from "../../middleware";
import { cloudFileUpload } from "../../common/utils/multer";
import { successResponse } from "../../common/response";
import * as validators from "./post.validation";
import { postService } from "./post.service";
import { fileFeildValidation } from "../../common/utils/multer/validation.multer";
import { IUser, PaginateDto } from "../../common";
import {
  reactPostParamsDto,
  reactPostQueryDto,
  updatePostBodyDto,
  updatePostParamsDto,
} from "./post.dto";
import { HydratedDocument } from "mongoose";
const router = Router();

router.get(
  "/allPosts",
  authentication(),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await postService.postList(req.query as PaginateDto, req.user);
    return successResponse({ res, status: 200, data });
  },
);
router.post(
  "/createPost",
  authentication(),
  cloudFileUpload({ validation: fileFeildValidation.Image }).array(
    "attachments",
    2,
  ),
  validation(validators.createPost),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await postService.createPost(
      { ...req.body, files: req.files },
      req.user,
    );
    return successResponse({ res, status: 201, data });
  },
);
router.patch(
  "/:postId/updatePost",
  authentication(),
  cloudFileUpload({ validation: fileFeildValidation.Image }).array(
    "attachments",
    2,
  ),
  validation(validators.updatePost),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await postService.updatePost(
      req.body as unknown as updatePostBodyDto,
      req.params as unknown as updatePostParamsDto,
      req.user as HydratedDocument<IUser>,
    );
    return successResponse({ res, status: 200, data });
  },
);
router.patch(
  "/reactPost/:postId",
  authentication(),
  validation(validators.reactPost),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await postService.reactPost(
      req.params as unknown as reactPostParamsDto,
      req.query as unknown as reactPostQueryDto,
      req.user,
    );
    return successResponse({ res, data });
  },
);

export default router;
