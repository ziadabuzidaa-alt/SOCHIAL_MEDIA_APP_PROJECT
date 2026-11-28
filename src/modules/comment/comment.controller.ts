import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { authentication, validation } from "../../middleware";
import { cloudFileUpload } from "../../common/utils/multer";
import { successResponse } from "../../common/response";
import * as validators from "./comment.validation";
import { fileFeildValidation } from "../../common/utils/multer/validation.multer";
import { commentServices } from "./comment.service";
import { createcommentParamsDto, replyCommentParamsDto } from "./comment.dto";
import { IComment } from "../../common/interfaces/comment.interface";
import { PaginateDto } from "../../common";

const router = Router();

router.post(
  "/:postId/createComment",
  authentication(),
  cloudFileUpload({ validation: fileFeildValidation.Image }).array(
    "attachments",
    2,
  ),
  validation(validators.createComment),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await commentServices.createComment(
      req.body,
      req.user,
      req.params as unknown as createcommentParamsDto,
    );
    return successResponse<IComment>({ res, status: 201, data });
  },
);
router.get(
  "/allComments/:postId",
  authentication(),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await commentServices.commentList(
      req.query as PaginateDto,
      { postId: req.params.postId as string },
      req.user,
    );
    return successResponse({
      res,
      status: 200,
      message: "Comments Fetched Successfully",
      data,
    });
  },
);
router.post(
  "/:postId/:commentId/reply",
  authentication(),
  cloudFileUpload({ validation: fileFeildValidation.Image }).array(
    "attachments",
    2,
  ),
  validation(validators.ReplyOnComments),
  async (req: Request, res: Response): Promise<Response> => {
    const data = await commentServices.replyOnComment(
      req.body,
      req.user,
      req.params as unknown as replyCommentParamsDto,
    );
    return successResponse<IComment>({ res, status: 201, data });
  },
);
export default router;
