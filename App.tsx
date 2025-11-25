import React, { useState, useRef } from 'react';
import { Upload, FileText, Download, Loader2, AlertCircle, RefreshCw, Wand2, Music, Languages } from 'lucide-react';
import { parsePdfFile, parseTextFile } from './services/fileParser';
import { generateSpeech, translateToPortuguese } from './services/geminiService';
import { createAudioBlob } from './services/audioUtils';
import { VoiceSelector } from './components/VoiceSelector';
import { LoadingState } from './types';

const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [status, setStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [progress, setProgress] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressInterval = useRef<number | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setStatus(LoadingState.PARSING);
    setError(null);
    setFileName(file.name);
    setAudioUrl(null);
    setProgress(0);

    try {
      let extractedText = '';
      if (file.type === 'application/pdf') {
        extractedText = await parsePdfFile(file);
      } else if (file.type === 'text/plain') {
        extractedText = await parseTextFile(file);
      } else {
        throw new Error('Unsupported file type. Please upload .txt or .pdf');
      }

      // Truncate for demo to ensure reliability
      if (extractedText.length > 15000) {
        console.warn("Text truncated to 15k chars for API demo limits");
        extractedText = extractedText.substring(0, 15000);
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

  const startProgressSimulation = (startFrom: number, max: number, speed: number) => {
    setProgress(startFrom);
    if (progressInterval.current) clearInterval(progressInterval.current);
    
    progressInterval.current = window.setInterval(() => {
      setProgress(prev => {
        if (prev >= max) return max;
        return prev + speed;
      });
    }, 200);
  };

  const handleConvert = async () => {
    if (!text || !selectedVoice) return;

    setError(null);
    setAudioUrl(null);

    try {
      // Step 1: Translation/Analysis Phase
      setStatus(LoadingState.TRANSLATING);
      startProgressSimulation(0, 40, 1); // Animate to 40% for analysis
      
      const translatedText = await translateToPortuguese(text);
      
      // Step 2: Generation Phase
      setStatus(LoadingState.READING);
      startProgressSimulation(40, 95, 0.5); // Continue from 40% to 95%
      
      const pcmData = await generateSpeech(translatedText, selectedVoice);
      
      // Finish
      if (progressInterval.current) clearInterval(progressInterval.current);
      setProgress(100);

      // Convert raw PCM to MP3 Blob
      const mp3Blob = createAudioBlob(pcmData);
      const url = URL.createObjectURL(mp3Blob);
      setAudioUrl(url);
      
      setStatus(LoadingState.IDLE);
    } catch (err: any) {
      if (progressInterval.current) clearInterval(progressInterval.current);
      setProgress(0);
      console.error(err);
      setStatus(LoadingState.ERROR);
      setError(err.message || "Failed to generate audio.");
    }
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    // Changed extension to .mp3
    a.download = `${fileName.replace(/\.[^/.]+$/, "")}_PT-BR_${selectedVoice}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const isProcessing = status === LoadingState.READING || status === LoadingState.TRANSLATING;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 bg-[conic-gradient(at_bottom_left,_var(--tw-gradient-stops))] from-slate-900 via-indigo-950 to-slate-900">
      
      <div className="max-w-5xl w-full bg-slate-900/90 backdrop-blur-xl border border-slate-700/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Panel: Input */}
        <div className="w-full md:w-5/12 p-8 border-b md:border-b-0 md:border-r border-slate-700/50 bg-slate-800/20 flex flex-col">
          <div className="mb-8">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
              DocuVoice AI
            </h1>
            <p className="text-slate-400 mt-2 text-sm">Convert Documents to MP3 Audio</p>
          </div>

          <div 
            className={`
              flex-1 relative group border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-300 cursor-pointer flex flex-col items-center justify-center gap-4
              ${fileName ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-600 hover:border-indigo-400 hover:bg-slate-800/50'}
            `}
            onClick={() => !isProcessing && fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              ref={fileInputRef}
              className="hidden" 
              accept=".txt,.pdf"
              onChange={handleFileChange}
              disabled={isProcessing}
            />
            
            <div className={`p-5 rounded-full transition-all duration-500 ${fileName ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-400 group-hover:scale-110'}`}>
              {fileName ? <FileText size={40} /> : <Upload size={40} />}
            </div>
            
            <div className="max-w-[200px]">
              <h3 className="font-semibold text-lg text-slate-200 truncate">
                {fileName || "Upload Document"}
              </h3>
              <p className="text-sm text-slate-400 mt-1">
                {fileName ? "Click to change file" : "Drop PDF or TXT here"}
              </p>
            </div>
          </div>
          
          {text && (
            <div className="mt-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-mono text-slate-500 uppercase">Characters</span>
                <span className="text-xs font-mono text-indigo-300">{text.length.toLocaleString()}</span>
              </div>
              <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 w-full opacity-50"></div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Controls & Result */}
        <div className="w-full md:w-7/12 p-8 flex flex-col relative">
          
          <div className="flex-1 space-y-8">
            {/* Voice Selection */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-indigo-500/20 rounded-lg">
                  <Wand2 size={16} className="text-indigo-400" />
                </div>
                <label className="text-sm font-bold text-slate-200 uppercase tracking-wide">Select Voice Persona</label>
              </div>
              <VoiceSelector 
                selectedVoice={selectedVoice} 
                onSelect={setSelectedVoice} 
                disabled={isProcessing} 
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="text-red-400 shrink-0 mt-0.5" size={18} />
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}
            
            {/* Audio Result Area */}
            {audioUrl && status === LoadingState.IDLE && (
              <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl animate-in zoom-in-95 duration-300">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-emerald-500/20 rounded-full text-emerald-400">
                    <Music size={20} />
                  </div>
                  <h3 className="font-semibold text-emerald-100">Conversion Complete!</h3>
                </div>
                
                <audio 
                  controls 
                  src={audioUrl} 
                  className="w-full mb-4 accent-emerald-500 h-10" 
                />
                
                <button
                  onClick={handleDownload}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <Download size={18} />
                  Download MP3 File
                </button>
              </div>
            )}
          </div>

          {/* Bottom Action Area */}
          <div className="mt-8 pt-8 border-t border-slate-700/50">
            {isProcessing ? (
              <div className="space-y-3">
                 <div className="flex justify-between text-xs text-indigo-300 font-medium font-mono">
                   <div className="flex items-center gap-2">
                      {status === LoadingState.TRANSLATING ? <Languages size={14} className="animate-pulse" /> : <Music size={14} className="animate-pulse" />}
                      <span className="animate-pulse">
                        {status === LoadingState.TRANSLATING ? "ANALYZING LANGUAGE & TRANSLATING..." : "GENERATING AUDIO..."}
                      </span>
                   </div>
                   <span>{Math.round(progress)}%</span>
                 </div>
                 <div className="h-3 bg-slate-700 rounded-full overflow-hidden shadow-inner">
                    <div 
                      className={`h-full bg-[length:200%_100%] animate-[shimmer_2s_infinite] transition-all duration-300 ease-out
                        ${status === LoadingState.TRANSLATING 
                          ? 'bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600' 
                          : 'bg-gradient-to-r from-indigo-600 via-purple-500 to-indigo-600'}
                      `}
                      style={{ width: `${progress}%` }}
                    />
                 </div>
                 <p className="text-center text-xs text-slate-500 mt-2">
                   {status === LoadingState.TRANSLATING ? "Ensuring content is in PT-BR..." : "Using Gemini 2.5 Flash TTS Model"}
                 </p>
              </div>
            ) : (
              <button
                onClick={handleConvert}
                disabled={!text || !selectedVoice}
                className={`
                  w-full py-4 rounded-xl font-bold text-lg shadow-xl transition-all duration-300 flex items-center justify-center gap-3
                  ${!text || !selectedVoice
                    ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-500/25 transform hover:-translate-y-1 active:translate-y-0'}
                `}
              >
                {status === LoadingState.PARSING ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Processing Document...
                  </>
                ) : (
                  <>
                    <RefreshCw className={audioUrl ? "rotate-180" : ""} size={22} />
                    {audioUrl ? "Generate Again" : "Convert to Audio"}
                  </>
                )}
              </button>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default App;