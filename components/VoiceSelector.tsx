import React from 'react';
import { VoiceOption, VOICE_OPTIONS } from '../types';
import { Mic } from 'lucide-react';

interface Props {
  selectedVoice: string;
  onSelect: (id: string) => void;
  disabled: boolean;
}

export const VoiceSelector: React.FC<Props> = ({ selectedVoice, onSelect, disabled }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {VOICE_OPTIONS.map((voice) => (
        <button
          key={voice.id}
          onClick={() => onSelect(voice.id)}
          disabled={disabled}
          className={`
            relative p-3 rounded-xl border flex flex-col items-center justify-center transition-all duration-200
            ${selectedVoice === voice.id 
              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-500/10' 
              : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:border-slate-600'}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          <div className={`mb-2 p-2 rounded-full ${selectedVoice === voice.id ? 'bg-indigo-500/20' : 'bg-slate-700/50'}`}>
             <Mic size={16} className={selectedVoice === voice.id ? 'text-indigo-400' : 'text-slate-500'} />
          </div>
          <span className="text-sm font-medium">{voice.name}</span>
          <span className="text-xs opacity-60 mt-0.5">{voice.gender}</span>
        </button>
      ))}
    </div>
  );
};