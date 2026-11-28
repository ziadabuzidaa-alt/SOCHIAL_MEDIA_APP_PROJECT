import crypto from "node:crypto";
import { BadRequestException } from "../../exceptions";
import { ENC_SECRET_KEY, IV_LENGTH } from "../../../config/config";

export const generateEncryption = (plaintext: string): string => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-cbc", ENC_SECRET_KEY, iv);

  let cipherText = cipher.update(plaintext, "utf-8", "hex");
  cipherText += cipher.final("hex");

  return `${iv.toString("hex")}:${cipherText}`;
};

export const generateDecryption = (cipherText: string): string => {
  const [iv, encryption] = cipherText.split(":");
  if (!iv || !encryption) {
    throw new BadRequestException("Invalid encryption parts");
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-cbc",
      ENC_SECRET_KEY,
      Buffer.from(iv, "hex"),
    );
    let plaintext = decipher.update(encryption, "hex", "utf-8");
    plaintext += decipher.final("utf-8");
    return plaintext;
  } catch {
    throw new BadRequestException("Invalid encryption data");
  }
};
