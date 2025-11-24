import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, Music, Download, AlertCircle, Play, Pause, RefreshCw } from 'lucide-react';
import { parsePdfFile, parseTextFile } from './services/fileParser';
import { generateSpeech } from './services/geminiService';
import { createAudioBlob } from './services/audioUtils';
import { VoiceSelector } from './components/VoiceSelector';
import { LoadingState } from './types';

const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [status, setStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<string>('Puck');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setStatus(LoadingState.PARSING);
    setError(null);
    setAudioUrl(null);
    setFileName(file.name);

    try {
      let extractedText = '';
      if (file.type === 'application/pdf') {
        extractedText = await parsePdfFile(file);
      } else if (file.type === 'text/plain') {
        extractedText = await parseTextFile(file);
      } else {
        throw new Error('Unsupported file type. Please upload .txt or .pdf');
      }

      if (!extractedText.trim()) {
        throw new Error('No text found in file.');
      }

      setText(extractedText);
      setStatus(LoadingState.IDLE);
    } catch (err: any) {
      setError(err.message || 'Failed to parse file');
      setStatus(LoadingState.ERROR);
    }
  };

  const handleConvert = async () => {
    if (!text) return;
    setStatus(LoadingState.GENERATING);
    setError(null);
    setAudioUrl(null);

    try {
      // 1. Get Raw PCM from Gemini
      const pcmData = await generateSpeech(text, selectedVoice);
      
      // 2. Wrap it in a WAV container so browser can play/download it
      const audioBlob = createAudioBlob(pcmData);
      const url = URL.createObjectURL(audioBlob);
      
      setAudioUrl(url);
      setStatus(LoadingState.COMPLETE);
    } catch (err: any) {
      console.error(err);
      setError('Failed to generate audio. The API key might be invalid or quota exceeded.');
      setStatus(LoadingState.ERROR);
    }
  };

  const togglePlayback = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.onended = () => setIsPlaying(false);
    }
  }, [audioUrl]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 bg-[conic-gradient(at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-purple-900 to-slate-900">
      
      <div className="max-w-4xl w-full bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-3xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-8 border-b border-slate-700/50 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
              DocuVoice AI
            </h1>
            <p className="text-slate-400 mt-2 text-sm">Convert PDF & TXT files to studio-quality audio</p>
          </div>
          <div className="hidden md:block">
            <div className="px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono uppercase tracking-wider">
              Powered by Gemini 2.5
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2">
          
          {/* Left Panel: Input & Settings */}
          <div className="p-8 border-b md:border-b-0 md:border-r border-slate-700/50 flex flex-col gap-6">
            
            {/* File Upload Area */}
            <div 
              className={`
                relative group border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300
                ${fileName ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-600 hover:border-indigo-400 hover:bg-slate-800/50'}
              `}
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept=".txt,.pdf"
                onChange={handleFileChange}
              />
              <div className="flex flex-col items-center gap-3">
                <div className={`p-4 rounded-full transition-colors ${fileName ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-indigo-400 group-hover:scale-110 duration-200'}`}>
                  {fileName ? <FileText size={28} /> : <Upload size={28} />}
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-slate-200">
                    {fileName || "Drop your document here"}
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    {fileName ? "Click to change file" : "Supports PDF or TXT"}
                  </p>
                </div>
              </div>
            </div>

            {/* Text Preview (Read-only) */}
            <div className="flex-1 min-h-[150px] relative bg-slate-800/50 rounded-xl border border-slate-700 p-4">
              <textarea
                value={text}
                readOnly
                placeholder="Document text will appear here..."
                className="w-full h-full bg-transparent resize-none outline-none text-slate-300 text-sm font-mono scrollbar-hide"
              />
              {status === LoadingState.PARSING && (
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center rounded-xl">
                  <RefreshCw className="animate-spin text-indigo-400" size={24} />
                  <span className="ml-3 text-sm font-medium text-white">Extracting text...</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Voice & Output */}
          <div className="p-8 flex flex-col justify-between bg-slate-800/20">
            
            <div className="space-y-6">
              <div>
                <label className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-3 block">Select Voice</label>
                <VoiceSelector 
                  selectedVoice={selectedVoice} 
                  onSelect={setSelectedVoice} 
                  disabled={status === LoadingState.GENERATING || status === LoadingState.PARSING} 
                />
              </div>

              {/* Status & Error Messages */}
              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
                  <AlertCircle className="text-red-400 shrink-0 mt-0.5" size={18} />
                  <p className="text-sm text-red-200">{error}</p>
                </div>
              )}
            </div>

            {/* Actions Footer */}
            <div className="mt-8 space-y-4">
              
              {/* Generate Button */}
              <button
                onClick={handleConvert}
                disabled={!text || status === LoadingState.GENERATING || status === LoadingState.PARSING}
                className={`
                  w-full py-4 px-6 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all duration-200
                  ${!text || status === LoadingState.GENERATING
                    ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 active:scale-[0.98]'}
                `}
              >
                {status === LoadingState.GENERATING ? (
                  <>
                    <RefreshCw className="animate-spin" size={20} />
                    <span>Processing Audio...</span>
                  </>
                ) : (
                  <>
                    <Music size={20} />
                    <span>Convert to Audio</span>
                  </>
                )}
              </button>

              {/* Player & Download */}
              <div className={`
                transition-all duration-500 ease-in-out overflow-hidden
                ${audioUrl ? 'max-h-[200px] opacity-100 translate-y-0' : 'max-h-0 opacity-0 translate-y-4'}
              `}>
                <div className="bg-slate-900/50 rounded-2xl p-4 border border-slate-700/50 flex flex-col gap-4">
                  <audio ref={audioRef} className="hidden" />
                  
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={togglePlayback}
                      className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
                    >
                      {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
                    </button>
                    
                    <div className="flex-1">
                      <div className="h-1.5 w-full bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full bg-emerald-500 animate-pulse w-full`}></div>
                      </div>
                      <div className="flex justify-between mt-2 text-xs text-slate-400 font-mono">
                        <span>AUDIO GENERATED</span>
                        <span>WAV • 24kHz</span>
                      </div>
                    </div>
                  </div>

                  <a 
                    href={audioUrl || '#'} 
                    download={`docuvoice_${fileName.replace(/\.[^/.]+$/, "")}.wav`}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg border border-slate-600 hover:bg-slate-700/50 hover:border-slate-500 text-slate-300 text-sm font-medium transition-all"
                  >
                    <Download size={16} />
                    <span>Download WAV</span>
                  </a>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;