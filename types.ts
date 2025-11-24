export enum LoadingState {
  IDLE = 'IDLE',
  PARSING = 'PARSING',
  GENERATING = 'GENERATING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface VoiceOption {
  name: string;
  id: string; // correlates to Gemini voice names
  gender: 'Male' | 'Female';
}

export const VOICE_OPTIONS: VoiceOption[] = [
  { name: 'Puck', id: 'Puck', gender: 'Male' },
  { name: 'Charon', id: 'Charon', gender: 'Male' },
  { name: 'Kore', id: 'Kore', gender: 'Female' },
  { name: 'Fenrir', id: 'Fenrir', gender: 'Male' },
  { name: 'Zephyr', id: 'Zephyr', gender: 'Female' },
];

// Simplified type for the global PDF.js library loaded via script tag
declare global {
  interface Window {
    pdfjsLib: any;
  }
}