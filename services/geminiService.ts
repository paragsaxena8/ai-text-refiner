import { GoogleGenAI } from "@google/genai";
import { MODE_CONFIGS } from '../constants';
import { RefineMode } from '../types';

const MODEL_NAME = 'gemini-2.5-flash';
const TTS_MODEL_NAME = 'gemini-2.5-flash-preview-tts';

// Helper for decoding base64 string to Uint8Array
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to manually decode raw PCM data (16-bit Little Endian) into an AudioBuffer
// Gemini 2.5 Flash TTS returns raw PCM data, not a WAV file with headers.
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  // Create a view of the data as 16-bit integers
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert 16-bit integer (-32768 to 32767) to float (-1.0 to 1.0)
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.error("API_KEY is missing from environment variables.");
    }
    this.ai = new GoogleGenAI({ apiKey: apiKey || '' });
  }

  async streamRefinedText(
    text: string,
    mode: RefineMode,
    onChunk: (text: string) => void
  ): Promise<void> {
    const config = MODE_CONFIGS.find((c) => c.id === mode);
    if (!config) throw new Error(`Invalid mode: ${mode}`);

    try {
      const responseStream = await this.ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: [
          {
            role: 'user',
            parts: [
                { text: config.systemInstruction },
                { text: `\n\n---\nInput Text:\n${text}\n---\nOutput:` }
            ]
          }
        ],
        config: {
          temperature: mode === RefineMode.HUMANIZE ? 0.9 : 0.3,
        }
      });

      for await (const chunk of responseStream) {
        const chunkText = chunk.text;
        if (chunkText) {
          onChunk(chunkText);
        }
      }
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw JSON.parse((error as Error).message);
    }
  }

  async generateSpeech(text: string): Promise<AudioBuffer> {
    try {
      const response = await this.ai.models.generateContent({
        model: TTS_MODEL_NAME,
        contents: [{ parts: [{ text: text.slice(0, 500) }] }], // Limit text length for preview latency
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error("No audio data generated from Gemini.");
      }

      // Gemini TTS output sample rate is 24000Hz
      const sampleRate = 24000;
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });

      // Decode the base64 string to raw bytes
      const audioBytes = decode(base64Audio);

      // Manually decode the raw PCM data into an AudioBuffer
      const audioBuffer = await decodeAudioData(audioBytes, audioContext, sampleRate, 1);

      return audioBuffer;

    } catch (error) {
      console.error("TTS Error:", error);
      throw error;
    }
  }
}

export const geminiService = new GeminiService();