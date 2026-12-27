import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    shortName: { type: String, required: true },
    color: { type: String, default: '#22C55E' },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    venue: { type: String, default: 'IS Bindra Stadium, Mohali' },
    format: { type: String, default: 'T20 Mini' },
    oversPerInnings: { type: Number, default: 6 },
    teams: {
      type: [teamSchema],
      default: [
        { name: 'Punjab Panthers', shortName: 'PP', color: '#FBBF24' },
        { name: 'Mumbai Mavericks', shortName: 'MM', color: '#38BDF8' },
      ],
    },
    status: { type: String, enum: ['live', 'paused', 'upcoming', 'completed'], default: 'live' },
    cycle: { type: Number, default: 1 },
    innings: { type: Number, default: 1 },
    lastSeq: { type: Number, default: 0 },
    scriptIndex: { type: Number, default: 0 },
    currentOver: { type: Number, default: 0 },
    openOver: { type: Number, default: 1 },
    target: { type: Number, default: null },
    battingTeam: { type: String, default: 'Punjab Panthers' },
    bowlingTeam: { type: String, default: 'Mumbai Mavericks' },
    result: { type: String, default: null },
  },
  { timestamps: true }
);

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);
