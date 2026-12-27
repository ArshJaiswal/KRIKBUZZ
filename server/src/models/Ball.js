import mongoose from 'mongoose';

const wicketSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['bowled', 'caught', 'lbw', 'runout', 'stumped', 'hitwicket'], required: true },
    playerOut: { type: String, required: true },
    fielder: { type: String, default: null },
  },
  { _id: false }
);

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    cycle: { type: Number, required: true },
    seq: { type: Number, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    ball: { type: Number, required: true },
    isLegal: { type: Boolean, required: true, default: true },
    batter: { type: String, required: true },
    nonStriker: { type: String, default: '' },
    bowler: { type: String, required: true },
    runsBat: { type: Number, required: true, default: 0 },
    extraType: { type: String, enum: [null, 'wide', 'noball', 'bye', 'legbye'], default: null },
    extraRuns: { type: Number, required: true, default: 0 },
    wicket: { type: wicketSchema, default: null },
    commentary: { type: String, default: '' },
    label: { type: String, default: '0' },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, cycle: 1, innings: 1, over: 1 });

export const Ball = mongoose.models.Ball || mongoose.model('Ball', ballSchema);
