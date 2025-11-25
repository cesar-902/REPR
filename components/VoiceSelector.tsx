import React, { useEffect } from 'react';
import { VoiceOption } from '../types';
import { Mic, Check } from 'lucide-react';
import { GEMINI_VOICES } from '../services/geminiService';

interface Props {
  selectedVoice: string;
  onSelect: (id: string) => void;
  disabled: boolean;
}

export const VoiceSelector: React.FC<Props> = ({ selectedVoice, onSelect, disabled }) => {
  
  useEffect(() => {
    // Select default voice if none selected
    if (!selectedVoice) {
      const defaultVoice = GEMINI_VOICES.find(v => v.default) || GEMINI_VOICES[0];
      onSelect(defaultVoice.id);
    }
  }, [selectedVoice, onSelect]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {GEMINI_VOICES.map((voice) => (
        <button
          key={voice.id}
          onClick={() => onSelect(voice.id)}
          disabled={disabled}
          className={`
            relative p-3 rounded-xl border flex items-center gap-3 text-left transition-all duration-200
            ${selectedVoice === voice.id 
              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-500/10' 
              : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:border-slate-600'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer transform hover:-translate-y-0.5'}
          `}
        >
          <div className={`p-2 rounded-full shrink-0 ${selectedVoice === voice.id ? 'bg-indigo-500/20' : 'bg-slate-700/50'}`}>
             <Mic size={16} className={selectedVoice === voice.id ? 'text-indigo-400' : 'text-slate-500'} />
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="text-sm font-medium truncate flex items-center gap-2">
              {voice.name}
              {selectedVoice === voice.id && <Check size={12} className="text-emerald-400" />}
            </div>
            <div className="text-xs opacity-60 mt-0.5 truncate">{voice.lang}</div>
          </div>
        </button>
      ))}
    </div>
  );
};
