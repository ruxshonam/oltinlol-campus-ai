import {
  Student,
  Teacher,
  Course,
  Lesson,
  User,
  Announcement,
  ExamQuestion,
  ExamAttempt,
  AcademyStats,
  KnowledgeLevel,
  StudyGroup,
  GroupMember,
  DailyActivityLog,
  GroupDay,
  AttendanceStatus,
  AttendanceSettings,
  SmsOutboxMessage,
  SmsGatewayInfo,
} from '../types/campus';

const TOKEN_KEY = 'campus_ai_token';

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const removeStoredToken = () => localStorage.removeItem(TOKEN_KEY);

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getStoredToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function fetchJson<T>(url: string, init?: RequestInit, fallbackError = "Ma'lumotni yuklab bo'lmadi"): Promise<T> {
  const isGet = !init?.method || init.method.toUpperCase() === 'GET';
  const maxAttempts = isGet ? 2 : 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(url, init);
      const text = await res.text();
      let data: any = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(fallbackError);
        }
      }
      if (!res.ok) {
        throw new Error(data?.error || fallbackError);
      }
      return data as T;
    } catch (err) {
      lastError = err;
      const isTransient = err instanceof TypeError;
      if (attempt < maxAttempts - 1 && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(fallbackError);
}

// Auth API
export async function loginUser(email: string, password: string): Promise<{ token: string; user: User }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Kirishda xatolik yuz berdi');
  setStoredToken(data.token);
  return data;
}

export async function registerUser(userData: {
  email: string;
  name: string;
  password: string;
  role?: 'student' | 'admin';
}): Promise<{ token: string; user: User }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ro'yxatdan o'tishda xatolik");
  setStoredToken(data.token);
  return data;
}

export async function getCurrentUser(): Promise<User | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/auth/me', { headers: getHeaders() });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user || null;
  } catch {
    return null;
  }
}

// Students API
export async function getStudents(filters?: {
  search?: string;
  course?: string;
  level?: string;
}): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.append('search', filters.search);
  if (filters?.course) params.append('course', filters.course);
  if (filters?.level) params.append('level', filters.level);

  const qs = params.toString();
  return fetchJson<Student[]>(qs ? `/api/students?${qs}` : '/api/students', undefined, "Talabalarni yuklab bo'lmadi");
}

export async function getStudent(id: string): Promise<Student> {
  const res = await fetch(`/api/students/${id}`);
  if (!res.ok) throw new Error('Talaba topilmadi');
  return await res.json();
}

