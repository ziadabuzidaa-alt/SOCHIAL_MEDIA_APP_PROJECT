import { EventEmitter } from "node:events";
export const emailEvent = new EventEmitter({});

emailEvent.on("sendEmail", async (fn) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await fn();
      return;
    } catch (error) {
      console.log(`Email attempt ${attempt} failed: ${error}`);
      if (attempt === 3) console.log("Email failed after 3 attempts");
    }
  }
});
