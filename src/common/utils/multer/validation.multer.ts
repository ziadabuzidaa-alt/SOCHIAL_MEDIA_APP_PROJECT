import { type Request } from "express";
import { BadRequestException } from "../../exceptions";
import { FileFilterCallback } from "multer";

export const fileFeildValidation = {
  Image: ["image/jpeg", "image/jpg", "image/png"],
  video: ["video/mp4"],
};

export const fileFilter = (validation: string[]) => {
  return function (
    req: Request,
    file: Express.Multer.File,
    callback: FileFilterCallback,
  ) {
    if (!validation.includes(file.mimetype)) {
      return callback(new BadRequestException("Invalid File Format"));
    }
    return callback(null, true);
  };
};