export async function createStudent(studentData: Partial<Student>): Promise<Student> {
  const res = await fetch('/api/students', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(studentData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Talaba qo'shib bo'lmadi");
  return data;
}

export async function updateStudent(id: string, updates: Partial<Student>): Promise<Student> {
  const res = await fetch(`/api/students/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Yangilab bo\'lmadi');
  return data;
}

export async function deleteStudent(id: string): Promise<void> {
  const res = await fetch(`/api/students/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error("Talabani o'chirib bo'lmadi");
}

// Teachers API
export async function getTeachers(): Promise<Teacher[]> {
  return fetchJson<Teacher[]>('/api/teachers', undefined, "O'qituvchilarni yuklab bo'lmadi");
}

export async function createTeacher(teacherData: Partial<Teacher>): Promise<Teacher> {
  const res = await fetch('/api/teachers', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(teacherData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "O'qituvchi qo'shib bo'lmadi");
  return data;
}

export async function updateTeacher(id: string, updates: Partial<Teacher>): Promise<Teacher> {
  const res = await fetch(`/api/teachers/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Yangilab bo\'lmadi');
  return data;
}

export async function deleteTeacher(id: string): Promise<void> {
  const res = await fetch(`/api/teachers/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error("O'qituvchini o'chirib bo'lmadi");
}

// Courses & Lessons API
export async function getCourses(): Promise<Course[]> {
  return fetchJson<Course[]>('/api/courses', undefined, "Kurslarni yuklab bo'lmadi");
}

export async function getCourse(id: string): Promise<Course> {
  return fetchJson<Course>(`/api/courses/${id}`, undefined, 'Kurs topilmadi');
}

export async function getLessons(courseId?: string): Promise<Lesson[]> {
  const url = courseId ? `/api/lessons?courseId=${courseId}` : '/api/lessons';
  return fetchJson<Lesson[]>(url, undefined, "Darslarni yuklab bo'lmadi");
}

export async function createLesson(data: Partial<Lesson>): Promise<Lesson> {
  const res = await fetch('/api/lessons', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Dars qo'shib bo'lmadi");
  return json;
}

export async function updateLesson(id: string, data: Partial<Lesson>): Promise<Lesson> {
  const res = await fetch(`/api/lessons/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Darsni yangilab bo\'lmadi');
  return json;
}

export async function deleteLesson(id: string): Promise<void> {
  const res = await fetch(`/api/lessons/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error("Darsni o'chirib bo'lmadi");
}

export async function toggleLessonProgress(
  lessonId: string,
  studentId: string
): Promise<{ completedLessons: string[]; points: number; isCompleted: boolean }> {
  const res = await fetch(`/api/lessons/${lessonId}/toggle-progress`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ studentId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Jarayonni saqlab bo\'lmadi');
  return data;
}

// Exams API
export async function getExamTopics(
  courseId?: string
): Promise<Array<{ topic: string; courseId: string; count: number }>> {
  const url =
    courseId && courseId !== 'ALL'
      ? `/api/exams/topics?courseId=${encodeURIComponent(courseId)}`
      : '/api/exams/topics';
  return fetchJson<Array<{ topic: string; courseId: string; count: number }>>(
    url,
    undefined,
    "Mavzularni yuklab bo'lmadi"
  );
}

export async function getExamQuestions(filters?: {
  courseId?: string;
  difficulty?: KnowledgeLevel | 'ALL';
  topic?: string;
  count?: number;
}): Promise<ExamQuestion[]> {
  const params = new URLSearchParams();
  if (filters?.courseId && filters.courseId !== 'ALL') params.append('courseId', filters.courseId);
  if (filters?.difficulty && filters.difficulty !== 'ALL') params.append('difficulty', filters.difficulty);
  if (filters?.topic && filters.topic !== 'ALL') params.append('topic', filters.topic);
  if (filters?.count) params.append('count', filters.count.toString());

  return fetchJson<ExamQuestion[]>(
    `/api/exams/questions?${params.toString()}`,
    undefined,
    "Savollarni yuklab bo'lmadi"
  );
}

export async function submitExamAttempt(attemptData: {
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  topic?: string;
  totalQuestions: number;
  correctAnswers: number;
  difficulty: KnowledgeLevel | 'ALL';
  topicResults?: Record<string, { total: number; correct: number }>;
}): Promise<ExamAttempt> {
  return fetchJson<ExamAttempt>(
    '/api/exams/attempt',
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(attemptData),
    },
    "Natijani saqlab bo'lmadi"
  );
}

export async function getExamAttempts(studentId?: string): Promise<ExamAttempt[]> {
  const url = studentId ? `/api/exams/attempts?studentId=${encodeURIComponent(studentId)}` : '/api/exams/attempts';
  return fetchJson<ExamAttempt[]>(url, undefined, "Natijalarni yuklab bo'lmadi");
}

export async function generateMonthlyExam(payload: {
  learnedText: string;
  studentName?: string;
  difficulty: KnowledgeLevel | 'ALL';
  count: number;
}): Promise<{ questions: ExamQuestion[]; source: 'ai' | 'bank_fallback' }> {
  const res = await fetch('/api/exams/generate-monthly', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Oylik testni tuzib bo'lmadi");
  return data;
}

// Stats & Announcements
export async function getStats(): Promise<AcademyStats> {
  return fetchJson<AcademyStats>('/api/stats', undefined, "Statistikani yuklab bo'lmadi");
}

export async function getAnnouncements(): Promise<Announcement[]> {
  return fetchJson<Announcement[]>('/api/announcements', undefined, "E'lonlarni yuklab bo'lmadi");
}

export async function createAnnouncement(data: Partial<Announcement>): Promise<Announcement> {
  return fetchJson<Announcement>(
    '/api/announcements',
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    },
    "E'lonni qo'shib bo'lmadi"
  );
}

// Study Groups & Daily Activity Logs API
export async function getGroups(): Promise<StudyGroup[]> {
  return fetchJson<StudyGroup[]>('/api/groups', undefined, "Guruhlarni yuklab bo'lmadi");
}

export async function createGroup(day: GroupDay, number: number): Promise<StudyGroup> {
  const res = await fetch('/api/groups', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ day, number }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Guruh qo'shib bo'lmadi");
  return data;
}

export async function addGroupMember(
  groupId: string,
  fullName: string,
  parentPhone?: string,
  parentName?: string
): Promise<GroupMember> {
  const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/members`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ fullName, parentPhone, parentName }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ro'yxatdan o'tib bo'lmadi");
  return data;
}

export async function updateGroupMember(
  groupId: string,
  memberId: string,
  updates: { fullName?: string; parentPhone?: string; parentName?: string }
): Promise<GroupMember> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}`,
    {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ma'lumotni yangilab bo'lmadi");
  return data;
}

export async function updateGroupMemberName(
  groupId: string,
  memberId: string,
  fullName: string
): Promise<GroupMember> {
  return updateGroupMember(groupId, memberId, { fullName });
}

export async function getAttendanceSettings(): Promise<{
  settings: AttendanceSettings;
  gateway: SmsGatewayInfo;
}> {
  return fetchJson('/api/groups/settings', undefined, "Sozlamalarni yuklab bo'lmadi");
}

export async function updateAttendanceSettings(
  updates: Partial<AttendanceSettings>
): Promise<{ settings: AttendanceSettings; gateway: SmsGatewayInfo }> {
  const res = await fetch('/api/groups/settings', {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Sozlamalarni saqlab bo'lmadi");
  return data;
}

export async function getSmsOutbox(): Promise<{
  messages: SmsOutboxMessage[];
  gateway: SmsGatewayInfo;
}> {
  return fetchJson('/api/groups/sms-outbox', undefined, "SMS jurnalini yuklab bo'lmadi");
}

export async function clearSmsOutbox(): Promise<void> {
  await fetch('/api/groups/sms-outbox', {
    method: 'DELETE',
    headers: getHeaders(),
  });
}

export async function setMemberAttendance(
  groupId: string,
  memberId: string,
  date: string,
  status: AttendanceStatus | null
): Promise<{
  member: GroupMember;
  smsEntry: SmsOutboxMessage | null;
  gateway: SmsGatewayInfo;
}> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}/attendance`,
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ date, status }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Davomatni belgilab bo'lmadi");
  return data;
}

export async function checkGroupAttendance(
  groupId: string,
  date: string
): Promise<{
  missedAll: boolean;
  createdMessages: SmsOutboxMessage[];
  message: string;
  outbox: SmsOutboxMessage[];
  gateway: SmsGatewayInfo;
}> {
  const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/check-attendance`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ date }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Davomatni tekshirib bo'lmadi");
  return data;
}

export async function deleteGroupMember(groupId: string, memberId: string): Promise<void> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}`,
    {
      method: 'DELETE',
      headers: getHeaders(),
    }
  );
  if (!res.ok) throw new Error("O'quvchini o'chirib bo'lmadi");
}

export async function addMemberDailyLog(
  groupId: string,
  memberId: string,
  text: string,
  topic?: string
): Promise<DailyActivityLog> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}/logs`,
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ text, topic }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Hisobotni saqlab bo'lmadi");
  return data;
}

export async function updateMemberDailyLog(
  groupId: string,
  memberId: string,
  logId: string,
  text: string,
  topic?: string
): Promise<DailyActivityLog> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}/logs/${encodeURIComponent(logId)}`,
    {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ text, topic }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Yozuvni yangilab bo'lmadi");
  return data;
}

export async function deleteMemberDailyLog(
  groupId: string,
  memberId: string,
  logId: string
): Promise<void> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}/logs/${encodeURIComponent(logId)}`,
    {
      method: 'DELETE',
      headers: getHeaders(),
    }
  );
  if (!res.ok) throw new Error("Yozuvni o'chirib bo'lmadi");
}
