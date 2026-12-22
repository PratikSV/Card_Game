import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    termsAcceptedVersion: {
      type: String,
      required: true,
    },
    termsAcceptedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    stats: {
      played: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      mendicots: { type: Number, default: 0 },
      tensCaptured: { type: Number, default: 0 },
      score: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    username: this.username,
    email: this.email,
    termsAcceptedVersion: this.termsAcceptedVersion,
    termsAcceptedAt: this.termsAcceptedAt,
    stats: this.stats,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
