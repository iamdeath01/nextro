import { GoogleGenAI, Type, FunctionDeclaration, Modality, LiveServerMessage } from "@google/genai";
import { CallAnalysis } from "../types";
import { supabaseDb } from "./supabaseService";

// Helper for audio encoding
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Helper for audio decoding
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to create PCM Blob
function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Live Agent Service ---

const lookupCustomerTool: FunctionDeclaration = {
  name: 'lookupCustomer',
  description: 'Search for a customer by name, order ID, or phone number to retrieve their order details and refund status.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'The name, order ID, or phone number provided by the caller.'
      }
    },
    required: ['query']
  }
};

export class LiveAgentSession {
  private client: GoogleGenAI;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private sessionPromise: Promise<any> | null = null;
  private stream: MediaStream | null = null;
  private sources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private onTranscriptUpdate: (text: string) => void;
  private currentTranscript: string = "";

  constructor(apiKey: string, companyPolicy: string, onTranscriptUpdate: (text: string) => void) {
    this.client = new GoogleGenAI({ apiKey });
    this.onTranscriptUpdate = onTranscriptUpdate;
    this.initializeSession(companyPolicy);
  }

  private async initializeSession(policy: string) {
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const systemInstruction = `
      You are RefundOps AI, a professional, empathetic, and efficient customer support agent for an e-commerce store.
      
      Company Policy Context:
      ${policy}

      Your Goal:
      1. Greet the customer warmly.
      2. Identify them by asking for their Name or Order ID.
      3. Use the 'lookupCustomer' tool to find their record.
      4. Determine if they want a refund, exchange, or have a complaint.
      5. Assess their frustration level (be soothing if they are angry).
      6. Provide a resolution based on the policy (e.g., if damaged -> offer refund; if buyer's remorse -> offer store credit).

      Do not break character. Speak conversationally.
    `;

    this.sessionPromise = this.client.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => {
          this.startAudioInput();
        },
        onmessage: async (message: LiveServerMessage) => {
          this.handleMessage(message);
        },
        onclose: () => {
          console.log("Session closed");
        },
        onerror: (err) => {
          console.error("Session error:", err);
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
        },
        systemInstruction: systemInstruction,
        tools: [{ functionDeclarations: [lookupCustomerTool] }],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      }
    });
  }

  private startAudioInput() {
    if (!this.inputAudioContext || !this.stream) return;

    const source = this.inputAudioContext.createMediaStreamSource(this.stream);
    const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

    scriptProcessor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = createBlob(inputData);
      this.sessionPromise?.then(session => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    source.connect(scriptProcessor);
    scriptProcessor.connect(this.inputAudioContext.destination);
  }

  private async handleMessage(message: LiveServerMessage) {
    // Handle Transcriptions
    if (message.serverContent?.inputTranscription) {
       const text = message.serverContent.inputTranscription.text;
       this.currentTranscript += `Customer: ${text}\n`;
       this.onTranscriptUpdate(this.currentTranscript);
    }
    if (message.serverContent?.outputTranscription) {
        const text = message.serverContent.outputTranscription.text;
        // Optimization: append partially or wait for turnComplete. For simplicity, we append as it comes.
        // But to avoid spamming the UI, we might want to buffer. 
        // For this demo, we assume the user reads the final log, but we update UI live.
        if (message.serverContent.turnComplete) {
            this.currentTranscript += `AI: ${text}\n`;
            this.onTranscriptUpdate(this.currentTranscript);
        }
    }

    // Handle Function Calling
    if (message.toolCall) {
      for (const fc of message.toolCall.functionCalls) {
        if (fc.name === 'lookupCustomer') {
          const query = (fc.args as any).query;
          console.log(`Looking up customer: ${query}`);
          const customer = await supabaseDb.findCustomer(query);
          const result = customer 
            ? JSON.stringify(customer) 
            : "Customer not found. Ask for the correct Order ID or Name spelling.";
          
          this.sessionPromise?.then(session => {
            session.sendToolResponse({
              functionResponses: {
                id: fc.id,
                name: fc.name,
                response: { result }
              }
            });
          });
        }
      }
    }

    // Handle Audio Output
    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    if (base64Audio && this.outputAudioContext) {
      this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        this.outputAudioContext,
        24000,
        1
      );
      const source = this.outputAudioContext.createBufferSource();
      source.buffer = audioBuffer;
      const outputNode = this.outputAudioContext.createGain(); // Could add volume control here
      outputNode.connect(this.outputAudioContext.destination);
      source.connect(outputNode);
      
      source.addEventListener('ended', () => {
        this.sources.delete(source);
      });
      
      source.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;
      this.sources.add(source);
    }
    
    // Handle Interruption
    if (message.serverContent?.interrupted) {
        this.sources.forEach(s => s.stop());
        this.sources.clear();
        this.nextStartTime = 0;
    }
  }

  async stop() {
    this.stream?.getTracks().forEach(t => t.stop());
    this.inputAudioContext?.close();
    this.outputAudioContext?.close();
    // We can't explicitly "close" the live session object in the SDK currently other than letting it go out of scope or refresh
    // but stopping media tracks is sufficient for the demo.
  }

  getTranscript() {
      return this.currentTranscript;
  }
}

// --- Post-Call Analysis Service ---

export async function analyzeCallTranscript(apiKey: string, transcript: string): Promise<CallAnalysis> {
  const genAI = new GoogleGenAI({ apiKey });
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `
    Analyze the following customer service call transcript and extract structured data in JSON format.
    
    Transcript:
    ${transcript}

    Return JSON matching this schema:
    {
      "caller_name": "string (Unknown if not found)",
      "caller_phone": "string (Unknown if not found)",
      "order_id": "string (Unknown if not found)",
      "intent": "one of: refund, complaint, delivery_issue, product_issue, general_inquiry",
      "reason": "string (short reason)",
      "anger_score": number (0-10),
      "urgency_score": number (0-10),
      "summary": "string (1-2 sentences)",
      "action": "one of: escalate, resolve, follow-up, manager_review"
    }
  `;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: "application/json" }
  });

  return JSON.parse(result.response.text());
}

// --- Report Generation Service ---

export async function generateDailyReport(apiKey: string, calls: CallAnalysis[]): Promise<string> {
    const genAI = new GoogleGenAI({ apiKey });
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const dataStr = JSON.stringify(calls);
    const prompt = `
        You are an Operations Manager. Generate a concise Daily Intelligence Report email body based on today's call data.
        
        Data:
        ${dataStr}

        Include:
        1. Total calls and breakdown by intent.
        2. Top refund reasons.
        3. Trend analysis (Are people angrier today?).
        4. Recommendations for tomorrow.
        
        Format as a professional HTML email body (no <html> tags, just the body content).
    `;

    const result = await model.generateContent(prompt);
    return result.response.text();
}
