import z from "zod";
import { createStory } from "./story.validation";

export type createStoryBodyDto = z.infer<typeof createStory.body>;
