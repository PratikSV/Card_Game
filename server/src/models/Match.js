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

const matchPlayerSchema = new mongoose.Schema(
  {
    userId: { type: String, default: null },
    username: { type: String, required: true },
    seat: { type: String, enum: ['south', 'east', 'north', 'west'], required: true },
    team: { type: String, enum: ['A', 'B'], required: true },
    isBot: { type: Boolean, default: false },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    clientMatchId: {
      type: String,
      required: false,
      trim: true,
    },
    roomCode: {
      type: String,
      required: false,
      uppercase: true,
      trim: true,
      index: true,
    },
    roundNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    mode: {
      type: String,
      enum: ['solo', 'multiplayer'],
      default: 'solo',
      required: true,
    },
    startingLeader: {
      type: String,
      enum: ['south', 'east', 'north', 'west'],
      required: false,
    },
    deal: {
      south: [{ type: String }],
      east: [{ type: String }],
      north: [{ type: String }],
      west: [{ type: String }],
    },
    moves: {
      type: [moveSchema],
      default: [],
    },
    players: {
      type: [matchPlayerSchema],
      default: [],
    },
    winner: {
      type: String,
      enum: ['A', 'B'],
      required: true,
    },
    winReason: {
      type: String,
      enum: ['MENDICOT (COAT)', 'TENS', 'TRICKS'],
      default: 'TENS',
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
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate solo saves for the same user + clientMatchId
matchSchema.index(
  { userId: 1, clientMatchId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      userId: { $type: 'objectId' },
      clientMatchId: { $type: 'string' },
    },
  }
);

// Prevent duplicate multiplayer saves for the same roomCode + roundNumber
matchSchema.index(
  { roomCode: 1, mode: 1, roundNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      mode: 'multiplayer',
      roomCode: { $type: 'string' },
    },
  }
);

matchSchema.index({ 'players.userId': 1, createdAt: -1 });

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);
