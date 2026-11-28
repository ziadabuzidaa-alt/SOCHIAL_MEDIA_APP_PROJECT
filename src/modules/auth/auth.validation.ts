import { z } from "zod";
import { generalValidationFields } from "../../common";

export const login = {
  body: z.strictObject({
    email: generalValidationFields.email,
    password: generalValidationFields.password,
    FCM: generalValidationFields.FCM,
  }),
};

export const signup = {
  body: login.body
    .safeExtend({
      username: generalValidationFields.username,
      confirmPassword: generalValidationFields.confirmPassword,
      phone: generalValidationFields.phone.optional(),
    })
    .refine(
      (data) => {
        return data.password === data.confirmPassword;
      },
      { error: "confirmPassword is misMatch password" },
    ),
};

export const resendForgotPassCode = {
  body: z.strictObject({
    email: generalValidationFields.email,
  }),
};
export const reSendConfirmEmail = {
  body: z.strictObject({
    email: generalValidationFields.email,
  }),
};
export const confirmEmail = {
  body: reSendConfirmEmail.body.safeExtend({
    otp: generalValidationFields.otp,
  }),
};
export const verifyForgetPasswordCode = {
  body: reSendConfirmEmail.body.safeExtend({
    otp: generalValidationFields.otp,
  }),
};
export const resetForgetPassword = {
  body: verifyForgetPasswordCode.body.safeExtend({
    otp: generalValidationFields.otp,
    password: generalValidationFields.password,
  }),
};
