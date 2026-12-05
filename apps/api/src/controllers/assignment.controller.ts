import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assignmentService } from '../services/assignment.service.js';
import { AppError } from '../utils/AppError.js';
import { supabase } from '../config/supabase.js';

export const createAssignment = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  
  if (!req.file) throw new AppError('Reference Answer PDF is required', 400);

  const filename = `ref-${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`;

  // Upload Reference Answer to Supabase
  const { error } = await supabase.storage
    .from('cengoal')
    .upload(filename, req.file.buffer, {
      contentType: req.file.mimetype,
      upsert: false,
    });

  if (error) throw new AppError('Failed to upload reference answer', 500);

  const { data: publicUrlData } = supabase.storage.from('cengoal').getPublicUrl(filename);

  const assignmentData = {
    ...req.body,
    referenceAnswerUrl: publicUrlData.publicUrl,
    createdBy: userId,
  };

  const assignment = await assignmentService.create(assignmentData);
  res.status(201).json({ status: 'success', data: { assignment } });
});

export const getAssignmentsByCourse = asyncHandler(async (req: Request, res: Response) => {
  const courseCode = req.params.courseCode as string;
  if (!courseCode) throw new AppError('Course code required', 400);

  const assignments = await assignmentService.getByCourse(courseCode);
  res.status(200).json({ status: 'success', results: assignments.length, data: { assignments } });
});

export const submitAssignment = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const userId = req.user!.userId;
  const userName = req.body.studentName; // Sent from frontend

  if (!req.file) throw new AppError('Answer PDF is required', 400);

  const filename = `ans-${Date.now()}-${Math.round(Math.random() * 1e9)}.pdf`;

  // Upload Student Answer to Supabase
  const { error } = await supabase.storage
    .from('cengoal')
    .upload(filename, req.file.buffer, {
      contentType: req.file.mimetype,
      upsert: false,
    });

  if (error) throw new AppError('Failed to upload answer', 500);

  const { data: publicUrlData } = supabase.storage.from('cengoal').getPublicUrl(filename);

  const assignment = await assignmentService.submit(id, userName, userId, publicUrlData.publicUrl);
  res.status(200).json({ status: 'success', data: { assignment } });
});

export const gradeAssignment = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { studentId, score } = req.body;

  if (!studentId || score === undefined) throw new AppError('Student ID and score are required', 400);

  const assignment = await assignmentService.grade(id, studentId, Number(score));
  res.status(200).json({ status: 'success', data: { assignment } });
});