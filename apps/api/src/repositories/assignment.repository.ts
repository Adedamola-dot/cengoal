import { Assignment } from '../models/Assignment.js';
import type { IAssignment } from '../models/Assignment.js';

export class AssignmentRepository {
  async create(data: Partial<IAssignment>): Promise<IAssignment> {
    return Assignment.create(data);
  }

  async findByCourse(courseId: string): Promise<IAssignment[]> {
    return Assignment.find({ courseId }).sort({ createdAt: -1 });
  }

  async findById(id: string): Promise<IAssignment | null> {
    return Assignment.findById(id);
  }

  async addSubmission(assignmentId: string, submission: any): Promise<IAssignment | null> {
    return Assignment.findByIdAndUpdate(
      assignmentId,
      { $push: { submissions: submission } },
      { new: true }
    );
  }

  async gradeSubmission(assignmentId: string, studentId: string, score: number): Promise<IAssignment | null> {
    return Assignment.findOneAndUpdate(
      { _id: assignmentId, 'submissions.studentId': studentId },
      { 
        $set: { 
          'submissions.$.lecturerFinalScore': score,
          'submissions.$.status': 'graded'
        } 
      },
      { new: true }
    );
  }
}

export const assignmentRepository = new AssignmentRepository();