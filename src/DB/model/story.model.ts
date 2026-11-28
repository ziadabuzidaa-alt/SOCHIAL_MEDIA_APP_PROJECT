import mongoose, { Types, UpdateQuery } from "mongoose";
import { AvallibillityEnums, ISTORY, ReactionEnum } from "../../common";

const storySchema = new mongoose.Schema<ISTORY>(
  {
    folderID: { type: String, required: true },
    content: {
      type: String,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    attachments: { type: [String] },
    avalibillity: {
      type: Number,
      enum: AvallibillityEnums,
      default: AvallibillityEnums.PUBLIC,
    },
    likes: [
      {
        user: { type: Types.ObjectId, ref: "USER", required: true },
        type: {
          type: Number,
          enum: Object.values(ReactionEnum).filter(
            (v) => typeof v === "number",
          ),
          required: true,
        },
        _id: false,
      },
    ],
    tags: [{ type: Types.ObjectId, ref: "USER" }],
    updatedBy: { type: Types.ObjectId, ref: "USER" },
    createdBy: { type: Types.ObjectId, ref: "USER", required: true },
    deletedAt: { type: Date },
    expiresAt: { type: Date, required: true },
    restoredAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strict: true,
    strictQuery: true,
    collection: "Story",
  },
);

storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
storySchema.pre(["deleteOne", "findOneAndDelete"], function () {
  const query = this.getQuery();
  if (query.force === true) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ deletedAt: { $exists: true }, ...query });
  }

  console.log(this.getQuery());
});

storySchema.pre(["find", "findOne"], function () {
  const { paranoid, ...query } = this.getQuery();
  if (paranoid === false) {
    this.setQuery(query);
  } else {
    this.setQuery({
      ...query,
      deletedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    });
  }
});

storySchema.pre(["updateOne", "findOneAndUpdate"], function () {
  const update = this.getUpdate() as UpdateQuery<ISTORY>;
  if (update.deletedAt) {
    this.setUpdate({ ...update, $unset: { restoredAt: 1 } });
  }

  if (update.restoredAt) {
    this.setUpdate({ ...update, $unset: { deletedAt: 1 } });
    this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } });
    return;
  }
  console.log(update);
  const { paranoid, ...query } = this.getQuery();
  if (paranoid === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

export const storyModel =
  (mongoose.models.Story as mongoose.Model<ISTORY>) ||
  mongoose.model<ISTORY>("Story", storySchema);
