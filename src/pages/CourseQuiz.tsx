import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Clock, CheckCircle, XCircle, Brain } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface Question {
  id: string;
  question_text: string;
  question_type: string;
  options: string[] | null;
  correct_answer: string;
  points: number | null;
}

const CourseQuiz = () => {
  const { id, quizId } = useParams<{ id: string; quizId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (quizId) loadQuiz();
  }, [quizId]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev !== null && prev <= 1) { handleSubmit(); return 0; }
        return prev !== null ? prev - 1 : null;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submitted]);

  const loadQuiz = async () => {
    setLoading(true);
    const [{ data: quizData }, { data: qData }] = await Promise.all([
      supabase.from("course_quizzes").select("*").eq("id", quizId!).single(),
      supabase.from("quiz_questions").select("*").eq("quiz_id", quizId!).order("position"),
    ]);
    if (!quizData) { navigate(`/learning/course/${id}/learn`); return; }
    setQuiz(quizData);
    setQuestions((qData || []) as Question[]);
    if (quizData.time_limit_minutes) setTimeLeft(quizData.time_limit_minutes * 60);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (submitted || !user || !quiz) return;
    setSubmitted(true);

    let score = 0;
    let totalPoints = 0;
    questions.forEach((q) => {
      const pts = q.points || 1;
      totalPoints += pts;
      if (answers[q.id]?.toLowerCase() === q.correct_answer.toLowerCase()) score += pts;
    });

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const passed = percentage >= (quiz.pass_mark || 50);

    const { data, error } = await supabase.from("quiz_attempts").insert({
      quiz_id: quiz.id,
      user_id: user.id,
      score,
      total_points: totalPoints,
      percentage,
      passed,
      answers: answers as any,
      completed_at: new Date().toISOString(),
    }).select().single();

    if (error) toast.error("Failed to submit quiz");
    setResult({ score, totalPoints, percentage, passed });
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  if (loading) return <Layout><div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div></Layout>;

  if (result) {
    return (
      <Layout>
        <div className="mx-auto max-w-lg px-4 py-12">
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            {result.passed ? (
              <CheckCircle className="mx-auto h-16 w-16 text-emerald-500 mb-4" />
            ) : (
              <XCircle className="mx-auto h-16 w-16 text-destructive mb-4" />
            )}
            <h1 className="text-2xl font-bold text-foreground">{result.passed ? "Congratulations! 🎉" : "Try Again"}</h1>
            <p className="text-muted-foreground mt-2">{result.passed ? "You passed the quiz!" : "You didn't reach the passing score."}</p>
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-2xl font-bold text-foreground">{result.score}/{result.totalPoints}</p>
                <p className="text-xs text-muted-foreground">Score</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-2xl font-bold text-foreground">{result.percentage}%</p>
                <p className="text-xs text-muted-foreground">Percentage</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-2xl font-bold text-foreground">{quiz.pass_mark || 50}%</p>
                <p className="text-xs text-muted-foreground">Pass Mark</p>
              </div>
            </div>

            {/* Show correct answers */}
            <div className="mt-6 text-left space-y-3">
              {questions.map((q, i) => {
                const userAnswer = answers[q.id];
                const isCorrect = userAnswer?.toLowerCase() === q.correct_answer.toLowerCase();
                return (
                  <div key={q.id} className={`p-3 rounded-lg ${isCorrect ? "bg-emerald-500/10" : "bg-destructive/10"}`}>
                    <p className="text-sm font-medium text-foreground">{i + 1}. {q.question_text}</p>
                    <p className="text-xs mt-1">
                      <span className={isCorrect ? "text-emerald-500" : "text-destructive"}>Your answer: {userAnswer || "Not answered"}</span>
                      {!isCorrect && <span className="text-emerald-500 ml-2">Correct: {q.correct_answer}</span>}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex gap-3 justify-center">
              <Link to={`/learning/course/${id}/learn`}><Button>Back to Course</Button></Link>
              {!result.passed && <Button variant="outline" onClick={() => { setSubmitted(false); setResult(null); setAnswers({}); setCurrentQ(0); if (quiz.time_limit_minutes) setTimeLeft(quiz.time_limit_minutes * 60); }}>Retry Quiz</Button>}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  const q = questions[currentQ];

  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <Link to={`/learning/course/${id}/learn`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          {timeLeft !== null && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${timeLeft < 60 ? "bg-destructive/10 text-destructive" : "bg-secondary text-foreground"}`}>
              <Clock className="h-4 w-4" /> {formatTime(timeLeft)}
            </div>
          )}
        </div>

        <h1 className="text-xl font-bold text-foreground mb-2 flex items-center gap-2"><Brain className="h-5 w-5 text-primary" /> {quiz?.title}</h1>
        <Progress value={((currentQ + 1) / questions.length) * 100} className="h-1.5 mb-6" />

        {q ? (
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-xs text-muted-foreground mb-2">Question {currentQ + 1} of {questions.length}</p>
            <h2 className="text-lg font-semibold text-foreground mb-4">{q.question_text}</h2>

            {q.question_type === "true_false" ? (
              <div className="space-y-2">
                {["True", "False"].map((opt) => (
                  <button key={opt} onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                    className={`w-full text-left rounded-lg border p-3 text-sm transition-colors ${answers[q.id] === opt ? "border-primary bg-primary/10 text-foreground" : "border-border hover:border-muted-foreground text-muted-foreground"}`}>
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {(q.options as string[] || []).map((opt, i) => (
                  <button key={i} onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                    className={`w-full text-left rounded-lg border p-3 text-sm transition-colors ${answers[q.id] === opt ? "border-primary bg-primary/10 text-foreground" : "border-border hover:border-muted-foreground text-muted-foreground"}`}>
                    {String.fromCharCode(65 + i)}. {opt}
                  </button>
                ))}
              </div>
            )}

            <div className="flex justify-between mt-6">
              <Button variant="outline" disabled={currentQ === 0} onClick={() => setCurrentQ(currentQ - 1)}>Previous</Button>
              {currentQ < questions.length - 1 ? (
                <Button onClick={() => setCurrentQ(currentQ + 1)}>Next</Button>
              ) : (
                <Button onClick={handleSubmit}>Submit Quiz</Button>
              )}
            </div>
          </div>
        ) : (
          <p className="text-center text-muted-foreground">No questions found</p>
        )}
      </div>
    </Layout>
  );
};

export default CourseQuiz;
