import { GoogleGenAI, Modality } from "@google/genai";
import { base64ToBytes } from "./audioUtils";

/**
 * Gemini Text-to-Speech Service
 * Uses the gemini-2.5-flash-preview-tts model.
 */

// Initialize Gemini API Client
// process.env.API_KEY is automatically injected by the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const GEMINI_VOICES = [
  { id: 'Puck', name: 'Puck', lang: 'Tenor (Multilingual)', default: false },
  { id: 'Charon', name: 'Charon', lang: 'Deep (Multilingual)', default: false },
  { id: 'Kore', name: 'Kore', lang: 'Balanced (Multilingual)', default: true },
  { id: 'Fenrir', name: 'Fenrir', lang: 'Deep/Gruff (Multilingual)', default: false },
  { id: 'Zephyr', name: 'Zephyr', lang: 'High (Multilingual)', default: false },
];

/**
 * Translates text to Brazilian Portuguese if it isn't already.
 * Uses the fast gemini-2.5-flash model.
 */
export const translateToPortuguese = async (text: string): Promise<string> => {
  try {
    if (!text || !text.trim()) return "";

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: `You are an automated language normalization engine.
        
        YOUR MISSION:
        1. Analyze the input text.
        2. Detect the language.
        
        LOGIC FLOW:
        - IF the text is ALREADY in Portuguese (Brazilian or European): Return the input text EXACTLY as is. Do not change words, do not summarize, do not fix grammar. Preserve it 100%.
        - IF the text is in ANY OTHER LANGUAGE (English, Spanish, French, etc.): Translate it to natural-sounding Brazilian Portuguese.
        
        OUTPUT RULES:
        - Output ONLY the final text.
        - NO conversational filler (e.g., "Here is the translation", "The text is already in Portuguese").
        - NO markdown formatting code blocks.
        `
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: text }]
        }
      ],
    });

    const translatedText = response.text;
    if (!translatedText) {
       console.warn("Translation/Analysis returned empty. Candidate info:", response.candidates?.[0]);
       // Fallback: If Gemini blocked it or failed, return original text to at least try converting audio
       return text; 
    }
    return translatedText.trim();
  } catch (error: any) {
    console.error("Translation Error:", error);
    // Fallback on error: return original text
    return text;
  }
};

export const generateSpeech = async (text: string, voiceName: string): Promise<Uint8Array> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
      throw new Error("No audio content returned from Gemini. The text might be too long or filtered.");
    }

    return base64ToBytes(base64Audio);
  } catch (error: any) {
    console.error("Gemini TTS Error:", error);
    throw new Error(error.message || "Failed to generate speech with Gemini.");
  }
};