import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Briefcase, FileText, ArrowRight, Bot, Cpu } from 'lucide-react';

const InterviewSetupPage = () => {
  const { API_BASE_URL } = useAuth();
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [targetRole, setTargetRole] = useState('Senior Software Engineer');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/resume/list`);
      setResumes(res.data);
      if (res.data.length > 0) {
        setSelectedResumeId(res.data[0].id.toString());
        if (res.data[0].suggested_role) {
          setTargetRole(res.data[0].suggested_role);
        }
      }
    } catch (err) {
      console.error('Error fetching resumes:', err);
    }
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    if (!targetRole.trim()) {
      alert('Please specify a target role.');
      return;
    }

    setGenerating(true);
    try {
      const payload = {
        target_role: targetRole,
        resume_id: selectedResumeId ? parseInt(selectedResumeId) : null,
      };

      const response = await axios.post(`${API_BASE_URL}/interview/start`, payload);
      const sessionData = response.data;

      // Small deliberate delay so user experiences skeleton animation feedback
      setTimeout(() => {
        navigate(`/interview/${sessionData.id}`);
      }, 1500);
    } catch (err) {
      console.error('Failed to start interview:', err);
      alert('Failed to generate interview questions. Please try again.');
      setGenerating(false);
    }
  };

  if (generating) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-panel p-10 rounded-2xl text-center border border-indigo-500/30 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 animate-pulse"></div>
          
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 animate-bounce">
            <Cpu className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">Generating Interview Scenario</h2>
          <p className="text-gray-400 text-sm mb-6">
            AI is analyzing your resume profile and crafting 5 tailored technical & behavioral questions...
          </p>

          {/* Skeleton representation */}
          <div className="space-y-3">
            <div className="h-4 bg-gray-800 rounded animate-pulse w-3/4 mx-auto"></div>
            <div className="h-4 bg-gray-800 rounded animate-pulse w-5/6 mx-auto"></div>
            <div className="h-4 bg-gray-800 rounded animate-pulse w-2/3 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="glass-panel p-8 md:p-10 rounded-3xl shadow-2xl border border-gray-800 relative">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Configure Your AI Interview</h1>
            <p className="text-gray-400 text-sm mt-0.5">
              Customize target position and choose candidate resume for tailored question generation.
            </p>
          </div>
        </div>

        <form onSubmit={handleStartInterview} className="space-y-6">
          {/* Target Role Input */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-400" />
              Target Position / Role Title
            </label>
            <input
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer / Full Stack Developer"
              className="w-full bg-dark-800 border border-gray-700/80 focus:border-indigo-500 rounded-xl px-4 py-3.5 text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Resume Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              Select Uploaded Resume
            </label>
            {resumes.length > 0 ? (
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full bg-dark-800 border border-gray-700/80 focus:border-indigo-500 rounded-xl px-4 py-3.5 text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.filename} ({r.suggested_role || 'General Profile'})
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-4 rounded-xl bg-gray-800/60 border border-gray-700 text-sm text-gray-400 flex justify-between items-center">
                <span>No resume uploaded yet.</span>
                <button
                  type="button"
                  onClick={() => navigate('/resume')}
                  className="text-indigo-400 font-semibold hover:underline"
                >
                  Upload PDF Now &rarr;
                </button>
              </div>
            )}
          </div>

          {/* AI Session Features */}
          <div className="p-5 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
              <Bot className="w-4 h-4" />
              Session Breakdown (5 Questions)
            </h4>
            <ul className="text-xs text-gray-300 space-y-1.5 list-disc list-inside">
              <li>2 Behavioral Questions evaluating communication & problem-solving</li>
              <li>3 Technical Questions tailored to your tech stack & role requirements</li>
              <li>Real-time speech recognition microphone capture</li>
              <li>AI scoring across Clarity, Depth, & Relevance metrics</li>
            </ul>
          </div>

          <button
            type="submit"
            className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-lg rounded-xl shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-3 transition-all"
          >
            <span>Generate & Start Voice Simulation</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default InterviewSetupPage;
