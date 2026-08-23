import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Mic,
  Sparkles,
  Plus,
  FileText,
  Clock,
  Award,
  ChevronRight,
  TrendingUp,
  BarChart2,
} from 'lucide-react';

const DashboardPage = () => {
  const { user, API_BASE_URL } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [histRes, resRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/interview/history`),
        axios.get(`${API_BASE_URL}/resume/list`),
      ]);
      setHistory(histRes.data);
      setResumes(resRes.data);
    } catch (e) {
      console.error('Error fetching dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const getScoreBadgeColor = (score) => {
    if (score == null) return 'bg-gray-800 text-gray-400 border-gray-700';
    if (score >= 8.0) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (score >= 5.0) return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  };

  const calculateOverallAverage = () => {
    const scored = history.filter((h) => h.overall_score != null);
    if (!scored.length) return null;
    const avg = scored.reduce((acc, h) => acc + h.overall_score, 0) / scored.length;
    return avg.toFixed(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Welcome Banner */}
      <div className="glass-panel p-8 md:p-10 rounded-3xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-600/20 border border-indigo-500/30 rounded-full text-indigo-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            AI Voice Interview Platform
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Welcome back, <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">{user?.email?.split('@')[0]}</span>
          </h1>
          <p className="text-gray-400 max-w-xl text-sm">
            Practice real-time technical and behavioral interviews using interactive voice speech capture and instant AI performance evaluation.
          </p>
        </div>

        <div className="flex flex-wrap gap-4 z-10">
          <Link
            to="/setup"
            className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90 text-white font-bold rounded-2xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all"
          >
            <Plus className="w-5 h-5" />
            Start New Interview
          </Link>

          <Link
            to="/resume"
            className="px-6 py-3.5 bg-dark-800 hover:bg-dark-700 border border-gray-700 text-gray-200 font-semibold rounded-2xl flex items-center gap-2 transition-all"
          >
            <FileText className="w-5 h-5 text-indigo-400" />
            Manage Resumes
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Total Interviews</p>
            <p className="text-2xl font-extrabold text-white">{history.length}</p>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Average Performance</p>
            <p className="text-2xl font-extrabold text-white">
              {calculateOverallAverage() ? `${calculateOverallAverage()} / 10` : 'N/A'}
            </p>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Parsed Resumes</p>
            <p className="text-2xl font-extrabold text-white">{resumes.length}</p>
          </div>
        </div>
      </div>

      {/* Recent Interview History */}
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-indigo-400" />
            Interview History & AI Analytics
          </h2>
        </div>

        {loading ? (
          <div className="py-12 text-center text-gray-400 animate-pulse">Loading interview records...</div>
        ) : history.length > 0 ? (
          <div className="space-y-4">
            {history.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(item.status === 'completed' ? `/report/${item.id}` : `/interview/${item.id}`)}
                className="p-5 rounded-2xl bg-dark-800/80 border border-gray-700/60 hover:border-indigo-500/50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-bold text-white text-lg group-hover:text-indigo-300 transition-colors">
                      {item.target_role}
                    </h3>
                    <span
                      className={`px-3 py-0.5 text-xs font-bold rounded-full border ${
                        item.status === 'completed'
                          ? 'bg-green-500/20 text-green-300 border-green-500/30'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {item.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(item.created_at).toLocaleDateString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  {item.overall_score != null ? (
                    <div className={`px-4 py-2 rounded-xl border text-sm font-extrabold ${getScoreBadgeColor(item.overall_score)}`}>
                      Score: {item.overall_score} / 10
                    </div>
                  ) : (
                    <span className="text-xs text-gray-500 italic">Score pending</span>
                  )}
                  <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <Mic className="w-12 h-12 mx-auto mb-3 text-gray-600" />
            <h3 className="text-white font-semibold text-lg">No Interview Sessions Yet</h3>
            <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto mb-6">
              Start your first AI mock interview to practice speaking, get scored on technical depth, and receive feedback.
            </p>
            <Link
              to="/setup"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-colors shadow-lg shadow-indigo-600/30"
            >
              <Plus className="w-4 h-4" /> Start Interview Now
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
