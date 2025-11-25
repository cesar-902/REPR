export enum LoadingState {
  IDLE = 'IDLE',
  PARSING = 'PARSING',
  TRANSLATING = 'TRANSLATING', // New state for the translation phase
  READING = 'READING', // Used for API generation state now
  ERROR = 'ERROR'
}

export interface VoiceOption {
  name: string;
  id: string; // voiceURI or API voice name
  lang: string;
  default: boolean;
}

// Simplified type for global libraries loaded via CDN
declare global {
  interface Window {
    pdfjsLib: any;
    lamejs: any;
  }
}