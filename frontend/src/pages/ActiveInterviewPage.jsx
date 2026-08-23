import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Mic,
  Send,
  Volume2,
  CheckCircle2,
  AlertCircle,
  Edit3,
} from 'lucide-react';

const ActiveInterviewPage = () => {
  const { sessionId } = useParams();
  const { API_BASE_URL } = useAuth();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const recognitionRef = useRef(null);
  const isRecordingRef = useRef(false);
  const baseTextRef = useRef('');

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    fetchSessionDetails();
    initSpeechRecognition();
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [sessionId]);

  const fetchSessionDetails = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/interview/${sessionId}/report`);
      setSession(res.data);
      // Find first unanswered question
      const firstUnanswered = res.data.questions.findIndex((q) => !q.user_answer);
      if (firstUnanswered !== -1) {
        setCurrentIdx(firstUnanswered);
      }
    } catch (e) {
      console.error('Error fetching interview session:', e);
    } finally {
      setLoading(false);
    }
  };

  const initSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const transcriptChunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcriptChunk + ' ';
          } else {
            interimTranscript += transcriptChunk;
          }
        }

        const base = baseTextRef.current ? baseTextRef.current.trim() : '';
        const finalStr = finalTranscript.trim();
        const interimStr = interimTranscript.trim();

        const fullText = [base, finalStr, interimStr].filter(Boolean).join(' ');
        setAnswerText(fullText);
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition notice:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setIsRecording(false);
          isRecordingRef.current = false;
          alert('Microphone permission denied. Please allow microphone access in your browser settings.');
        }
      };

      recognition.onend = () => {
        if (isRecordingRef.current) {
          try {
            recognition.start();
          } catch (e) {
            setIsRecording(false);
            isRecordingRef.current = false;
          }
        } else {
          setIsRecording(false);
        }
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.error('Failed to initialize Web Speech API:', e);
      setMicSupported(false);
    }
  };

  const startRecording = () => {
    if (!recognitionRef.current || isRecordingRef.current) return;
    try {
      baseTextRef.current = answerText;
      setIsRecording(true);
      isRecordingRef.current = true;
      recognitionRef.current.start();
    } catch (e) {
      console.warn('Speech recognition start exception:', e);
    }
  };

  const stopRecording = () => {
    if (!recognitionRef.current) return;
    try {
      setIsRecording(false);
      isRecordingRef.current = false;
      recognitionRef.current.stop();
    } catch (e) {
      console.warn('Speech recognition stop exception:', e);
    }
  };

  const toggleRecording = () => {
    if (isRecordingRef.current) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const currentQuestion = session?.questions?.[currentIdx];

  const handleSubmitAnswer = async () => {
    if (!answerText.trim() || !currentQuestion) {
      alert('Please provide an answer before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API_BASE_URL}/interview/${sessionId}/answer`, {
        question_id: currentQuestion.id,
        user_answer: answerText.trim(),
      });

      setAnswerText('');

      // Check if there are remaining questions
      if (currentIdx + 1 < (session?.questions?.length || 0)) {
        setCurrentIdx(currentIdx + 1);
      } else {
        // Finalize interview session
        await axios.post(`${API_BASE_URL}/interview/${sessionId}/complete`);
        navigate(`/report/${sessionId}`);
      }
    } catch (e) {
      console.error('Failed to submit answer:', e);
      alert('Error submitting answer. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center bg-dark-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 font-medium">Preparing Voice Interview Environment...</p>
        </div>
      </div>
    );
  }

  if (!session || !currentQuestion) {
    return (
      <div className="max-w-xl mx-auto my-12 glass-panel p-8 rounded-2xl text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h2 className="text-white font-bold text-xl">Interview Session Completed</h2>
        <p className="text-gray-400 text-sm mt-1 mb-6">All 5 questions have been answered.</p>
        <button
          onClick={() => navigate(`/report/${sessionId}`)}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl"
        >
          View Full AI Performance Report
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      {/* Header & Progress Stepper */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-indigo-400 tracking-wider">
            Target Role: {session.target_role}
          </span>
          <h2 className="text-xl font-extrabold text-white">Voice Assessment Session</h2>
        </div>

        <div className="flex items-center gap-2">
          {session.questions.map((q, idx) => (
            <div
              key={q.id}
              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs transition-all ${
                idx === currentIdx
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40 ring-2 ring-indigo-400'
                  : q.user_answer || idx < currentIdx
                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                  : 'bg-dark-800 text-gray-500 border border-gray-700'
              }`}
            >
              {q.user_answer || idx < currentIdx ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Question Card */}
      <div className="glass-panel p-8 md:p-10 rounded-3xl space-y-6 relative overflow-hidden border border-indigo-500/20">
        <div className="flex items-center justify-between">
          <span className="px-3 py-1 bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-full text-xs font-bold uppercase tracking-wider">
            Question {currentIdx + 1} of 5 &bull; {currentQuestion.question_type}
          </span>
          <span className="text-xs text-gray-400 flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-indigo-400" />
            Clear & Structured Speech Evaluation
          </span>
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-relaxed">
          "{currentQuestion.question_text}"
        </h1>
      </div>

      {/* Voice Recording Control & Speech Output Area */}
      <div className="glass-panel p-8 rounded-3xl space-y-6 text-center relative">
        <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">
          Answer Simulation Interface
        </p>

        {/* Big Tap-to-Speak Mic Button */}
        <div className="flex flex-col items-center justify-center my-4">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={!micSupported}
            className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center gap-1.5 transition-all duration-300 transform select-none cursor-pointer ${
              isRecording
                ? 'bg-red-600 scale-110 shadow-2xl shadow-red-500/60 ring-8 ring-red-500/30'
                : 'bg-gradient-to-tr from-indigo-600 to-purple-600 hover:scale-105 shadow-xl shadow-indigo-600/30'
            } disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Mic className={`w-10 h-10 ${isRecording ? 'text-white animate-pulse' : 'text-white'}`} />
            <span className="text-[11px] font-bold text-white uppercase tracking-wider">
              {isRecording ? 'Stop Mic' : 'Start Mic'}
            </span>
          </button>

          {isRecording && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <div className="flex items-center gap-1.5 text-red-400 text-xs font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                <span>Live Recording Active &bull; Speak clearly into microphone</span>
              </div>
              {/* Sound wave visualizer bars */}
              <div className="flex items-center gap-1 h-5 mt-1">
                <div className="w-1 bg-red-400 rounded-full animate-[bounce_1s_infinite_100ms] h-3"></div>
                <div className="w-1 bg-red-400 rounded-full animate-[bounce_1s_infinite_300ms] h-5"></div>
                <div className="w-1 bg-red-400 rounded-full animate-[bounce_1s_infinite_200ms] h-4"></div>
                <div className="w-1 bg-red-400 rounded-full animate-[bounce_1s_infinite_400ms] h-6"></div>
                <div className="w-1 bg-red-400 rounded-full animate-[bounce_1s_infinite_150ms] h-3"></div>
              </div>
            </div>
          )}

          {!isRecording && micSupported && (
            <p className="text-xs text-gray-400 mt-3">
              Tap the microphone button to start dictating your answer. Tap again when done.
            </p>
          )}

          {!micSupported && (
            <p className="text-xs text-amber-400 mt-3 flex items-center justify-center gap-1">
              <AlertCircle className="w-4 h-4" />
              Speech API unavailable in browser. Please use the fallback text box below.
            </p>
          )}
        </div>

        {/* Live Transcribed & Fallback Textarea */}
        <div className="text-left space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-indigo-400" />
              Transcribed Answer (Editable Fallback Text Area)
            </span>
            <span className="text-[11px] text-gray-500">You can edit or type manually anytime</span>
          </label>
          <textarea
            rows={5}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Hold the microphone button to dictate your answer live, or type your response here directly..."
            className="w-full bg-dark-800 border border-gray-700/80 focus:border-indigo-500 rounded-2xl p-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-base leading-relaxed"
          ></textarea>
        </div>

        {/* Submit Answer Button */}
        <div className="flex justify-end pt-2">
          <button
            onClick={handleSubmitAnswer}
            disabled={submitting || !answerText.trim()}
            className="px-8 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all disabled:opacity-40"
          >
            {submitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <span>Submit Answer</span>
                <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActiveInterviewPage;
