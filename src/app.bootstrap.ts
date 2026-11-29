import express, { Request } from "express";
import { authRouter, postRouter, userRouter } from "./modules";
import { authentication, globalErrorHandler } from "./middleware";
import { ORIGINS, port } from "./config/config";
import { connectDB } from "./DB";
import { redisServices } from "./common/services";
import cors, { CorsOptions } from "cors";
import { promisify } from "node:util";
import { pipeline } from "node:stream";
import s3Services from "./common/services/s3.services";
import { successResponse } from "./common";
import { commentRouter } from "./modules/comment";
import { storyRouter } from "./modules/story";
import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./common/graphql";
import { RealtimeGateway } from "./common/utils/gateway";
import { chatRouter } from "./common/utils/chat";
import helmet from "helmet";
import chalk from "chalk";
import geoip from "geoip-lite";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import morgan from "morgan";

const s3WriteStream = promisify(pipeline);

const bootstrap = async (): Promise<void> => {
  const app: express.Express = express();

  app.set("trust proxy", 1);

  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      if (!origin || ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not Authorized Origin"));
      }
    },
  };

  const limmiter = rateLimit({
    windowMs: 2 * 60 * 1000,
    limit: async (req: Request) => {
      const geo = geoip.lookup(req.ip ?? "");
      return geo?.country === "EG" ? 5 : 20;
    },
    legacyHeaders: true,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    requestPropertyName: "rateLimit",
    handler: (req, res, next) => {
      return res.status(429).json({ message: "Too Many Requests" });
    },
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "", 56)}-${req.path}`,
  });

  app.use(express.json(), cors(), helmet(), morgan("dev"));

  app.all(
    "/graphql",
    authentication(),
    createHandler({
      schema: schema,
      context: (req) => ({ user: req.raw.user, decoded: req.raw.decoded }),
    }),
  );

  app.use("/auth", limmiter, authRouter);
  app.use("/user", userRouter);
  app.use("/post", postRouter);
  app.use("/comment", commentRouter);
  app.use("/story", storyRouter);
  app.use("/chat", chatRouter);

  app.get(
    "/uploads/*path",
    async (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      const { download, fileName } = req.query as {
        download: string;
        fileName: string;
      };
      const { path } = req.params as { path: string[] };
      const Key = path.join("/");
      const { Body, ContentType } = await s3Services.getAssest({ Key });
      res.setHeader("Content-Type", ContentType || "application/octet-stream");
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
      if (download === "true") {
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${fileName || Key.split("/").pop()}"`,
        );
      }

      return await s3WriteStream(Body as NodeJS.ReadableStream, res);
    },
  );

  app.get(
    "/preSigned/*path",
    async (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      const { download, fileName } = req.query as {
        download: string;
        fileName: string;
      };
      const { path } = req.params as { path: string[] };
      const Key = path.join("/");
      const url = await s3Services.getAssestURL({
        Key,
        download,
        fileName,
      });
      return successResponse({ res, data: { url } });
    },
  );

  app.get(
    "/",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ): express.Response => {
      return res.status(200).json({ message: "Landing Page" });
    },
  );

  app.get(
    "/*dummy",
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ): express.Response => {
      return res.status(404).json({ message: "Invalid Routing" });
    },
  );

  app.use(globalErrorHandler);

  await connectDB();

  await redisServices.connect();

  const httpServer = app.listen(port, () => {
    console.log(`Server is Running on port....${port}🚀`);
  });
  new RealtimeGateway().initializeIo(httpServer);
  console.log(
    chalk.bgGreen(chalk.white(`Application Bootstraped Successfully👌`)),
  );
};

export default bootstrap;
