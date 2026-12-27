import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    matchId: { type: String, required: true },
    cycle: { type: Number, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    bucket: { type: String, enum: ['0-5', '6-10', '11+'], required: true },
    actualRuns: { type: Number, default: null },
    actualBucket: { type: String, default: null },
    points: { type: Number, default: null },
    scoredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

predictionSchema.index(
  { userId: 1, matchId: 1, cycle: 1, innings: 1, over: 1 },
  { unique: true }
);
predictionSchema.index({ matchId: 1, cycle: 1, innings: 1, over: 1 });
predictionSchema.index({ matchId: 1, points: 1 });

export const Prediction = mongoose.models.Prediction || mongoose.model('Prediction', predictionSchema);
