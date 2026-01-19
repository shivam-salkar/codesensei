import React, { useState, useEffect, useRef } from 'react';
import {
  Play, Send, RotateCcw, CheckCircle2, AlertTriangle, Lightbulb,
  Code2, ChevronDown, Loader2, Sun, Moon, ArrowLeft, Target,
  UserCheck, Zap, History, Info, Terminal, Clock, ShieldCheck,
  Globe, Cpu
} from 'lucide-react';

/**
 * GEMINI API CLIENT CONFIGURATION
 */
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL_NAME = "gemini-2.5-flash-lite";
const API_URL = `https://generativelanguage.googleapis.com/v1/models/${MODEL_NAME}:generateContent?key=${apiKey}`;

interface AIAnalysisResponse {
  complexity: {
    time: string;
    space: string;
  };
  score: {
    quality: number;
    optimization: number;
    interview: number;
  };
  mistakes: string[];
  improvements: string[];
  interviewerNotes: string[];
  nextSteps: string[];
  modelUsed?: string;
}

const SYSTEM_PROMPT = `
You are an expert Senior Software Engineer at a technology company conducting a professional technical interview.
Analyze the candidate's code submission for the "Two Sum" problem.

🎯 SCORING RUBRIC (Interview-Calibrated)

1. CODE QUALITY (0-100):
- 90-100: Clean, readable, idiomatic, correct naming.
- 75-89: Correct logic, minor clarity issues or verbosity.
- <50: Confusing or incorrect edge handling.
- RULE: Do NOT deduct for missing defensive checks if problem guarantees valid input.

2. OPTIMIZATION (0-100):
- 95-100: Best possible time complexity (O(n) for Two Sum).
- 80-94: Near-optimal, slight inefficiencies.
- 50-79: Brute force (O(n^2)).
- RULE: If canonical optimal approach is used, score must be ≥ 95.

3. INTERVIEW READINESS (0-100):
- 85-100: Strong Hire. Optimal, clean, no red flags.
- 70-84: Hire/Lean Hire. Mostly optimal, minor explanation gaps.
- <50: No Hire. Incorrect or highly inefficient.

DIFFICULTY CALIBRATION: This is an "Easy" problem. 
Expectation: Correct + Optimal = High Score.

STRICT GUIDELINES:
1. Provide ONLY conceptual feedback. NEVER provide solution code.
2. Response MUST be valid JSON following this exact schema:
{
  "complexity": { "time": "O(?)", "space": "O(?)" },
  "score": { "quality": 0, "optimization": 0, "interview": 0 },
  "mistakes": ["..."],
  "improvements": ["..."],
  "interviewerNotes": ["..."],
  "nextSteps": ["..."]
}
3. Return ONLY valid JSON.
4. No Markdown. No code blocks.
5. Start with { and end with }.
`;

async function analyzeCodeWithAI(code: string, language: string): Promise<AIAnalysisResponse> {
  const userPrompt = `Problem: Two Sum\nLanguage: ${language}\nCode:\n${code}`;

  // Combine system and user prompt to ensure strict adherence
  const finalPrompt = `${SYSTEM_PROMPT}\n\nIMPORTANT: Return ONLY valid JSON. Do not use Markdown code blocks. Output must be clean JSON.\n\n${userPrompt}`;

  const payload = {
    contents: [{ parts: [{ text: finalPrompt }] }]
  };

  const backoff = [1000, 2000, 4000, 8000, 16000];

  for (let i = 0; i <= 5; i++) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini API Error (${response.status}):`, errorText);
        throw new Error(`Status ${response.status}`);
      }

      const result = await response.json();
      let textResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textResponse) throw new Error("Empty AI response");

      // Defensive parsing: strip markdown code fences if present
      textResponse = textResponse.trim()
        .replace(/^```json\s*/, '')
        .replace(/^```\s*/, '')
        .replace(/\s*```$/, '');

      const parsed = JSON.parse(textResponse);
      const analysisResult = { ...parsed, modelUsed: MODEL_NAME };

      // Persist successful analysis
      localStorage.setItem('lastAnalysis', JSON.stringify({
        analysis: analysisResult,
        submittedCode: code
      }));

      return analysisResult;
    } catch (error) {
      console.error(error);
      if (i === 5) throw new Error("The AI Reviewer is busy. Please try again in a moment.");
      await new Promise(res => setTimeout(res, backoff[i]));
    }
  }
  throw new Error("Analysis failed.");
}

