import multer from "multer";
import { StorageEnum } from "../../enums/storage.enums";
import { type Request } from "express";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { fileFilter } from "./validation.multer";
export const cloudFileUpload = ({
  storageApproach = StorageEnum.MEMORY,
  validation = [],
  maxsize = 2,
}: {
  storageApproach?: StorageEnum;
  validation?: string[];
  maxsize?: number;
}) => {
  const storage =
    storageApproach == StorageEnum.MEMORY
      ? multer.memoryStorage()
      : multer.diskStorage({
          destination: function (
            req: Request,
            file: Express.Multer.File,
            callback: (error: Error | null, destination: string) => void,
          ) {
            callback(null, tmpdir());
          },
          filename: function (
            req: Request,
            file: Express.Multer.File,
            callback: (error: Error | null, destination: string) => void,
          ) {
            callback(null, `${randomUUID()}__${file.originalname}`);
          },
        });
  return multer({
    fileFilter: fileFilter(validation),
    storage,
    limits: { fieldSize: maxsize * 1024 * 1024 },
  });
};
