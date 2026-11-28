import mongoose, { Types, UpdateQuery } from "mongoose";
import { ReactionEnum } from "../../common";
import { IComment } from "../../common/interfaces/comment.interface";

const commentSchema = new mongoose.Schema<IComment>(
  {
    content: {
      type: String,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    attachments: { type: [String] },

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
    postId: { type: Types.ObjectId, ref: "POSTS", required: true },
    commentId: { type: Types.ObjectId, ref: "COMMENT" },
    deletedAt: { type: Date },
    restoredAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strict: true,
    strictQuery: true,
    collection: "COMMENTS",
  },
);

commentSchema.pre(["deleteOne", "findOneAndDelete"], function () {
  const query = this.getQuery();
  if (query.force === true) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ deletedAt: { $exists: true }, ...query });
  }

  console.log(this.getQuery());
});

commentSchema.pre(["find", "findOne"], function () {
  const { paranoid, ...query } = this.getQuery();
  if (paranoid === false) {
    this.setQuery(query);
  } else {
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

commentSchema.pre(["updateOne", "findOneAndUpdate"], function () {
  const update = this.getUpdate() as UpdateQuery<IComment>;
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

export const commentModel =
  (mongoose.models.COMMENT as mongoose.Model<IComment>) ||
  mongoose.model<IComment>("COMMENT", commentSchema);