const LANGUAGES = {
  javascript: { name: 'JavaScript', version: '18.15.0', label: 'JS', pistonId: 'javascript', defaultCode: `function twoSum(nums, target) {\n    for (let i = 0; i < nums.length; i++) {\n        for (let j = i + 1; j < nums.length; j++) {\n            if (nums[i] + nums[j] === target) return [i, j];\n        }\n    }\n}\n\nconsole.log(twoSum([2, 7, 11, 15], 9));` },
  python: { name: 'Python', version: '3.10.0', label: 'PY', pistonId: 'python', defaultCode: `def two_sum(nums, target):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target:\n                return [i, j]\n\nprint(two_sum([2, 7, 11, 15], 9))` },
  java: { name: 'Java', version: '15.0.2', label: 'JV', pistonId: 'java', defaultCode: `public class Main {\n    public static void main(String[] args) {\n        int[] result = solve(new int[]{2, 7, 11, 15}, 9);\n        System.out.println("[" + result[0] + ", " + result[1] + "]");\n    }\n\n    public static int[] solve(int[] nums, int target) {\n        for(int i=0; i<nums.length; i++) {\n            for(int j=i+1; j<nums.length; j++) {\n                if(nums[i] + nums[j] == target) return new int[]{i, j};\n            }\n        }\n        return new int[]{};\n    }\n}` },
  cpp: { name: 'C++', version: '10.2.0', label: 'C++', pistonId: 'cpp', defaultCode: `#include <iostream>\n#include <vector>\n\nusing namespace std;\n\nvector<int> twoSum(vector<int>& nums, int target) {\n    for (int i = 0; i < nums.size(); i++) {\n        for (int j = i + 1; j < nums.size(); j++) {\n            if (nums[i] + nums[j] == target) return {i, j};\n        }\n    }\n    return {};\n}\n\nint main() {\n    vector<int> nums = {2, 7, 11, 15};\n    vector<int> res = twoSum(nums, 9);\n    cout << "[" << res[0] << ", " << res[1] << "]" << endl;\n    return 0;\n}` }
};

const ScoreCard = ({ label, value, icon: Icon, color }: any) => (
  <div className="bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm">
    <div className="flex justify-between items-start mb-2">
      <div className={`p-2 rounded-lg ${color} bg-opacity-10`}>
        <Icon size={18} className={color.replace('bg-', 'text-')} />
      </div>
      <span className="text-3xl font-bold dark:text-white">{value}%</span>
    </div>
    <p className="text-sm font-medium text-zinc-500 uppercase tracking-wider">{label}</p>
    <div className="mt-3 h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-1000 ${color}`} style={{ width: `${value}%` }} />
    </div>
  </div>
);

