import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Share2,
  FileText,
  RotateCcw,
} from 'lucide-react';

const ResultsReportPage = () => {
  const { sessionId } = useParams();
  const { API_BASE_URL } = useAuth();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedCards, setExpandedCards] = useState({});

  useEffect(() => {
    fetchReport();
  }, [sessionId]);

  const fetchReport = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/interview/${sessionId}/report`);
      setSession(res.data);
      // Auto expand first card
      if (res.data.questions?.length > 0) {
        setExpandedCards({ [res.data.questions[0].id]: true });
      }
    } catch (e) {
      console.error('Failed to fetch interview report:', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (qId) => {
    setExpandedCards((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center bg-dark-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 font-medium">Computing AI Feedback & Score Breakdown...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-xl mx-auto my-12 glass-panel p-8 rounded-2xl text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h2 className="text-white font-bold text-xl">Report Not Found</h2>
        <Link to="/dashboard" className="mt-4 inline-block px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const overall = session.overall_score || 0.0;
  const clarity = session.clarity_avg || 0.0;
  const depth = session.depth_avg || 0.0;
  const relevance = session.relevance_avg || 0.0;

  // Radar chart metrics data
  const radarData = [
    { subject: 'Clarity', score: clarity, fullMark: 10 },
    { subject: 'Depth', score: depth, fullMark: 10 },
    { subject: 'Relevance', score: relevance, fullMark: 10 },
  ];

  const getScoreTheme = (score) => {
    if (score >= 8.0) {
      return {
        badgeBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
        cardBorder: 'border-emerald-500/30',
        title: 'Outstanding Performance!',
        desc: 'You demonstrated exceptional technical depth and clear articulation.',
      };
    } else if (score >= 5.0) {
      return {
        badgeBg: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
        cardBorder: 'border-amber-500/30',
        title: 'Solid Response with Room for Growth',
        desc: 'Good foundational answers. Incorporate more specific code metrics.',
      };
    } else {
      return {
        badgeBg: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
        cardBorder: 'border-rose-500/30',
        title: 'Needs Further Preparation',
        desc: 'Practice structuring answers using the STAR method with detailed examples.',
      };
    }
  };

  const scoreTheme = getScoreTheme(overall);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <Link
          to="/setup"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-sm font-semibold hover:bg-indigo-600/40 transition-colors"
        >
          <RotateCcw className="w-4 h-4" /> Practice Another Interview
        </Link>
      </div>

      {/* Hero Performance Score Banner */}
      <div className={`glass-panel p-8 md:p-10 rounded-3xl border ${scoreTheme.cardBorder} relative overflow-hidden`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div className="md:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-600/20 border border-indigo-500/30 text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              Target Position: {session.target_role}
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white">{scoreTheme.title}</h1>
            <p className="text-gray-300 text-sm max-w-xl">{scoreTheme.desc}</p>
          </div>

          <div className="flex flex-col items-center justify-center p-6 bg-dark-800/80 rounded-2xl border border-gray-700/80 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">
              Overall AI Score
            </span>
            <span className={`text-5xl font-black ${scoreTheme.badgeBg.split(' ')[1]}`}>
              {overall.toFixed(1)}
            </span>
            <span className="text-xs text-gray-500 font-semibold mt-1">out of 10.0</span>
          </div>
        </div>
      </div>

      {/* Radar Chart Comparison Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Radar Chart */}
        <div className="glass-panel p-8 rounded-3xl space-y-4 flex flex-col items-center justify-center">
          <h3 className="text-lg font-bold text-white text-center w-full flex items-center justify-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" />
            Performance Skill Radar (1-10)
          </h3>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="#374151" />
                <PolarAngleAxis dataKey="subject" stroke="#9ca3af" tick={{ fill: '#d1d5db', fontSize: 13 }} />
                <PolarRadiusAxis angle={30} domain={[0, 10]} stroke="#4b5563" />
                <Radar name="Candidate Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.5} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Numeric Metrics Summary */}
        <div className="glass-panel p-8 rounded-3xl space-y-6 flex flex-col justify-center">
          <h3 className="text-lg font-bold text-white">Score Breakdown Metrics</h3>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1 font-semibold">
                <span className="text-gray-300">Clarity & Communication</span>
                <span className="text-indigo-400">{clarity.toFixed(1)} / 10</span>
              </div>
              <div className="w-full h-2 bg-dark-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${clarity * 10}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1 font-semibold">
                <span className="text-gray-300">Technical Depth & Examples</span>
                <span className="text-purple-400">{depth.toFixed(1)} / 10</span>
              </div>
              <div className="w-full h-2 bg-dark-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 transition-all duration-500" style={{ width: `${depth * 10}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1 font-semibold">
                <span className="text-gray-300">Role Relevance & Accuracy</span>
                <span className="text-emerald-400">{relevance.toFixed(1)} / 10</span>
              </div>
              <div className="w-full h-2 bg-dark-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${relevance * 10}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Question Breakdown Cards */}
      <div className="space-y-6">
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-indigo-400" />
          Detailed Question Breakdown & AI Feedback
        </h2>

        <div className="space-y-4">
          {session.questions.map((q, idx) => {
            const isExpanded = expandedCards[q.id];
            const avgQScore = q.score_clarity
              ? ((q.score_clarity + q.score_depth + q.score_relevance) / 3).toFixed(1)
              : null;

            return (
              <div
                key={q.id}
                className="glass-panel rounded-2xl border border-gray-800 hover:border-gray-700 transition-all overflow-hidden"
              >
                {/* Header Toggle */}
                <button
                  onClick={() => toggleExpand(q.id)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 bg-dark-800/40 hover:bg-dark-800/80 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-sm">
                      Q{q.question_order}
                    </span>
                    <div>
                      <span className="text-xs uppercase font-bold text-gray-400 tracking-wider">
                        {q.question_type}
                      </span>
                      <h3 className="font-bold text-white text-base leading-snug">{q.question_text}</h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {avgQScore && (
                      <span className="px-3 py-1 rounded-xl bg-indigo-600/20 text-indigo-300 font-extrabold text-sm border border-indigo-500/30">
                        Score: {avgQScore}
                      </span>
                    )}
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                  </div>
                </button>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="p-6 border-t border-gray-800 space-y-6 bg-dark-900/60">
                    {/* User's Exact Answer */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Your Transcribed Answer:
                      </h4>
                      <p className="p-4 bg-dark-800 rounded-xl border border-gray-700/60 text-gray-200 text-sm leading-relaxed italic">
                        "{q.user_answer || 'No answer provided.'}"
                      </p>
                    </div>

                    {/* Scores row */}
                    {q.score_clarity != null && (
                      <div className="grid grid-cols-3 gap-4">
                        <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-center">
                          <span className="block text-[11px] font-semibold text-gray-400 uppercase">Clarity</span>
                          <span className="text-lg font-bold text-indigo-400">{q.score_clarity} / 10</span>
                        </div>
                        <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/20 text-center">
                          <span className="block text-[11px] font-semibold text-gray-400 uppercase">Depth</span>
                          <span className="text-lg font-bold text-purple-400">{q.score_depth} / 10</span>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-center">
                          <span className="block text-[11px] font-semibold text-gray-400 uppercase">Relevance</span>
                          <span className="text-lg font-bold text-emerald-400">{q.score_relevance} / 10</span>
                        </div>
                      </div>
                    )}

                    {/* AI Feedback */}
                    {q.feedback && (
                      <div className="p-5 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
                          <Sparkles className="w-4 h-4" />
                          AI Actionable Feedback & Tips
                        </h4>
                        <p className="text-sm text-gray-200 leading-relaxed">{q.feedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ResultsReportPage;
