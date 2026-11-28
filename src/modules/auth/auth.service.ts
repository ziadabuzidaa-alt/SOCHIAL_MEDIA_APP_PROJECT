import { OAuth2Client, TokenPayload } from "google-auth-library";
import {
  BadRequestException,
  ConflictRequestException,
  IUser,
  NotFoundRequestException,
  ProviderEnum,
  RedisService,
  redisServices,
  tokenService,
} from "../../common";
import { EmailEnum } from "../../common/enums/email.enums";
import { emailEvent, emailTemplate, sendEmail } from "../../common/utils/email";
import { createNumberOtp } from "../../common/utils/otp/otp";

import { compareHash, generateHash } from "../../common/utils/security";
import { UserRepository } from "../../DB/repository";
import { LoginDto, SignupDto } from "./auth.dto";
import { ILoginResponse } from "./auth.entity";
import { AUDIENCE_CLIENT } from "../../config/config";
import {
  notificationService,
  NotificationService,
} from "../../common/services/notification.services";

export class AuthenticationService {
  private readonly userRepository: UserRepository;
  private readonly notification: NotificationService;
  private readonly redis: RedisService;
  private readonly TokenService: tokenService;
  constructor() {
    this.userRepository = new UserRepository();
    this.redis = redisServices;
    this.notification = notificationService;
    this.TokenService = new tokenService();
  }
  private async sendEmailOtp({
    email,
    subject = EmailEnum.CONFIRM_EMAIL,
    title = "Confirm Email",
  }: {
    email: string;
    subject?: EmailEnum;
    title?: string;
  }) {
    const blockKey = this.redis.blockOtpKey({ email, subject });
    const otpKey = this.redis.otpKey({ email, subject });
    const maxKey = this.redis.maxAttemptOtpKey({ email, subject });
    const blockedTTL = await this.redis.ttl(blockKey);
    if (blockedTTL > 0) {
      throw new BadRequestException(
        `Sorry, you are blocked. Please try again after ${blockedTTL} seconds`,
      );
    }
    const remainingOtpTTL = await this.redis.ttl(otpKey);
    if (remainingOtpTTL > 0) {
      throw new BadRequestException(
        `Your OTP is still active. Try again after ${remainingOtpTTL} seconds`,
      );
    }

    const maxTrial = Number(await this.redis.get(maxKey)) || 0;
    if (maxTrial >= 3) {
      await this.redis.set({ key: blockKey, value: "1", ttl: 7 * 60 });
      await this.redis.deleteKey(maxKey);
      throw new BadRequestException("You have reached the max trial");
    }

    const code = await createNumberOtp();
    await this.redis.set({
      key: otpKey,
      value: await generateHash({ plaintext: `${code}` }),
      ttl: 120,
    });

    emailEvent.emit("sendEmail", async () => {
      await sendEmail({
        to: email,
        subject,
        html: emailTemplate({ code, title }),
      });
      const attempts = await this.redis.incr(maxKey);
      if (attempts === 1)
        await this.redis.expire({ key: maxKey, ttl: 10 * 60 });
    });
  }

