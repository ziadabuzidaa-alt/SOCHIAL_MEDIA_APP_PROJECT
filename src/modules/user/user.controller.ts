import { NextFunction, Request, Response, Router } from "express";
import { IUser, successResponse } from "../../common";
import userService from "./user.service";
import { authentication } from "../../middleware";
import { HydratedDocument, Types } from "mongoose";
import { IRotateTokenResponse } from "../auth/auth.entity";
import { fileFeildValidation } from "../../common/utils/multer/validation.multer";
import { cloudFileUpload } from "../../common/utils/multer";
import { StorageEnum } from "../../common/enums/storage.enums";
import { chatRouter } from "../../common/utils/chat";
const router = Router();
router.use("/:userId/chat", authentication(), chatRouter);
router.patch(
  "/profile-image",
  authentication(),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.profileImage({ user: req.user }, req.body);
    return successResponse({
      res,
      data,
    });
  },
);

router.patch(
  "/profile-Cover-Images",
  authentication(),
  cloudFileUpload({
    storageApproach: StorageEnum.DISK,
    validation: fileFeildValidation.Image,
  }).array("attachments", 2),
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await userService.profileCoverImages({
      files: req.files as Express.Multer.File[],
      user: req.user as HydratedDocument<IUser>,
    });
    return successResponse({
      res,
      data: { files: req.files, profilePicture: data.profileCoverPicture },
    });
  },
);
router.get(
  "/profile",
  authentication(),
  async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    let data = await userService.profile(req.user);
    return successResponse({ res, data });
  },
);
router.post(
  "/logout",
  authentication(),
  async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    let data = await userService.logout(
      req.body,
      req.user,
      req.decoded as { jti: string; iat: number; sub: string | Types.ObjectId },
    );
    return successResponse({ res, data });
  },
);
router.get(
  "/users",
  authentication(),
  async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    let data = await userService.users();
    return successResponse({ res, data });
  },
);
router.post(
  "/rotateToken",
  authentication(),
  async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    let data = await userService.rotateToken(
      req.user,
      req.decoded as { jti: string; iat: number; sub: string | Types.ObjectId },
      `${req.protocol}://${req.host}`,
    );
    return successResponse<IRotateTokenResponse>({ res, data });
  },
);
router.delete(
  "/delete/profile",
  authentication(),
  async (req: Request, res: Response, next: NextFunction) => {
    let account = await userService.deleteProfile(req.user);
    return successResponse({
      res,
      message: "Account Deleted Successfully👌",
      data: { account },
    });
  },
);
export default router;
