import { ISTORY } from "../../common";
import { storyModel } from "../model";
import { DatabaseRepository } from "./base.repository";

export class StoryRepository extends DatabaseRepository<ISTORY> {
  constructor() {
    super(storyModel);
  }
}
