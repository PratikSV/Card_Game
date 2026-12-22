import mongoose from 'mongoose';

const moveSchema = new mongoose.Schema(
  {
    seat: {
      type: String,
      enum: ['south', 'east', 'north', 'west'],
      required: true,
    },
    cardId: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clientMatchId: {
      type: String,
      required: true,
      trim: true,
    },
    mode: {
      type: String,
      enum: ['solo'],
      default: 'solo',
      required: true,
    },
    startingLeader: {
      type: String,
      enum: ['south', 'east', 'north', 'west'],
      required: true,
    },
    deal: {
      south: [{ type: String, required: true }],
      east: [{ type: String, required: true }],
      north: [{ type: String, required: true }],
      west: [{ type: String, required: true }],
    },
    moves: {
      type: [moveSchema],
      required: true,
    },
    winner: {
      type: String,
      enum: ['A', 'B'],
      required: true,
    },
    isMendicot: {
      type: Boolean,
      default: false,
    },
    trumpSuit: {
      type: String,
      enum: ['spades', 'hearts', 'diamonds', 'clubs', null],
      default: null,
    },
    scores: {
      tensA: { type: Number, required: true },
      tensB: { type: Number, required: true },
      tricksA: { type: Number, required: true },
      tricksB: { type: Number, required: true },
    },
  },
  { timestamps: true }
);

// Prevent duplicate saves for the same user + clientMatchId
matchSchema.index({ userId: 1, clientMatchId: 1 }, { unique: true });

export const Match = mongoose.model('Match', matchSchema);
