import { initializeApp, cert, App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export class NotificationService {
  private client: App;

  constructor() {
    const serviceAccount = JSON.parse(
      readFileSync(
        resolve(
          "./src/config/sochialapp-f76f2-firebase-adminsdk-fbsvc-82af0cf9f5.json",
        ),
        "utf-8",
      ),
    );

    this.client = initializeApp({
      credential: cert(serviceAccount),
    });
  }

  async sendNotification({
    token,
    data,
  }: {
    token: string;
    data: { title: string; body: string };
  }) {
    return await getMessaging(this.client).send({
      token,
      data: { title: data.title, body: data.body },
    });
  }
  async sendNotifications({
    tokens,
    data,
  }: {
    tokens: string[];
    data: { title: string; body: string };
  }) {
    await Promise.allSettled(
      tokens.map((token) => {
        return this.sendNotification({ token, data });
      }),
    );
  }
}

export const notificationService = new NotificationService();
