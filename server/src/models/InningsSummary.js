import mongoose from 'mongoose';

const inningsSummarySchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    cycle: { type: Number, required: true },
    innings: { type: Number, required: true },
    team: { type: String, required: true },
    runs: { type: Number, required: true },
    wickets: { type: Number, required: true },
    overs: { type: String, required: true },
    runRate: { type: Number, required: true },
    summary: { type: String, required: true },
    highlights: { type: [String], default: [] },
    source: { type: String, enum: ['llm', 'template'], default: 'template' },
  },
  { timestamps: true }
);

inningsSummarySchema.index({ matchId: 1, cycle: 1, innings: 1 }, { unique: true });

export const InningsSummary =
  mongoose.models.InningsSummary || mongoose.model('InningsSummary', inningsSummarySchema);
