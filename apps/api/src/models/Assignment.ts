import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';

export interface ISubmission extends Document {
  studentId: mongoose.Types.ObjectId;
  studentName: string;
  answerFileUrl: string;
  submittedAt: Date;
  lecturerFinalScore?: number;
  status: 'submitted' | 'graded';
}

export interface IAssignment extends Document {
  courseId: mongoose.Types.ObjectId;
  title: string;
  question: string;
  referenceAnswerUrl: string;
  deadline: Date;
  createdBy: mongoose.Types.ObjectId;
  submissions: ISubmission[];
}

const assignmentSchema = new Schema<IAssignment>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    title: { type: String, required: true, trim: true },
    question: { type: String, required: true },
    referenceAnswerUrl: { type: String, required: true },
    deadline: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    submissions: [
      {
        studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        studentName: { type: String, required: true },
        answerFileUrl: { type: String, required: true },
        submittedAt: { type: Date, default: Date.now },
        lecturerFinalScore: { type: Number },
        status: { type: String, enum: ['submitted', 'graded'], default: 'submitted' },
      }
    ],
  },
  { timestamps: true }
);

export const Assignment = mongoose.model<IAssignment>('Assignment', assignmentSchema);