const Section = ({ title, items, icon: Icon, colorClass }: any) => (
  <div className="space-y-4">
    <h3 className="flex items-center gap-2 font-bold text-lg text-zinc-800 dark:text-zinc-200">
      <Icon size={20} className={colorClass} />
      {title}
    </h3>
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 p-4 shadow-sm">
      <ul className="space-y-4">
        {items?.map((item: string, i: number) => (
          <li key={i} className="flex gap-3 text-base">
            <div className={`mt-1 h-1.5 w-1.5 rounded-full flex-shrink-0 ${colorClass.replace('text-', 'bg-')}`} />
            <span className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const App = () => {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return saved ? saved === 'dark' : prefersDark;
  });
  const [view, setView] = useState<'editor' | 'analysis'>('editor');
  const [language, setLanguage] = useState<keyof typeof LANGUAGES>('javascript');
  const [code, setCode] = useState(LANGUAGES.javascript.defaultCode);
  const [submittedCode, setSubmittedCode] = useState('');
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('lastAnalysis');
    if (saved) {
      try {
        const { analysis, submittedCode } = JSON.parse(saved);
        if (analysis && submittedCode) {
          setAnalysis(analysis);
          setSubmittedCode(submittedCode);
          setView('analysis');
        }
      } catch (e) {
        console.error("Failed to load saved analysis", e);
      }
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const handleLanguageChange = (langKey: keyof typeof LANGUAGES) => {
    setLanguage(langKey);
    setCode(LANGUAGES[langKey].defaultCode);
    setIsLangMenuOpen(false);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setConsoleOutput("Executing...");
    try {
      const response = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: LANGUAGES[language].pistonId,
          version: LANGUAGES[language].version,
          files: [{ content: code }]
        })
      });
      const data = await response.json();
      setConsoleOutput(data.run?.stdout || data.run?.stderr || "No output.");
    } catch {
      setConsoleOutput("Execution failed.");
    } finally { setIsRunning(false); }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await analyzeCodeWithAI(code, language);
      setAnalysis(result);
      setSubmittedCode(code);
      setView('analysis');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (view === 'analysis' && analysis && analysis.score) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col transition-colors duration-300">
        <header className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => setView('editor')} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-all duration-200 text-zinc-500 cursor-pointer hover:scale-110 hover:shadow-lg active:scale-95">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h2 className="font-bold text-zinc-900 dark:text-white flex items-center gap-2 text-lg">
                1. Two Sum <span className="text-zinc-400 font-normal">/ AI Report</span>
              </h2>
              <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest font-bold">
                <ShieldCheck size={12} className="text-emerald-500" />
                Interview-Calibrated Score
              </div>
            </div>
          </div>
          <button onClick={() => setView('editor')} className="px-4 py-2 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-bold rounded-lg cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-xl hover:-translate-y-0.5 active:scale-95 active:translate-y-0">
            Back to Editor
          </button>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-8">
            <div className="grid grid-cols-3 gap-4">
              <ScoreCard label="Quality" value={analysis.score.quality} icon={CheckCircle2} color="bg-blue-500" />
              <ScoreCard label="Optimization" value={analysis.score.optimization} icon={Zap} color="bg-amber-500" />
              <ScoreCard label="Readiness" value={analysis.score.interview} icon={UserCheck} color="bg-emerald-500" />
            </div>
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2 text-base uppercase tracking-wider">
                  <Terminal size={18} /> Submitted Solution
                </h3>
                <div className="flex gap-4 font-mono text-sm">
                  <span className="text-emerald-500 font-bold">{analysis.complexity.time}</span>
                  <span className="text-blue-500 font-bold">{analysis.complexity.space}</span>
                </div>
              </div>
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-6 overflow-x-auto">
                <pre className="text-base font-mono text-zinc-700 dark:text-zinc-300">{submittedCode}</pre>
              </div>
            </section>
          </div>
          <div className="lg:col-span-2 space-y-8">
            <Section title="Detected Issues" items={analysis.mistakes} icon={AlertTriangle} colorClass="text-rose-500" />
            <Section title="Conceptual Hints" items={analysis.improvements} icon={Lightbulb} colorClass="text-blue-500" />
            <Section title="Interviewer POV" items={analysis.interviewerNotes} icon={UserCheck} colorClass="text-emerald-500" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-zinc-100 dark:bg-zinc-950 flex flex-col text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-200">
      <nav className="h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-4 z-30 shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="bg-zinc-900 dark:bg-zinc-100 p-1.5 rounded-lg text-white dark:text-zinc-900"><Code2 size={20} /></div>
            <span className="font-bold text-xl tracking-tight">CodeSensei</span>
          </div>

          <div className="relative">
            <button
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all duration-200 text-sm font-bold cursor-pointer hover:scale-105 hover:shadow-lg hover:-translate-y-0.5 active:scale-95 active:translate-y-0"
            >
              <Globe size={16} />
              {LANGUAGES[language].name}
              <ChevronDown size={14} className={`transition-transform ${isLangMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isLangMenuOpen && (
              <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 overflow-hidden py-1">
                {(Object.keys(LANGUAGES) as Array<keyof typeof LANGUAGES>).map((key) => (
                  <button
                    key={key}
                    onClick={() => handleLanguageChange(key)}
                    className={`w-full text-left px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all duration-150 cursor-pointer hover:translate-x-1 ${language === key ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
                  >
                    {LANGUAGES[key].name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => setIsDark(!isDark)} className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-all duration-200 hover:scale-110 hover:shadow-lg hover:rotate-12 active:scale-95 active:rotate-0">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />
          <button onClick={handleRun} disabled={isRunning || isSubmitting} className="flex items-center gap-2 px-4 py-2 rounded-lg text-base font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 disabled:opacity-50 cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-xl hover:-translate-y-0.5 active:scale-95 active:translate-y-0 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:translate-y-0 disabled:hover:shadow-none">
            {isRunning ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />} Run
          </button>
          <button onClick={handleSubmit} disabled={isSubmitting || isRunning} className="flex items-center gap-2 px-4 py-2 rounded-lg text-base font-bold bg-emerald-600 text-white disabled:opacity-50 cursor-pointer transition-all duration-300 hover:shadow-[0_0_20px_rgba(16,185,129,0.6),0_0_40px_rgba(16,185,129,0.4),0_0_60px_rgba(16,185,129,0.2)] hover:bg-emerald-500 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:bg-emerald-600">
            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} Submit
          </button>
        </div>
      </nav>

      {error && <div className="bg-rose-500 text-white text-xs py-2 px-4 font-bold uppercase tracking-widest">{error}</div>}

      <main className="flex-1 flex overflow-hidden">
        <div className="w-5/12 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 overflow-y-auto space-y-6">
          <h1 className="text-3xl font-bold flex items-center gap-3">1. Two Sum <span className="text-sm font-bold text-emerald-500 uppercase tracking-tighter bg-emerald-500/10 px-2 py-0.5 rounded">Easy</span></h1>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed text-base">Given an array of integers <code className="font-mono text-rose-500">nums</code> and an integer <code className="font-mono text-rose-500">target</code>, return indices of the two numbers such that they add up to target.</p>
          <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <p className="text-xs font-black text-zinc-400 uppercase mb-2">Example</p>
            <pre className="text-sm font-mono">Input: nums = [2,7,11,15], target = 9{"\n"}Output: [0,1]</pre>
          </div>
        </div>

        <div className="w-7/12 flex flex-col relative bg-zinc-50 dark:bg-zinc-950">
          <div className="flex-1 relative">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full h-full p-8 font-mono text-sm leading-relaxed outline-none resize-none bg-white dark:bg-zinc-900"
              spellCheck={false}
            />
            {isSubmitting && (
              <div className="absolute inset-0 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center space-y-4">
                <div className="relative">
                  <Cpu className="w-12 h-12 text-emerald-500 animate-pulse" />
                  <Loader2 className="w-16 h-16 text-emerald-500 animate-spin absolute -top-2 -left-2 opacity-30" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-black dark:text-white uppercase tracking-[0.2em]">Evaluating Approach</p>
                  <p className="text-xs text-zinc-500 mt-1">Applying interview-calibrated rubric...</p>
                </div>
              </div>
            )}
          </div>
          <div className="h-80 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 font-mono text-sm overflow-auto">
            {consoleOutput || <span className="text-zinc-400 italic">No output yet. Run your code to see results.</span>}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;