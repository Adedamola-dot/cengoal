import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { FileText, UploadCloud, CheckCircle, Clock, Search } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';

export default function Assignments() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [deadline, setDeadline] = useState('');
  const [refFile, setRefFile] = useState<File | null>(null);
  const [answerFile, setAnswerFile] = useState<File | null>(null);
  const [gradingScore, setGradingScore] = useState('');

  const isLecturer = user?.role === 'lecturer' || user?.role === 'admin';

  // 1. Fetch Courses
  const { data: courses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const res = await api.get('/courses');
      return res.data.data.courses;
    },
  });

  // 2. Fetch Assignments for selected course
  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ['assignments', selectedCourse],
    queryFn: async () => {
      if (!selectedCourse) return [];
      const res = await api.get(`/assignments/${selectedCourse}`);
      return res.data.data.assignments;
    },
    enabled: !!selectedCourse,
  });

  // 3. Create Assignment (Lecturer)
  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return await api.post('/assignments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments', selectedCourse] });
      setIsCreateModalOpen(false);
      setTitle(''); setQuestion(''); setDeadline(''); setRefFile(null);
    },
  });

  // 4. Submit Assignment (Student)
  const submitMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: string, formData: FormData }) => {
      return await api.post(`/assignments/${id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments', selectedCourse] });
      setSelectedAssignment(null);
      setAnswerFile(null);
    },
  });

  // 5. Grade Assignment (Lecturer)
  const gradeMutation = useMutation({
    mutationFn: async ({ id, studentId, score }: { id: string, studentId: string, score: number }) => {
      return await api.patch(`/assignments/${id}/grade`, { studentId, score });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments', selectedCourse] });
      setGradingScore('');
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !refFile) return alert('Please select a file');
    const formData = new FormData();
    formData.append('courseCode', selectedCourse);
    formData.append('title', title);
    formData.append('question', question);
    formData.append('deadline', deadline);
    formData.append('file', refFile);
    createMutation.mutate(formData);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !answerFile) return alert('Please select a file');
    const formData = new FormData();
    formData.append('studentName', user?.name || 'Unknown');
    formData.append('file', answerFile);
    submitMutation.mutate({ id: selectedAssignment._id, formData });
  };

  const handleGrade = (assignmentId: string, studentId: string) => {
    if (!gradingScore) return;
    gradeMutation.mutate({ id: assignmentId, studentId, score: Number(gradingScore) });
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8">
      
      {/* Sidebar - Courses */}
      <div className="w-full md:w-64 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-main">Courses</h2>
          <Search className="w-4 h-4 text-text-muted" />
        </div>
        <div className="space-y-1">
          {courses?.map((course: any) => (
            <button
              key={course._id}
              onClick={() => setSelectedCourse(course.code)}
              className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                selectedCourse === course.code
                  ? 'bg-brand-50 text-brand-700 border border-brand-100'
                  : 'text-text-muted hover:bg-surface hover:text-text-main'
              }`}
            >
              <span className="block font-bold">{course.code}</span>
              <span className="block text-xs opacity-80 truncate">{course.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1">
        {!selectedCourse ? (
          <div className="h-64 flex flex-col items-center justify-center bg-surface border border-border border-dashed rounded-xl p-8 text-center">
            <FileText className="w-12 h-12 text-brand-200 mb-4" />
            <h3 className="text-lg font-medium text-text-main mb-2">Select a course</h3>
            <p className="text-text-muted text-sm max-w-sm">
              Choose a course to view or create assignments.
            </p>
          </div>
        ) : loadingAssignments ? (
          <div className="space-y-4">
            {[1, 2].map((i) => <div key={i} className="h-32 bg-surface rounded-xl border border-border animate-pulse" />)}
          </div>
        ) : (
          <div className="space-y-4">
            {isLecturer && (
              <div className="flex justify-end mb-4">
                <Button onClick={() => setIsCreateModalOpen(true)} className="w-auto flex items-center gap-2 px-4 h-9 text-xs">
                  <UploadCloud className="w-3 h-3" /> Create Assignment
                </Button>
              </div>
            )}

            {assignments?.length === 0 ? (
              <div className="p-8 text-center bg-surface border border-border border-dashed rounded-xl">
                <p className="text-text-muted">No assignments yet.</p>
              </div>
            ) : (
              assignments?.map((a: any) => {
                const hasSubmitted = a.submissions?.some((s: any) => s.studentId === user?._id);
                const mySubmission = a.submissions?.find((s: any) => s.studentId === user?._id);

                return (
                  <div key={a._id} className="bg-surface p-6 rounded-xl border border-border shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-text-main">{a.title}</h3>
                        <p className="text-sm text-text-muted mt-1">{a.question}</p>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-md border border-amber-100">
                        <Clock className="w-3 h-3" /> Due: {new Date(a.deadline).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-6 border-t border-border pt-4">
                      <a href={a.referenceAnswerUrl} target="_blank" rel="noreferrer" className="text-sm text-brand-600 hover:underline">
                        (Lecturer) View Reference Answer
                      </a>
                      
                      <div className="flex-1" />

                      {/* STUDENT VIEW */}
                      {!isLecturer && (
                        hasSubmitted ? (
                          <span className="flex items-center gap-1 text-sm text-emerald-600 font-medium">
                            <CheckCircle className="w-4 h-4" /> Submitted
                            {mySubmission.lecturerFinalScore !== undefined && ` (Score: ${mySubmission.lecturerFinalScore})`}
                          </span>
                        ) : (
                          <Button onClick={() => setSelectedAssignment(a)} className="w-auto h-8 px-4 text-xs">
                            Submit Answer
                          </Button>
                        )
                      )}

                      {/* LECTURER VIEW */}
                      {isLecturer && (
                        <span className="text-sm font-medium text-text-muted">
                          {a.submissions?.length || 0} Submissions
                        </span>
                      )}
                    </div>

                    {/* Lecturer Grading Table */}
                    {isLecturer && a.submissions?.length > 0 && (
                      <div className="mt-4 border border-border rounded-lg overflow-hidden">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-gray-50 border-b border-border">
                            <tr>
                              <th className="px-4 py-2 font-medium text-text-muted">Student</th>
                              <th className="px-4 py-2 font-medium text-text-muted">Answer</th>
                              <th className="px-4 py-2 font-medium text-text-muted">Score</th>
                            </tr>
                          </thead>
                          <tbody>
                            {a.submissions.map((sub: any) => (
                              <tr key={sub._id} className="border-b border-border last:border-0">
                                <td className="px-4 py-3">{sub.studentName}</td>
                                <td className="px-4 py-3">
                                  <a href={sub.answerFileUrl} target="_blank" rel="noreferrer" className="text-brand-500 hover:underline">
                                    View PDF
                                  </a>
                                </td>
                                <td className="px-4 py-3">
                                  {sub.status === 'graded' ? (
                                    <span className="font-bold text-emerald-600">{sub.lecturerFinalScore}/100</span>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <input 
                                        type="number" 
                                        className="w-16 h-8 px-2 border border-border rounded text-sm" 
                                        placeholder="0-100"
                                        onChange={(e) => setGradingScore(e.target.value)}
                                      />
                                      <button 
                                        onClick={() => handleGrade(a._id, sub.studentId)}
                                        className="text-xs bg-brand-50 text-brand-600 px-2 py-1.5 rounded font-medium hover:bg-brand-100"
                                      >
                                        Save
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Create Assignment Modal (Lecturer) */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title={`Create Assignment for ${selectedCourse}`}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1.5">Title</label>
            <Input required placeholder="e.g. Lab 3 Report" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1.5">Question / Instructions</label>
            <Input required placeholder="Write the assignment prompt here..." value={question} onChange={(e) => setQuestion(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1.5">Deadline</label>
            <Input required type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1.5">Reference Answer (PDF)</label>
            <input type="file" accept=".pdf" required onChange={(e) => setRefFile(e.target.files?.[0] || null)} className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100" />
          </div>
          <div className="pt-4">
            <Button type="submit" isLoading={createMutation.isPending}>Create Assignment</Button>
          </div>
        </form>
      </Modal>

      {/* Submit Assignment Modal (Student) */}
      <Modal isOpen={!!selectedAssignment} onClose={() => setSelectedAssignment(null)} title="Submit Assignment">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1.5">Your Answer (PDF)</label>
            <input type="file" accept=".pdf" required onChange={(e) => setAnswerFile(e.target.files?.[0] || null)} className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100" />
          </div>
          <div className="pt-4">
            <Button type="submit" isLoading={submitMutation.isPending}>Upload Answer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}