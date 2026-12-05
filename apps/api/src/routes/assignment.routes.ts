import { Router } from 'express';
import { 
  createAssignment, 
  getAssignmentsByCourse, 
  submitAssignment, 
  gradeAssignment 
} from '../controllers/assignment.controller.js';
import { protect, restrictTo } from '../middlewares/auth.middleware.js';
import { upload } from '../config/multer.js';

const router = Router();

router.use(protect); // All assignment routes require login

// Get assignments for a course (Any logged-in user)
router.get('/:courseCode', getAssignmentsByCourse);

// Create assignment (Lecturer/Admin only)
router.post('/', restrictTo('lecturer', 'admin'), upload.single('file'), createAssignment);

// Student submits answer
router.post('/:id/submit', upload.single('file'), submitAssignment);

// Lecturer grades submission
router.patch('/:id/grade', restrictTo('lecturer', 'admin'), gradeAssignment);

export const assignmentRoutes = router;