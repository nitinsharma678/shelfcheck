import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Sparkles, X, Check, Volume2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { parseVoiceInventoryCommand, ParsedVoiceItem } from '../utils/voiceParser';

interface VoiceInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyVoiceData: (data: ParsedVoiceItem) => void;
}

// Browser speech recognition type declaration
type SpeechRecognitionType = any;

export const VoiceInputModal: React.FC<VoiceInputModalProps> = ({
  isOpen,
  onClose,
  onApplyVoiceData,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedVoiceItem | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionType | null>(null);

  // Initialize SpeechRecognition on mount
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      toast.error('Web Speech API is not supported in this browser. Use sample commands or typing below.');
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-IN'; // Optimized for Indian English & bilingual retail grocery terms

      recognition.onstart = () => {
        setIsListening(true);
        setTranscript('');
        setParsedResult(null);
      };

      recognition.onresult = (event: any) => {
        const current = event.resultIndex;
        const text = event.results[current][0].transcript;
        setTranscript(text);
        const parsed = parseVoiceInventoryCommand(text);
        setParsedResult(parsed);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          toast.error('Microphone permission was denied.');
        } else if (event.error !== 'no-speech') {
          toast.error(`Voice error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  // Test with preset retail samples
  const handleSimulateVoice = (sampleText: string) => {
    setTranscript(sampleText);
    const parsed = parseVoiceInventoryCommand(sampleText);
    setParsedResult(parsed);
    toast.success(`Voice Recognized: "${sampleText}"`);
  };

  const handleApply = () => {
    if (parsedResult) {
      onApplyVoiceData(parsedResult);
      stopListening();
      onClose();
    } else {
      toast.error('Please speak or select a command first.');
    }
  };

  // Auto-start listening when modal opens if supported
  useEffect(() => {
    if (isOpen && speechSupported) {
      const timer = setTimeout(() => {
        startListening();
      }, 300);
      return () => clearTimeout(timer);
    } else {
      stopListening();
    }
  }, [isOpen, speechSupported]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white border border-gray-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border ${
              isListening 
                ? 'bg-rose-50 border-rose-200 text-rose-600 animate-pulse' 
                : 'bg-emerald-50 border-emerald-200 text-emerald-600'
            }`}>
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                Voice-Controlled Inventory
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Web Speech API
                </span>
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Speak commands like &ldquo;Add 5 packets of Milk&rdquo; to auto-fill inventory
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Active Listening Mic Visualizer */}
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <div className="relative">
              {isListening && (
                <>
                  <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                  <div className="absolute -inset-3 rounded-full bg-emerald-500/10 animate-pulse" />
                </>
              )}
              <button
                onClick={isListening ? stopListening : startListening}
                className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lg transition-transform active:scale-95 ${
                  isListening
                    ? 'bg-rose-500 shadow-rose-500/30 ring-4 ring-rose-100'
                    : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30'
                }`}
                title={isListening ? 'Click to stop listening' : 'Click to start voice recognition'}
              >
                {isListening ? (
                  <MicOff className="w-8 h-8 animate-pulse text-white" />
                ) : (
                  <Mic className="w-8 h-8 text-white" />
                )}
              </button>
            </div>

            <div className="mt-4">
              <span
                className={`text-xs font-bold font-mono px-3 py-1 rounded-full border inline-flex items-center gap-1.5 ${
                  isListening
                    ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                    : 'bg-gray-100 text-gray-600 border-gray-200'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-rose-500 animate-ping' : 'bg-gray-400'}`} />
                {isListening ? 'Listening live via Web Speech API...' : 'Microphone Ready — Click to Speak'}
              </span>
            </div>

            {/* Live Transcript Display */}
            <div className="mt-4 w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 min-h-[72px] flex items-center justify-center text-center">
              {transcript ? (
                <p className="text-sm font-semibold text-gray-900 italic">
                  &ldquo;{transcript}&rdquo;
                </p>
              ) : (
                <p className="text-xs text-gray-400">
                  Say: &ldquo;Add 5 packets of Milk&rdquo; or &ldquo;10 bags of Atta at 245 rupees&rdquo;
                </p>
              )}
            </div>
          </div>

          {/* Extracted Fields Preview */}
          {parsedResult && (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  Auto-Extracted Inventory Fields
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  Ready to auto-fill
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white border border-emerald-100 rounded-xl p-2.5">
                  <span className="text-[10px] text-gray-400 font-bold block uppercase">Product Name</span>
                  <span className="text-xs font-bold text-gray-900 truncate block mt-0.5">
                    {parsedResult.name}
                  </span>
                </div>

                <div className="bg-white border border-emerald-100 rounded-xl p-2.5">
                  <span className="text-[10px] text-gray-400 font-bold block uppercase">Quantity & Unit</span>
                  <span className="text-xs font-bold text-emerald-700 font-mono block mt-0.5">
                    {parsedResult.quantity} {parsedResult.unit}
                  </span>
                </div>

                <div className="bg-white border border-emerald-100 rounded-xl p-2.5">
                  <span className="text-[10px] text-gray-400 font-bold block uppercase">Category</span>
                  <span className="text-xs font-bold text-gray-800 block mt-0.5">
                    {parsedResult.category}
                  </span>
                </div>

                <div className="bg-white border border-emerald-100 rounded-xl p-2.5">
                  <span className="text-[10px] text-gray-400 font-bold block uppercase">Est. Price</span>
                  <span className="text-xs font-bold text-gray-900 font-mono block mt-0.5">
                    ₹{parsedResult.price}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Voice Simulation Buttons (Ensures 100% testability across all browsers/environments) */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              Quick Test Prompts (Click to Simulate Voice Command):
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                'Add 5 packets of Milk at 68 rupees',
                'Add 10 bags of Atta at 245 rupees',
                '24 bottles of Sunflower Oil at 165 rs',
                'Add 50 packs of Parle-G biscuits',
                '18 bars of Dettol Soap at 45 rupees',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleSimulateVoice(sample)}
                  className="px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-gray-200 text-gray-700 text-xs font-medium transition active:scale-95 text-left"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50/80">
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:text-gray-900 transition"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={!parsedResult}
            onClick={handleApply}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center gap-2 shadow-sm active:scale-95 transition"
          >
            <Check className="w-4 h-4" />
            <span>Apply to Inventory Form</span>
          </button>
        </div>
      </div>
    </div>
  );
};
