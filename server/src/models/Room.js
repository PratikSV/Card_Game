import mongoose from 'mongoose';

const roomPlayerSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    username: { type: String, required: true, trim: true },
    seatIndex: { type: Number, required: true, min: 0, max: 3 },
    seat: { type: String, enum: ['south', 'east', 'north', 'west'], required: true },
    team: { type: String, enum: ['A', 'B'], required: true },
    isReady: { type: Boolean, default: false },
    isBot: { type: Boolean, default: false },
    socketId: { type: String, default: null },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 6,
      maxlength: 6,
      index: true,
    },
    hostId: { type: String, required: true },
    players: {
      type: [roomPlayerSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: 'A room can have at most 4 players.',
      },
    },
    status: {
      type: String,
      enum: ['waiting', 'playing', 'finished'],
      default: 'waiting',
    },
    roundNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    sessionScores: {
      winsA: { type: Number, default: 0 },
      winsB: { type: Number, default: 0 },
      mendicotsA: { type: Number, default: 0 },
      mendicotsB: { type: Number, default: 0 },
      tensA: { type: Number, default: 0 },
      tensB: { type: Number, default: 0 },
    },
    matchSaved: {
      type: Boolean,
      default: false,
    },
    gameConfig: {
      allowBots: { type: Boolean, default: false },
      trumpRule: { type: String, default: 'cut_hukum' },
      scoring: { type: String, default: '3_tens_7_tricks' },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const Room = mongoose.models.Room || mongoose.model('Room', roomSchema);
