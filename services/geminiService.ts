import { GoogleGenAI, Modality } from "@google/genai";
import { base64ToBytes } from "./audioUtils";

const API_KEY = process.env.API_KEY || '';

export const generateSpeech = async (text: string, voiceName: string): Promise<Uint8Array> => {
  if (!API_KEY) throw new Error("API Key is missing.");

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  // Truncate text if it's excessively long to avoid token limits in this demo
  // A rough estimate: 1 token ~= 4 characters. Max output tokens need to account for audio generation.
  // We'll limit input text to ~2000 characters for safety in this specific demo configuration.
  const safeText = text.length > 2000 ? text.substring(0, 2000) + "..." : text;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [
        {
          parts: [
            { text: safeText }
          ]
        }
      ],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName
            }
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("No audio data returned from Gemini.");
    }

    return base64ToBytes(base64Audio);

  } catch (error) {
    console.error("Gemini TTS Error:", error);
    throw error;
  }
};