  public login = async (
    inputs: LoginDto,
    issuer: string,
  ): Promise<ILoginResponse> => {
    const { email, password, FCM } = inputs;
    const user = await this.userRepository.findOne({
      filter: { email, confirmEmail: { $exists: true } },
    });
    if (!user) {
      throw new NotFoundRequestException("Invalid Login Credintials");
    }
    if (
      !(await compareHash({ plaintext: password, ciphertext: user.password }))
    ) {
      throw new NotFoundRequestException("Invalid Login Credintials");
    }
    if (FCM) {
      await this.redis.addFCM(user._id, FCM);
      const tokens = await this.redis.getFCMs(user._id);
      await this.notification.sendNotifications({
        tokens,
        data: {
          title: "Login at Sochial App",
          body: `New Login at ${new Date().toLocaleString()}`,
        },
      });
    }
    return await this.TokenService.createLoginCredentials(user, issuer);
  };
  public signup = async (inputs: SignupDto): Promise<IUser> => {
    const { email, password, username, phone } = inputs;
    const checkUserExists = await this.userRepository.findOne({
      filter: { email },
      options: { lean: true },
    });
    if (checkUserExists) {
      throw new BadRequestException("User already exists");
    }
    const newUser = await this.userRepository.createOne({
      data: {
        email,
        password,
        username,
        phone,
      },
    });
    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Confirm Email",
    });
    return newUser;
  };
  public confirmEmail = async ({
    email,
    otp,
  }: {
    email: string;
    otp: string;
  }): Promise<void> => {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM,
      },
    });
    if (!account) throw new NotFoundRequestException("No Matching Account");
    const hashOtp = await this.redis.get(this.redis.otpKey({ email }));
    if (!hashOtp) throw new NotFoundRequestException("Expired OTP");
    if (!(await compareHash({ plaintext: `${otp}`, ciphertext: hashOtp }))) {
      throw new ConflictRequestException("Invalid OTP");
    }
    account.confirmEmail = new Date();
    await account.save();
    await this.redis.deleteKey(
      await this.redis.keys(this.redis.otpKey({ email })),
    );
  };
  public resendConfirmEmail = async ({ email }: { email: string }) => {
    const user = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM,
      },
    });
    if (!user) {
      throw new NotFoundRequestException("Invalid Account");
    }
    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "re-Send Confirm Email",
    });
  };
  public async resendForgetPasswordCode({ email }: { email: string }) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });
    if (!account) {
      throw new NotFoundRequestException("Invalid Account Info");
    }
    await this.sendEmailOtp({
      email,
      subject: EmailEnum.FORGET_PASSWORD,
      title: "Forget Password",
    });
    return;
  }
  public async verifyForgetPasswordCode({
    email,
    otp,
  }: {
    email: string;
    otp: string;
  }) {
    const hashOTP = await this.redis.get(
      this.redis.otpKey({ email, subject: EmailEnum.FORGET_PASSWORD }),
    );
    if (!hashOTP) {
      throw new NotFoundRequestException("Expired OTP");
    }
    if (!(await compareHash({ plaintext: `${otp}`, ciphertext: hashOTP }))) {
      throw new ConflictRequestException("Invalid OTP");
    }
    return;
  }
  public async resetForgetPassword({
    email,
    otp,
    password,
  }: {
    email: string;
    otp: string;
    password: string;
  }) {
    await this.verifyForgetPasswordCode({ email, otp });
    const user = await this.userRepository.findOneAndUpdate({
      filter: {
        email,
        confirmEmail: { $exists: true },
        provider: ProviderEnum.SYSTEM,
      },
      update: {
        password: await generateHash({ plaintext: password }),
        changeCredentialsTime: new Date(),
      },
    });
    if (!user) {
      throw new NotFoundRequestException("not Matched Account");
    }
    const otpKeys = await this.redis.keys(
      this.redis.otpKey({ email, subject: EmailEnum.FORGET_PASSWORD }),
    );
    const tokenKeys = await this.redis.keys(
      this.redis.baseRevokeTokenKey(user._id),
    );
    await this.redis.deleteKey([...tokenKeys, ...otpKeys]);
    return;
  }
  private async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();
    let payload: TokenPayload | undefined;
    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: AUDIENCE_CLIENT,
      });
      payload = ticket.getPayload();
    } catch {
      throw new BadRequestException("Invalid Google token");
    }

    if (!payload?.email_verified) {
      throw new BadRequestException("Fail To verify By Google");
    }
    return payload;
  }

  public async loginWithGmail(
    idToken: string,
    issuer: string,
  ): Promise<ILoginResponse> {
    const payload = await this.verifyGoogleAccount(idToken);

    const user = await this.userRepository.findOne({
      filter: { email: payload.email as string, provider: ProviderEnum.GOOGLE },
    });
    if (!user) {
      throw new NotFoundRequestException("User Not Found");
    }

    return await this.TokenService.createLoginCredentials(user, issuer);
  }

  signupWithGmail = async (idToken: string, issuer: string) => {
    const payload = await this.verifyGoogleAccount(idToken);

    const checkEmailExist = await this.userRepository.findOne({
      filter: { email: payload.email as string },
    });

    if (checkEmailExist) {
      if (checkEmailExist.provider != ProviderEnum.GOOGLE) {
        throw new ConflictRequestException("Invalid Login Provider");
      }
      return {
        status: 200,
        message: "Done-login",
        credentials: await this.TokenService.createLoginCredentials(
          checkEmailExist,
          issuer,
        ),
      };
    }

    const user = await this.userRepository.create({
      data: {
        firstName: payload.given_name as string,
        lastName: payload.family_name as string,
        email: payload.email as string,
        profilePicture: payload.picture as string,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      },
    });

    return {
      message: "Done-signup",
      status: 201,
      credentials: await this.TokenService.createLoginCredentials(user, issuer),
    };
  };
}
export default new AuthenticationService();
