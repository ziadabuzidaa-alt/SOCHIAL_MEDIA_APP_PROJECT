import mongoose, { HydratedDocument, Types, UpdateQuery } from "mongoose";
import { GenderEnum, IUser, ProviderEnum, RoleEnum } from "../../common";
import { generateEncryption, generateHash } from "../../common/utils/security";

const userSchema = new mongoose.Schema<IUser>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: {
      type: String,
      required: function (this) {
        return this.provider === ProviderEnum.SYSTEM;
      },
    },
    phone: { type: String },
    profilePicture: { type: String },
    profileCoverPicture: { type: [String] },
    slug: { type: String },
    changeCredientialsTime: { type: Date },
    gallery: [String],
    DOB: { type: Date },
    gender: { type: Number, enum: GenderEnum, default: GenderEnum.MALE },
    role: { type: Number, enum: RoleEnum, default: RoleEnum.USER },
    provider: {
      type: Number,
      enum: ProviderEnum,
      default: ProviderEnum.SYSTEM,
    },
    confirmEmail: { type: Date },
    deletedAt: Date,
    FRIENDS: [{ type: Types.ObjectId, ref: "User" }],
    restoredAt: Date,
  },
  {
    timestamps: true,
    autoIndex: true,
    optimisticConcurrency: true,
    collection: "SOCHIAL_USERS",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strict: true,
    strictQuery: true,
  },
);

userSchema
  .virtual("username")
  .set(function (value: string) {
    const [firstName, lastName] = value.split(" ");
    this.firstName = firstName as string;
    this.lastName = lastName as string;
  })
  .get(function () {
    return `${this.firstName} ${this.lastName}`;
  });

userSchema.pre(["deleteOne", "findOneAndDelete"], function () {
  const query = this.getQuery();
  if (query.force === true) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ deletedAt: { $exists: true }, ...query });
  }
});

userSchema.pre(["find", "findOne"], function () {
  const { paranoid, ...query } = this.getQuery();
  if (paranoid === false) {
    this.setQuery(query);
  } else {
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

userSchema.pre(
  "save",
  async function (this: HydratedDocument<IUser> & { wasNew: boolean }) {
    this.wasNew = this.isNew;
    if (this.password && this.isModified("password")) {
      this.password = await generateHash({ plaintext: this.password });
    }
    if (this.phone && this.isModified("phone")) {
      this.phone = await generateEncryption(this.phone);
    }
  },
);

userSchema.post("save", function () {
  console.log(this.modifiedPaths());
  console.log("Post Save", this);
});

userSchema.pre(["updateOne", "findOneAndUpdate"], function () {
  const update = this.getUpdate() as UpdateQuery<IUser>;
  if (update.deletedAt) {
    this.setUpdate({ ...update, $unset: { restoredAt: 1 } });
  }

  if (update.restoredAt) {
    this.setUpdate({ ...update, $unset: { deletedAt: 1 } });
    this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } });
    return;
  }
  const { paranoid, ...query } = this.getQuery();
  if (paranoid === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery({ ...query, deletedAt: { $exists: false } });
  }
});

export const userModel =
  (mongoose.models.User as mongoose.Model<IUser>) ||
  mongoose.model<IUser>("User", userSchema);
