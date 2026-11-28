import {
  DeleteObjectCommand,
  DeleteObjectCommandOutput,
  DeleteObjectsCommand,
  DeleteObjectsCommandOutput,
  GetObjectCommand,
  GetObjectCommandOutput,
  ListObjectsV2Command,
  ListObjectsV2CommandOutput,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { StorageEnum, UploadEnums } from "../enums/storage.enums";
import {
  APPLICATION_NAME,
  AWS_ACCESS_KEY_ID,
  AWS_BUCKET_NAME,
  AWS_EXPIRES_IN,
  AWS_REGION,
  AWS_SECRET_ACCESS_KEY,
} from "../../config/config";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { BadRequestException, NotFoundRequestException } from "../exceptions";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class s3Services {
  private client: S3Client;
  constructor() {
    this.client = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  public async UploadAsset({
    storageApproach = StorageEnum.MEMORY,
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    file,
    ACL = ObjectCannedACL.private,
    ContentType,
  }: {
    storageApproach?: StorageEnum;
    Bucket?: string;
    path?: string;
    file: Express.Multer.File;
    ACL?: ObjectCannedACL;
    ContentType?: string | undefined;
  }) {
    const command = new PutObjectCommand({
      Bucket,
      Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
      ACL,
      Body:
        storageApproach === StorageEnum.MEMORY
          ? file.buffer
          : createReadStream(file.path),
      ContentType: file.mimetype || ContentType,
    });
    if (!command.input?.Key) {
      throw new BadRequestException("Fail to upload this asset");
    }
    console.log(command);

    await this.client.send(command);

    return command.input?.Key;
  }
  public async UploadLargeAssests({
    storageApproach = StorageEnum.DISK,
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    file,
    ACL = ObjectCannedACL.private,
    ContentType,
    partSize = 5,
  }: {
    storageApproach?: StorageEnum;
    Bucket?: string;
    path?: string;
    file: Express.Multer.File;
    ACL?: ObjectCannedACL;
    ContentType?: string | undefined;
    partSize?: number;
  }): Promise<string> {
    const uploadFile = new Upload({
      client: this.client,
      params: {
        Bucket,
        Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
        ACL,
        Body:
          storageApproach === StorageEnum.MEMORY
            ? file.buffer
            : createReadStream(file.path),
        ContentType: file.mimetype || ContentType,
      },
      partSize: partSize * 1024 * 1024,
    });
    uploadFile.on("httpUploadProgress", ({ loaded, total }) => {
      if (loaded && total) {
        console.log(`Upload: ${((loaded / total) * 100).toFixed(1)}%`);
      }
    });
    let result = await uploadFile.done();
    if (!result.Key) {
      throw new BadRequestException("fail to upload this Assest");
    }
    return result.Key;
  }
  public async UploadAssets({
    storageApproach = StorageEnum.MEMORY,
    UploadTypes = UploadEnums.SMALL,
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    files,
    ACL = ObjectCannedACL.private,
    ContentType,
  }: {
    storageApproach?: StorageEnum;
    UploadTypes?: UploadEnums;
    Bucket?: string;
    path?: string;
    files: Express.Multer.File[];
    ACL?: ObjectCannedACL;
    ContentType?: string;
  }): Promise<string[]> {
    let urls: string[] = [];
    if (UploadTypes === UploadEnums.LARGE) {
      const data = await Promise.all(
        files.map((file) => {
          return this.UploadLargeAssests({
            storageApproach,
            ContentType,
            path,
            file,
            ACL,
            Bucket,
          });
        }),
      );
      urls = data.map((ele) => ele);
    } else {
      urls = await Promise.all(
        files.map((file) => {
          return this.UploadAsset({
            storageApproach,
            ContentType,
            path,
            file,
            ACL,
            Bucket,
          });
        }),
      );
    }
    return urls;
  }
  public async createPreSignedLink({
    Bucket = AWS_BUCKET_NAME,
    path = "general",
    expiresIn = AWS_EXPIRES_IN,
    ContentType,
    OriginalName,
  }: {
    Bucket?: string;
    path?: string;
    expiresIn?: number;
    ContentType: string | undefined;
    OriginalName: string;
  }) {
    const command = new PutObjectCommand({
      Bucket,
      Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${OriginalName}`,
      ContentType,
    });
    if (!command.input?.Key) {
      throw new BadRequestException("Fail to upload this asset");
    }
    const url = await getSignedUrl(this.client, command, { expiresIn });
    return { url, Key: command.input.Key };
  }
  public async getAssest({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
    });
    return await this.client.send(command);
  }
  public async getAssestURL({
    Bucket = AWS_BUCKET_NAME,
    Key,
    expiresIn = AWS_EXPIRES_IN,
    download,
    fileName,
  }: {
    Bucket?: string;
    Key: string;
    expiresIn?: number;
    download: string;
    fileName: string;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentDisposition:
        download === "true"
          ? `attachment; filename="${fileName || Key.split("/").pop()}"`
          : undefined,
    });
    const url = getSignedUrl(this.client, command, { expiresIn });
    return url;
  }
  public async deleteFile({
    Bucket = AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<DeleteObjectCommandOutput> {
    const command = new DeleteObjectCommand({
      Bucket,
      Key,
    });
    return await this.client.send(command);
  }
  public async deleteFiles({
    Bucket = AWS_BUCKET_NAME,
    Keys,
  }: {
    Bucket?: string;
    Keys: { Key: string }[];
  }): Promise<DeleteObjectsCommandOutput> {
    const command = new DeleteObjectsCommand({
      Bucket,
      Delete: {
        Objects: Keys,
        Quiet: false,
      },
    });
    return await this.client.send(command);
  }
  public async ListFolderDir({
    Bucket = AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<ListObjectsV2CommandOutput> {
    const command = new ListObjectsV2Command({
      Bucket,
      Prefix: `${APPLICATION_NAME}/${Prefix}`,
    });
    return await this.client.send(command);
  }
  async deleteFolderByPrefix({
    Bucket = AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<DeleteObjectsCommandOutput> {
    const result = await this.ListFolderDir({ Bucket, Prefix });
    const Keys = result.Contents?.map((ele) => {
      return { Key: ele.Key };
    }) as { Key: string }[];
    if (!result.Contents?.length) {
      throw new NotFoundRequestException("There Is No Content To Delete 🔔");
    }
    return await this.deleteFiles({ Bucket, Keys });
  }
}
export default new s3Services();
