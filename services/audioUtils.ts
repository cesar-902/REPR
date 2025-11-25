/**
 * Decodes a base64 string into a raw Uint8Array byte buffer.
 */
export function base64ToBytes(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes raw PCM data into MP3 format using lamejs.
 * 
 * @param rawPcmData - The raw bytes from Gemini (assumed 16-bit PCM).
 * @param sampleRate - The sample rate (default 24000Hz for Gemini).
 * @returns Blob containing valid MP3 data.
 */
export function createAudioBlob(rawPcmData: Uint8Array, sampleRate: number = 24000): Blob {
  try {
    const lib = window.lamejs;
    if (!lib) {
      throw new Error("MP3 encoder library (lamejs) not loaded.");
    }

    // Gemini returns 16-bit PCM. We need to convert the byte array to 16-bit samples.
    // We create a view on the buffer. 
    // Note: This assumes the system endianness matches the data (usually Little Endian for WAV/RIFF).
    // If audio sounds static-y, we might need manual byte shifting, but usually Int16Array works for Web Audio.
    const samples = new Int16Array(rawPcmData.buffer);

    const channels = 1; // Gemini TTS is usually mono
    const kbps = 128; // Standard MP3 quality
    
    const mp3encoder = new lib.Mp3Encoder(channels, sampleRate, kbps);
    const mp3Data = [];

    // Encode the samples
    // For mono, we pass the samples array as the first argument.
    const mp3Tmp = mp3encoder.encodeBuffer(samples); 
    if (mp3Tmp.length > 0) {
      mp3Data.push(mp3Tmp);
    }

    // Flush the encoder to get the last bit of data
    const mp3Flush = mp3encoder.flush();
    if (mp3Flush.length > 0) {
      mp3Data.push(mp3Flush);
    }

    return new Blob(mp3Data, { type: 'audio/mp3' });
  } catch (e) {
    console.error("MP3 Encoding failed", e);
    // Fallback: Return raw PCM inside a generic binary blob if encoding fails, 
    // though this won't play nicely in standard players.
    return new Blob([rawPcmData], { type: 'application/octet-stream' });
  }
}