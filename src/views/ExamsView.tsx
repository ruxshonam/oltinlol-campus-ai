import React, { useState, useEffect, useMemo } from 'react';
import {
  ExamQuestion,
  ExamAttempt,
  Course,
  KnowledgeLevel,
  ExamTopicSummary,
  VisitorProfile,
} from '../types/campus';
import {
  getExamQuestions,
  getExamTopics,
  submitExamAttempt,
  getExamAttempts,
  getCourses,
  generateMonthlyExam,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Sparkles,
  Trophy,
  ArrowRight,
  Calendar,
  Tag,
  Layers,
  BookOpen,
  BarChart3,
  AlertCircle,
  Loader2,
  GraduationCap,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ExamsViewProps {
  onOpenCertificate: (
    courseTitle: string,
    grade: string,
    studentNameOverride?: string,
    learnedSummary?: string
  ) => void;
  visitorProfile?: VisitorProfile | null;
}

const MONTHLY_PRESET_CHIPS = [
  'Arduino va svetofor',
  'HC-SR04 masofa sensori',
  'Python sikllar va if/else',
  'HTML, CSS va JavaScript',
  'Canva poster va logo dizayn',
  'Sun’iy intellekt va prompt',
  'Excel formulalari va Word',
];

const DIFFICULTY_BADGE: Record<KnowledgeLevel, { label: string; cls: string }> = {
  EASY: {
    label: "EASY — Boshlang'ich",
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  MEDIUM: {
    label: "MEDIUM — O'rta",
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  HARD: {
    label: "HARD — Ilg'or",
    cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
};

export const ExamsView: React.FC<ExamsViewProps> = ({
  onOpenCertificate,
  visitorProfile,
}) => {
  const { activeStudent, reloadActiveStudent } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [allTopics, setAllTopics] = useState<ExamTopicSummary[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL');
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<KnowledgeLevel | 'ALL'>('ALL');
  const [questionCount, setQuestionCount] = useState<number>(20);

  // 1 Oylik Imtihon (Top Custom Exam Builder)
  const defaultStudentFullName = activeStudent
    ? `${activeStudent.firstName} ${activeStudent.lastName}`.trim()
    : visitorProfile
    ? `${visitorProfile.firstName} ${visitorProfile.lastName}`.trim()
    : '';
  const [monthlyStudentName, setMonthlyStudentName] = useState<string>(defaultStudentFullName);
  const [monthlyLearnedText, setMonthlyLearnedText] = useState<string>('');
  const [monthlyDifficulty, setMonthlyDifficulty] = useState<KnowledgeLevel | 'ALL'>('ALL');
  const [monthlyCount, setMonthlyCount] = useState<number>(10);
  const [monthlyGenerating, setMonthlyGenerating] = useState<boolean>(false);
  const [monthlyError, setMonthlyError] = useState<string | null>(null);
  const [isMonthlyActive, setIsMonthlyActive] = useState<boolean>(false);
  const [monthlySource, setMonthlySource] = useState<'ai' | 'bank_fallback' | null>(null);
  const [monthlyLearnedSnapshot, setMonthlyLearnedSnapshot] = useState<string>('');

  // Active Exam State
  const [isExamStarted, setIsExamStarted] = useState(false);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [latestAttempt, setLatestAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'ALL' | 'WRONG'>('ALL');
  const [startError, setStartError] = useState<string | null>(null);

  // Past Attempts History
  const [pastAttempts, setPastAttempts] = useState<ExamAttempt[]>([]);
  const [timerSeconds, setTimerSeconds] = useState(600);

  useEffect(() => {
    if (!monthlyStudentName && defaultStudentFullName) {
      setMonthlyStudentName(defaultStudentFullName);
    }
  }, [defaultStudentFullName, monthlyStudentName]);

  useEffect(() => {
    getCourses().then((data) => Array.isArray(data) && setCourses(data)).catch(() => {});
    getExamTopics().then((data) => Array.isArray(data) && setAllTopics(data)).catch(() => {});

    if (activeStudent?.id) {
      getExamAttempts(activeStudent.id).then((data) => Array.isArray(data) && setPastAttempts(data)).catch(() => {});
    } else {
      getExamAttempts('guest').then((data) => Array.isArray(data) && setPastAttempts(data)).catch(() => {});
    }
  }, [activeStudent]);

  // Reset topic when course changes
  useEffect(() => {
    setSelectedTopic('ALL');
  }, [selectedCourseId]);

  const totalBankQuestions = useMemo(
    () => allTopics.reduce((sum, item) => sum + item.count, 0),
    [allTopics]
  );

  const courseQuestionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of allTopics) {
      map[item.courseId] = (map[item.courseId] || 0) + item.count;
    }
    return map;
  }, [allTopics]);

  const visibleTopics = useMemo(() => {
    if (selectedCourseId === 'ALL') return allTopics;
    return allTopics.filter((item) => item.courseId === selectedCourseId);
  }, [allTopics, selectedCourseId]);

  const activeTopicTotal = useMemo(() => {
    if (selectedTopic === 'ALL') {
      return selectedCourseId === 'ALL'
        ? totalBankQuestions
        : courseQuestionCounts[selectedCourseId] || 0;
    }
    const found = visibleTopics.find((item) => item.topic === selectedTopic);
    return found?.count || 0;
  }, [selectedCourseId, selectedTopic, totalBankQuestions, courseQuestionCounts, visibleTopics]);

  // Exam timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isExamStarted && !isFinished && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            handleFinishExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isExamStarted, isFinished, timerSeconds]);

  const handleStartExam = async () => {
    setStartError(null);
    const qList = await getExamQuestions({
      courseId: selectedCourseId,
      difficulty: selectedDifficulty,
      topic: selectedTopic,
      count: questionCount,
    });

    if (!qList || qList.length === 0) {
      setStartError(
        "Tanlangan mezon bo'yicha test savollari topilmadi. Qiyinlik darajasini \"Barchasi\" ga o'zgartirib ko'ring."
      );
      return;
    }

    setIsMonthlyActive(false);
    setMonthlySource(null);
    setMonthlyLearnedSnapshot('');
    setQuestions(qList);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setIsFinished(false);
    setLatestAttempt(null);
    setReviewFilter('ALL');
    setTimerSeconds(qList.length * 60);
    setIsExamStarted(true);
  };

  const handleStartMonthlyExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLearned = monthlyLearnedText.trim();
    const cleanName = monthlyStudentName.trim() || defaultStudentFullName || 'O‘quvchi';

    if (cleanLearned.length < 3) {
      setMonthlyError("Iltimos, 1 oy davomida nima o‘rganganingizni qisqacha yozing.");
      return;
    }

    setMonthlyGenerating(true);
    setMonthlyError(null);
    try {
      const res = await generateMonthlyExam({
        learnedText: cleanLearned,
        studentName: cleanName,
        difficulty: monthlyDifficulty,
        count: monthlyCount,
      });

      if (!res.questions || res.questions.length === 0) {
        setMonthlyError("Test savollarini tuzib bo‘lmadi. Qaytadan urinib ko‘ring.");
        return;
      }

      setMonthlyStudentName(cleanName);
      setIsMonthlyActive(true);
      setMonthlySource(res.source);
      setMonthlyLearnedSnapshot(cleanLearned);
      setQuestions(res.questions);
      setCurrentIndex(0);
      setSelectedAnswers({});
      setIsFinished(false);
      setLatestAttempt(null);
      setReviewFilter('ALL');
      setTimerSeconds(res.questions.length * 60);
      setIsExamStarted(true);
    } catch (err: unknown) {
      setMonthlyError(
        err instanceof Error ? err.message : "Oylik testni tuzishda xatolik yuz berdi."
      );
    } finally {
      setMonthlyGenerating(false);
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentIndex]: optionIndex,
    }));
  };

  const handleFinishExam = async () => {
    if (isFinished) return;

    let correct = 0;
    const topicResults: Record<string, { total: number; correct: number }> = {};

    questions.forEach((q, idx) => {
      const topicKey = q.topic || 'Umumiy';
      if (!topicResults[topicKey]) {
        topicResults[topicKey] = { total: 0, correct: 0 };
      }
      topicResults[topicKey].total += 1;

      if (selectedAnswers[idx] === q.correctIndex) {
        correct++;
        topicResults[topicKey].correct += 1;
      }
    });

    const courseObj = courses.find((c) => c.id === selectedCourseId);
    const studentName = isMonthlyActive
      ? monthlyStudentName.trim() || defaultStudentFullName || 'O‘quvchi'
      : activeStudent
      ? `${activeStudent.firstName} ${activeStudent.lastName}`
      : defaultStudentFullName || 'Mehmon talaba';

    const courseTitle = isMonthlyActive
      ? '1 Oylik Shaxsiy Imtihon'
      : selectedCourseId === 'ALL'
      ? "Barcha yo'nalishlar (Aralash)"
      : courseObj
      ? courseObj.title
      : 'IT Kursi';

    const attempt = await submitExamAttempt({
      studentId: activeStudent?.id || 'guest',
      studentName,
      courseId: isMonthlyActive ? 'monthly' : selectedCourseId,
      courseTitle,
      topic: isMonthlyActive
        ? monthlyLearnedSnapshot.slice(0, 60)
        : selectedTopic === 'ALL'
        ? 'Barcha mavzular'
        : selectedTopic,
      totalQuestions: questions.length,
      correctAnswers: correct,
      difficulty: isMonthlyActive ? monthlyDifficulty : selectedDifficulty,
      topicResults,
    });

    setLatestAttempt(attempt);
    setIsFinished(true);
    await reloadActiveStudent();

    const stdId = activeStudent?.id || 'guest';
    getExamAttempts(stdId).then((data) => Array.isArray(data) && setPastAttempts(data)).catch(() => {});

    if (attempt.passed) {
      try {
        confetti({ particleCount: 110, spread: 85, origin: { y: 0.6 } });
      } catch {}
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(selectedAnswers).length;

  const topicBreakdownEntries = useMemo(() => {
    if (!latestAttempt?.topicResults) return [];
    return Object.entries(latestAttempt.topicResults).sort((a, b) => b[1].total - a[1].total);
  }, [latestAttempt]);

  const reviewItems = useMemo(() => {
    return questions
      .map((q, idx) => ({
        q,
        idx,
        userAnswer: selectedAnswers[idx],
        isCorrect: selectedAnswers[idx] === q.correctIndex,
      }))
      .filter((item) => (reviewFilter === 'WRONG' ? !item.isCorrect : true));
  }, [questions, selectedAnswers, reviewFilter]);

  const courseNameMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const c of courses) m[c.id] = c.title;
    return m;
  }, [courses]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
            <Award className="w-6 h-6 text-amber-400" />
            <span>Imtihonlar & Test Sinovlari Markazi</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Kengaytirilgan test banki — har bir savolning mavzusi, darajasi va batafsil tahlili bilan
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <span className="px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Bazada: {totalBankQuestions} ta test</span>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" />
            <span>{allTopics.length} ta mavzu</span>
          </span>
        </div>
      </div>

      {!isExamStarted ? (
        /* Configuration / Launcher Screen */
        <div className="space-y-6">
          {/* TOP FEATURED: 1 Oylik Imtihon — Learned Topics Custom Test Generator */}
          <form
            onSubmit={handleStartMonthlyExam}
            className="bg-gradient-to-br from-slate-900 via-indigo-950/70 to-slate-900 border border-amber-400/40 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-1.5">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>1 OYLIK IMTIHON · SERTIFIKATLI TEST</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  1 oy nima o‘rgandingiz? Shunga qarab test tuzamiz!
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                  1 oy davomida o‘rgangan mavzularingizni yozing — platforma aynan shunga mos test tuzadi.{' '}
                  <strong className="text-emerald-300">70% va undan yuqori</strong> olsangiz, ismingiz yozilgan{' '}
                  <strong className="text-amber-300">rasmiy sertifikat</strong> beriladi!
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs font-bold">
                <Award className="w-4 h-4 text-amber-400" />
                <span>O‘tish: 70%+</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 space-y-3">
                <div>
                  <label
                    htmlFor="monthly-student-name"
                    className="block text-xs font-bold text-slate-300 mb-1.5"
                  >
                    Ism va familiyangiz (sertifikatga yoziladi)
                  </label>
                  <input
                    id="monthly-student-name"
                    type="text"
                    value={monthlyStudentName}
                    onChange={(e) => setMonthlyStudentName(e.target.value)}
                    placeholder="Masalan: Egamberdiyev Isroyil"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="monthly-count"
                      className="block text-xs font-bold text-slate-300 mb-1.5"
                    >
                      Savollar soni
                    </label>
                    <select
                      id="monthly-count"
                      value={monthlyCount}
                      onChange={(e) => setMonthlyCount(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
                    >
                      <option value={5}>5 ta savol</option>
                      <option value={10}>10 ta savol</option>
                      <option value={15}>15 ta savol</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="monthly-difficulty"
                      className="block text-xs font-bold text-slate-300 mb-1.5"
                    >
                      Daraja
                    </label>
                    <select
                      id="monthly-difficulty"
                      value={monthlyDifficulty}
                      onChange={(e) =>
                        setMonthlyDifficulty(e.target.value as KnowledgeLevel | 'ALL')
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
                    >
                      <option value="ALL">Aralash</option>
                      <option value="EASY">Boshlang‘ich</option>
                      <option value="MEDIUM">O‘rta</option>
                      <option value="HARD">Ilg‘or</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 flex flex-col gap-2">
                <label
                  htmlFor="monthly-learned-input"
                  className="block text-xs font-bold text-slate-300"
                >
                  1 oy davomida nima o‘rgandingiz?
                </label>
                <textarea
                  id="monthly-learned-input"
                  rows={3}
                  value={monthlyLearnedText}
                  onChange={(e) => {
                    setMonthlyLearnedText(e.target.value);
                    if (monthlyError) setMonthlyError(null);
                  }}
                  placeholder="Masalan: Arduino da svetofor va masofa sensori yig‘dim, Python da if/else va for sikllarni o‘rgandim, Canva da banner yasashni ko‘rdim..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {MONTHLY_PRESET_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() =>
                        setMonthlyLearnedText((prev) =>
                          prev.includes(chip) ? prev : prev.trim() ? `${prev.trim()}, ${chip}` : chip
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] text-cyan-200 font-medium cursor-pointer transition-colors"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {monthlyError && (
              <p className="text-xs text-rose-400 font-medium flex items-center gap-1.5" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{monthlyError}</span>
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-400">
                Testdan o‘tgandan keyin sertifikatni darhol PNG rasm yoki PDF qilib yuklab olasiz.
              </span>
              <button
                type="submit"
                disabled={monthlyGenerating}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:opacity-60 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer whitespace-nowrap"
              >
                {monthlyGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Test tuzilmoqda...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>1 Oylik Test Tuzish va Boshlash</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Launcher Panel (8 cols) */}
          <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl space-y-5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <span>Yangi Testni Sozlash va Boshlash</span>
            </h3>

            {/* 1. Select Course */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                1. Kurs / Yo'nalishni tanlang:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                <button
                  onClick={() => setSelectedCourseId('ALL')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedCourseId === 'ALL'
                      ? 'bg-indigo-950 border-indigo-500 ring-2 ring-indigo-500/30'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm">🔥</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                      {totalBankQuestions} ta
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white mt-1.5">Barcha kurslar</div>
                  <div className="text-[10px] text-slate-400">Aralash katta test</div>
                </button>

                {courses.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCourseId(c.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      selectedCourseId === c.id
                        ? 'bg-indigo-950 border-indigo-500 ring-2 ring-indigo-500/30'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm">{c.icon}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300">
                        {courseQuestionCounts[c.id] || 0} ta
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white mt-1.5 line-clamp-1">{c.title}</div>
                    <div className="text-[10px] text-slate-400 line-clamp-1">Ustoz: {c.teacherName}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Select Topic */}
            <div>
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>2. Mavzuni tanlang (har bir testda mavzusi ko'rsatiladi):</span>
              </label>
              <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <button
                  onClick={() => setSelectedTopic('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    selectedTopic === 'ALL'
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-500/50'
                  }`}
                >
                  Barcha mavzular ({selectedCourseId === 'ALL' ? totalBankQuestions : courseQuestionCounts[selectedCourseId] || 0})
                </button>

                {visibleTopics.map((item) => (
                  <button
                    key={`${item.courseId}-${item.topic}`}
                    onClick={() => setSelectedTopic(item.topic)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                      selectedTopic === item.topic
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold shadow-sm'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-500/50'
                    }`}
                  >
                    <span>{item.topic}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                        selectedTopic === item.topic
                          ? 'bg-slate-950/20 text-slate-950'
                          : 'bg-slate-800 text-cyan-300'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Select Difficulty */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                3. Qiyinlik darajasini tanlang:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'ALL', label: 'ARALASH', sub: 'Barcha darajalar', color: 'text-cyan-300' },
                  { id: 'EASY', label: 'EASY', sub: "Boshlang'ich", color: 'text-emerald-400' },
                  { id: 'MEDIUM', label: 'MEDIUM', sub: "O'rta", color: 'text-amber-400' },
                  { id: 'HARD', label: 'HARD', sub: "Ilg'or", color: 'text-purple-400' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    onClick={() => setSelectedDifficulty(lvl.id as KnowledgeLevel | 'ALL')}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      selectedDifficulty === lvl.id
                        ? 'bg-indigo-950 border-indigo-500 ring-2 ring-indigo-500/40'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className={`text-xs font-bold ${lvl.color}`}>{lvl.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{lvl.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Question Count */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                4. Savollar soni (tanlangan mavzuda {activeTopicTotal} ta savol mavjud):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[10, 20, 30, 50].map((num) => (
                  <button
                    key={num}
                    onClick={() => setQuestionCount(num)}
                    className={`p-2.5 rounded-2xl border text-center font-bold text-xs transition-all cursor-pointer ${
                      questionCount === num
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-600/30'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {num} ta savol
                  </button>
                ))}
              </div>
            </div>

            {startError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{startError}</span>
              </div>
            )}

            {/* Start Button */}
            <button
              onClick={handleStartExam}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/30 transition-all cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                Testni Boshlash (
                {selectedTopic === 'ALL' ? 'Barcha mavzular' : selectedTopic} •{' '}
                {Math.min(questionCount, Math.max(activeTopicTotal, 1))} ta savolgacha)
              </span>
            </button>
          </div>

          {/* Past Attempts History (4 cols) */}
          <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl flex flex-col">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Imtihonlar Tarixi</span>
            </h3>

            {pastAttempts.length > 0 ? (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {pastAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-white line-clamp-1">{att.courseTitle}</div>
                      <span
                        className={`font-mono font-bold text-sm shrink-0 ${
                          att.passed ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {att.percentage}%
                      </span>
                    </div>

                    {att.topic && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[10px] font-medium">
                        <Tag className="w-3 h-3" />
                        <span>Mavzu: {att.topic}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>{att.difficulty}</span>
                      <span>
                        {att.correctAnswers}/{att.totalQuestions} to'g'ri
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                Siz hali birorta imtihon topshirmadingiz
              </div>
            )}
          </div>
          </div>
        </div>
      ) : isFinished && latestAttempt ? (
        /* Results & Topic Analysis Screen */
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-500 to-indigo-600 p-0.5 mx-auto mb-4 shadow-xl">
              <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center">
                {latestAttempt.passed ? (
                  <Trophy className="w-10 h-10 text-amber-400" />
                ) : (
                  <XCircle className="w-10 h-10 text-rose-400" />
                )}
              </div>
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-white">
              {latestAttempt.passed
                ? "Tabriklaymiz! Testdan Muvaffaqiyatli O'tdingiz!"
                : "Test Natijasi — Yana Bir Bor Urinib Ko'ring"}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {latestAttempt.courseTitle} • Mavzu: {latestAttempt.topic || 'Barcha mavzular'} •{' '}
              {latestAttempt.difficulty}
            </p>

            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 my-6 text-center">
              <div>
                <span className="text-[11px] text-slate-400">Foiz:</span>
                <div
                  className={`text-2xl font-black font-mono mt-0.5 ${
                    latestAttempt.passed ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {latestAttempt.percentage}%
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">To'g'ri javoblar:</span>
                <div className="text-2xl font-black text-white font-mono mt-0.5">
                  {latestAttempt.correctAnswers} / {latestAttempt.totalQuestions}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Holat:</span>
                <div className="text-xs font-bold uppercase mt-2">
                  {latestAttempt.passed ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      O'tdi ✓
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                      Qayta topshirish
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {latestAttempt.passed && (
                <button
                  onClick={() =>
                    onOpenCertificate(
                      latestAttempt.courseTitle,
                      latestAttempt.percentage >= 90
                        ? `A'LO (${latestAttempt.percentage}%)`
                        : `YAXSHI (${latestAttempt.percentage}%)`,
                      latestAttempt.studentName,
                      isMonthlyActive ? monthlyLearnedSnapshot : undefined
                    )
                  }
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>Sertifikatni Ko‘rish & Yuklash</span>
                </button>
              )}

              <button
                onClick={() => setIsExamStarted(false)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Yangi Test Topshirish</span>
              </button>
            </div>
          </div>

          {/* Topic Breakdown Card */}
          {topicBreakdownEntries.length > 0 && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl">
              <h4 className="text-base font-bold text-white flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-cyan-400" />
                <span>Mavzular Kesimida Natija</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {topicBreakdownEntries.map(([topicName, res]) => {
                  const pct = Math.round((res.correct / res.total) * 100);
                  return (
                    <div
                      key={topicName}
                      className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-cyan-400" />
                          {topicName}
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            pct >= 70 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {res.correct}/{res.total} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 70
                              ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                              : 'bg-gradient-to-r from-rose-500 to-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Answer Review */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-400" />
                <span>Savollar va Tushuntirishlar Tahlili</span>
              </h4>
              <div className="flex gap-2">
                <button
                  onClick={() => setReviewFilter('ALL')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    reviewFilter === 'ALL'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  Barchasi ({questions.length})
                </button>
                <button
                  onClick={() => setReviewFilter('WRONG')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    reviewFilter === 'WRONG'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  Xatolar ({questions.length - latestAttempt.correctAnswers})
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {reviewItems.length === 0 ? (
                <div className="py-8 text-center text-emerald-400 text-sm font-bold">
                  Ajoyib! Birorta ham xato javob yo'q!
                </div>
              ) : (
                reviewItems.map(({ q, idx, userAnswer, isCorrect }) => (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl border text-xs space-y-2 ${
                      isCorrect
                        ? 'bg-emerald-950/15 border-emerald-500/30'
                        : 'bg-rose-950/15 border-rose-500/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-300">#{idx + 1}</span>
                      <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        Mavzu: {q.topic}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border font-bold text-[10px] ${
                          DIFFICULTY_BADGE[q.difficulty]?.cls || ''
                        }`}
                      >
                        {q.difficulty}
                      </span>
                      <span className="ml-auto font-bold">
                        {isCorrect ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> To'g'ri
                          </span>
                        ) : (
                          <span className="text-rose-400 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Noto'g'ri
                          </span>
                        )}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-white">{q.question}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Sizning javobingiz:</span>
                        <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                          {userAnswer !== undefined ? q.options[userAnswer] : 'Javob belgilanmagan'}
                        </span>
                      </div>
                      {!isCorrect && (
                        <div className="p-2 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
                          <span className="text-[10px] text-emerald-400 block">To'g'ri javob:</span>
                          <span className="text-emerald-200 font-semibold">{q.options[q.correctIndex]}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/70 text-slate-300 leading-relaxed">
                      <span className="font-bold text-indigo-300">Izoh: </span>
                      {q.explanation}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Active Question Screen */
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-3xl mx-auto shadow-2xl space-y-5">
          {/* Top Info Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-xl bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold border border-indigo-500/30">
                Savol: {currentIndex + 1} / {questions.length}
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-slate-950 text-slate-300 font-mono text-xs border border-slate-800">
                Belgilangan: {answeredCount}/{questions.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-amber-400 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTimer(timerSeconds)}</span>
            </div>
          </div>

          {/* Topic & Course & Difficulty Banner */}
          {currentQ && (
            <div className="flex flex-wrap items-center gap-2">
              {isMonthlyActive && (
                <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    1 Oylik Imtihon · {monthlyStudentName}
                    {monthlySource === 'ai' ? ' (AI tuzgan)' : ' (Mavzu bo‘yicha)'}
                  </span>
                </span>
              )}
              <span className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>Mavzu: {currentQ.topic}</span>
              </span>
              <span
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold ${
                  DIFFICULTY_BADGE[currentQ.difficulty]?.cls || ''
                }`}
              >
                {DIFFICULTY_BADGE[currentQ.difficulty]?.label || currentQ.difficulty}
              </span>
              {courseNameMap[currentQ.courseId] && (
                <span className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 text-[11px] line-clamp-1">
                  {courseNameMap[currentQ.courseId]}
                </span>
              )}
            </div>
          )}

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-1.5">
            {questions.map((_, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = selectedAnswers[idx] !== undefined;
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-7 h-7 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer border ${
                    isCurrent
                      ? 'bg-indigo-600 text-white border-indigo-400 scale-105'
                      : isAnswered
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Question */}
          <div>
            <h4 className="text-base sm:text-lg font-bold text-white leading-relaxed">
              {currentQ?.question}
            </h4>
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            {currentQ?.options.map((opt, i) => {
              const isSelected = selectedAnswers[currentIndex] === i;
              return (
                <div
                  key={i}
                  onClick={() => handleSelectOption(i)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 text-xs sm:text-sm ${
                    isSelected
                      ? 'bg-indigo-950 border-indigo-500 text-white ring-2 ring-indigo-500/40 shadow-lg'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{opt}</span>
                </div>
              );
            })}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setCurrentIndex((p) => Math.max(0, p - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs disabled:opacity-30 cursor-pointer"
            >
              Oldingi
            </button>

            <button
              onClick={handleFinishExam}
              className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-emerald-950 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer"
            >
              Yakunlash ({answeredCount}/{questions.length})
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex((p) => p + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/30 cursor-pointer"
              >
                <span>Keyingi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleFinishExam}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30 cursor-pointer"
              >
                <span>Natijani Ko'rish</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
