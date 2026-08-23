import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Plus,
  X,
  Sparkles,
  ArrowRight,
  Briefcase,
  Layers,
  Check,
} from 'lucide-react';

const ResumeUploadPage = () => {
  const { API_BASE_URL } = useAuth();
  const navigate = useNavigate();

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resumeData, setResumeData] = useState(null);
  const [existingResumes, setExistingResumes] = useState([]);
  
  // Editable fields
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState('');
  const [experience, setExperience] = useState([]);
  const [newExp, setNewExp] = useState('');
  const [suggestedRole, setSuggestedRole] = useState('');
  
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchExistingResumes();
  }, []);

  const fetchExistingResumes = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/resume/list`);
      setExistingResumes(res.data);
      if (res.data.length > 0 && !resumeData) {
        loadResumeIntoForm(res.data[0]);
      }
    } catch (e) {
      console.error('Failed to fetch existing resumes:', e);
    }
  };

  const loadResumeIntoForm = (data) => {
    setResumeData(data);
    setSkills(data.skills || []);
    setExperience(data.experience || []);
    setSuggestedRole(data.suggested_role || 'Software Engineer');
  };

  const handleFileUpload = async (file) => {
    if (!file || !file.name.endsWith('.pdf')) {
      alert('Please upload a valid PDF document.');
      return;
    }

    setUploading(true);
    setSuccessMsg('');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_BASE_URL}/resume/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      loadResumeIntoForm(response.data);
      fetchExistingResumes();
    } catch (err) {
      console.error('Error uploading resume:', err);
      alert('Failed to parse resume PDF. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleAddExp = () => {
    if (newExp.trim()) {
      setExperience([...experience, newExp.trim()]);
      setNewExp('');
    }
  };

  const handleRemoveExp = (index) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  const handleConfirmResume = async () => {
    if (!resumeData) return;
    setSaving(true);
    try {
      await axios.put(`${API_BASE_URL}/resume/${resumeData.id}`, {
        skills,
        experience,
        suggested_role: suggestedRole,
      });
      setSuccessMsg('Resume confirmed and saved successfully!');
      setTimeout(() => {
        navigate('/setup');
      }, 1200);
    } catch (err) {
      console.error('Error saving resume:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <FileText className="w-8 h-8 text-indigo-400" />
            Resume Analysis & Skills Parsing
          </h1>
          <p className="text-gray-400 mt-1">
            Upload your PDF resume to let AI auto-extract your tech stack, projects, and target role.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Zone & Saved Resumes */}
        <div className="lg:col-span-1 space-y-6">
          {/* Drag and Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`glass-panel border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer relative overflow-hidden ${
              dragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-gray-700 hover:border-gray-600'
            }`}
          >
            {uploading ? (
              <div className="py-8 flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <div>
                  <p className="text-white font-semibold animate-pulse">Extracting PDF Text & AI Tags...</p>
                  <p className="text-xs text-gray-400 mt-1">Analyzing skills & experience using OpenAI</p>
                </div>
              </div>
            ) : (
              <label className="cursor-pointer block py-4">
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])}
                />
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-indigo-600/20 flex items-center justify-center text-indigo-400">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <h3 className="text-white font-semibold text-lg">Drop your resume PDF here</h3>
                <p className="text-xs text-gray-400 mt-1">or click to browse files from device</p>
                <span className="inline-block mt-4 px-3 py-1 bg-gray-800 text-gray-300 text-[11px] rounded-full font-mono">
                  Supports PDF format
                </span>
              </label>
            )}
          </div>

          {/* Saved Resumes List */}
          {existingResumes.length > 0 && (
            <div className="glass-panel p-5 rounded-2xl">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                Your Uploaded Resumes
              </h3>
              <div className="space-y-2">
                {existingResumes.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => loadResumeIntoForm(r)}
                    className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition-all ${
                      resumeData?.id === r.id
                        ? 'bg-indigo-600/20 border border-indigo-500/40 text-indigo-300'
                        : 'bg-dark-800/60 hover:bg-dark-800 text-gray-300'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <p className="font-semibold text-sm truncate">{r.filename}</p>
                      <p className="text-xs text-gray-400">{r.suggested_role || 'Candidate'}</p>
                    </div>
                    {resumeData?.id === r.id && <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* AI Parsed Data & Interactive Tag Editor */}
        <div className="lg:col-span-2">
          {resumeData ? (
            <div className="glass-panel p-8 rounded-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-gray-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                    AI Extracted Resume Profile
                  </h2>
                  <p className="text-xs text-gray-400">
                    Review and edit tags or candidate details before confirming.
                  </p>
                </div>
                <span className="text-xs px-3 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-full font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {resumeData.filename}
                </span>
              </div>

              {/* Target Role Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  Suggested Target Role
                </label>
                <input
                  type="text"
                  value={suggestedRole}
                  onChange={(e) => setSuggestedRole(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full bg-dark-800 border border-gray-700 focus:border-indigo-500 rounded-xl px-4 py-3 text-white font-medium focus:outline-none"
                />
              </div>

              {/* Skills Tags Editor */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2">
                  Extracted Tech Skills ({skills.length})
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-sm font-medium"
                    >
                      {skill}
                      <button
                        onClick={() => handleRemoveSkill(skill)}
                        className="hover:text-red-400 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                    placeholder="Add a new skill (e.g. Docker, System Design)..."
                    className="flex-1 bg-dark-800 border border-gray-700 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                  <button
                    onClick={handleAddSkill}
                    type="button"
                    className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-medium text-sm flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>
              </div>

              {/* Experience Highlights Editor */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2">
                  Extracted Experience Bullet Points ({experience.length})
                </label>
                <div className="space-y-2 mb-3">
                  {experience.map((exp, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 p-3 bg-dark-800/80 rounded-xl border border-gray-700/60 text-sm text-gray-200"
                    >
                      <p className="flex-1 leading-relaxed">{exp}</p>
                      <button
                        onClick={() => handleRemoveExp(idx)}
                        className="text-gray-400 hover:text-red-400 transition-colors pt-0.5"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newExp}
                    onChange={(e) => setNewExp(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddExp())}
                    placeholder="Add experience highlight..."
                    className="flex-1 bg-dark-800 border border-gray-700 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                  <button
                    onClick={handleAddExp}
                    type="button"
                    className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-medium text-sm flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>
              </div>

              {successMsg && (
                <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center gap-3 text-green-400 text-sm">
                  <Check className="w-5 h-5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-800 flex justify-end gap-4">
                <button
                  onClick={handleConfirmResume}
                  disabled={saving}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>Confirm Resume Profile</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-12 rounded-2xl text-center">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-600" />
              <h3 className="text-white font-semibold text-lg">No Resume Selected</h3>
              <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto">
                Upload a PDF resume on the left or select an existing resume to review AI skills and target role.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumeUploadPage;
