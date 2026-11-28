import mongoose, { Types, UpdateQuery } from "mongoose";
import { IPost } from "../../common/interfaces/post.interface";
import { AvallibillityEnums, ReactionEnum } from "../../common";

const postSchema = new mongoose.Schema<IPost>(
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
        user: { type: Types.ObjectId, ref: "User", required: true },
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
    tags: [{ type: Types.ObjectId, ref: "User" }],
    updatedBy: { type: Types.ObjectId, ref: "User" },
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date },
    restoredAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strict: true,
    strictQuery: true,
    collection: "POSTS",
  },
);
postSchema.virtual("comments", {
  localField: "_id",
  foreignField: "postId",
  ref: "COMMENT",
});

postSchema.pre(["deleteOne", "findOneAndDelete"], function () {
  const query = this.getQuery();
  if (query.force === true) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ deletedAt: { $exists: true }, ...query });
  }
});

postSchema.pre(["find", "findOne"], function () {
  const { paranoid, ...query } = this.getQuery();
  if (paranoid === false) {
    this.setQuery(query);
  } else {
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

postSchema.pre(["updateOne", "findOneAndUpdate"], function () {
  const update = this.getUpdate() as UpdateQuery<IPost>;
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

export const postModel =
  (mongoose.models.POSTS as mongoose.Model<IPost>) ||
  mongoose.model<IPost>("POSTS", postSchema);
