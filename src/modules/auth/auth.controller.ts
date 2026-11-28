import { NextFunction, Request, Response, Router } from "express";
import authService from "./auth.service";
import { IUser, successResponse } from "../../common";
import * as authValidators from "./auth.validation";
import { validation } from "../../middleware";
import { ILoginResponse } from "./auth.entity";
const router = Router();
router.post(
  "/login",
  validation(authValidators.login),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await authService.login(
      req.body,
      `${req.protocol}://${req.host}`,
    );
    return successResponse<ILoginResponse>({
      res,
      data,
    });
  },
);

router.post(
  "/signup",
  validation(authValidators.signup),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    const data = await authService.signup(req.body);
    return successResponse<IUser>({ res, status: 201, data });
  },
);
router.post(
  "/confirmEmail",
  validation(authValidators.confirmEmail),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await authService.confirmEmail(req.body);
    return successResponse({
      res,
      status: 200,
      message: "Email Confirmed Successfully👌",
    });
  },
);
router.post(
  "/reSendConfirmEmail",
  validation(authValidators.reSendConfirmEmail),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await authService.resendConfirmEmail(req.body);
    return successResponse({
      res,
      status: 200,
      message: "otp sent🚀",
    });
  },
);
router.post(
  "/resendForgotPassCode",
  validation(authValidators.resendForgotPassCode),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await authService.resendForgetPasswordCode(req.body);
    return successResponse({
      res,
      status: 200,
      message: "otp sent🚀",
    });
  },
);
router.post(
  "/verifyForgetPasswordCode",
  validation(authValidators.verifyForgetPasswordCode),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await authService.verifyForgetPasswordCode(req.body);
    return successResponse({
      res,
      status: 200,
      message: "otp verified successfully👌",
    });
  },
);
router.post(
  "/resetForgetPassword",
  validation(authValidators.resetForgetPassword),
  async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> => {
    await authService.resetForgetPassword(req.body);
    return successResponse({
      res,
      status: 201,
      message: "password reset Successfully🌸",
    });
  },
);
router.post("/signup/gmail", async (req, res, next) => {
  const { status, message, credentials } = await authService.signupWithGmail(
    req.body.idToken,
    `${req.protocol}://${req.host}`,
  );
  return successResponse({
    res,
    status,
    message,
    data: { ...credentials },
  });
});
export default router;
