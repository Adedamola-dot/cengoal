import mongoose from 'mongoose';
import { assignmentRepository } from '../repositories/assignment.repository.js';
import { courseRepository } from '../repositories/course.repository.js';
import { AppError } from '../utils/AppError.js';
import type { IAssignment } from '../models/Assignment.js';

export class AssignmentService {
  async create(data: any): Promise<IAssignment> {
    const course = await courseRepository.findByCode(data.courseCode);
    if (!course) throw new AppError('Course not found', 404);

    return assignmentRepository.create({
      courseId: course._id,
      title: data.title,
      question: data.question,
      referenceAnswerUrl: data.referenceAnswerUrl,
      deadline: new Date(data.deadline),
      createdBy: new mongoose.Types.ObjectId(data.createdBy),
    });
  }

  async getByCourse(courseCode: string): Promise<IAssignment[]> {
    const course = await courseRepository.findByCode(courseCode);
    if (!course) throw new AppError('Course not found', 404);
    return assignmentRepository.findByCourse(course._id.toString());
  }

  async submit(assignmentId: string, studentName: string, studentId: string, answerFileUrl: string): Promise<IAssignment | null> {
    const assignment = await assignmentRepository.findById(assignmentId);
    if (!assignment) throw new AppError('Assignment not found', 404);

    // Check if student already submitted
    const alreadySubmitted = assignment.submissions.find(
      (sub) => sub.studentId.toString() === studentId
    );
    if (alreadySubmitted) throw new AppError('You have already submitted this assignment', 400);

    const submission = {
      studentId: new mongoose.Types.ObjectId(studentId),
      studentName,
      answerFileUrl,
      submittedAt: new Date(),
      status: 'submitted',
    };

    return assignmentRepository.addSubmission(assignmentId, submission);
  }

  async grade(assignmentId: string, studentId: string, score: number): Promise<IAssignment | null> {
    if (score < 0 || score > 100) throw new AppError('Score must be between 0 and 100', 400);
    return assignmentRepository.gradeSubmission(assignmentId, studentId, score);
  }
}

export const assignmentService = new AssignmentService();