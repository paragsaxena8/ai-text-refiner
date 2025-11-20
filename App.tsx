import React, { useState, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { Button } from './components/Button';
import { StatsBar } from './components/StatsBar';
import { MODE_CONFIGS, Icons } from './constants';
import { RefineMode, ProcessingState } from './types';
import { geminiService } from './services/geminiService';

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [activeMode, setActiveMode] = useState<RefineMode>(RefineMode.CLEAN);
  const [processing, setProcessing] = useState<ProcessingState>({ isProcessing: false, error: null });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleProcess = async () => {
    if (!inputText.trim()) return;

    setProcessing({ isProcessing: true, error: null });
    setOutputText('');

    try {
      await geminiService.streamRefinedText(inputText, activeMode, (chunk) => {
        setOutputText(prev => prev + chunk);
      });
    } catch (err: any) {
      setProcessing({ isProcessing: false, error: err.message || 'Something went wrong. Please try again.' });
    } finally {
      setProcessing(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const handleTTS = async () => {
    if (!outputText.trim() || audioPlaying) return;
    setAudioPlaying(true);
    try {
        const audioBuffer = await geminiService.generateSpeech(outputText);
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.onended = () => setAudioPlaying(false);
        source.start(0);
    } catch (err) {
        console.error(err);
        setAudioPlaying(false);
        alert("Failed to generate speech. Please try again.");
    }
  };

  const copyToClipboard = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearAll = () => {
    if(inputText && confirm("Clear all text?")) {
        setInputText('');
        setOutputText('');
        setProcessing({ isProcessing: false, error: null });
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Process: Ctrl + Enter
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleProcess();
      }
      // Copy Output: Ctrl + Shift + C (to avoid conflict with normal copy)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        copyToClipboard();
      }
      // Clear All: Ctrl + D (Prevent bookmark)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        clearAll();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inputText, outputText, activeMode]);

  const activeConfig = MODE_CONFIGS.find(m => m.id === activeMode) || MODE_CONFIGS[0];

  return (
    <div className="min-h-screen flex flex-col bg-zinc-100 text-black font-sans">
      <Header />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 py-8">

        {/* Main Tool Container */}
        <div className="flex flex-col gap-8">

            {/* Toolbar */}
            <div className="bg-white p-4 border-2 border-black neobrutalist-shadow flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex flex-wrap gap-3 justify-center sm:justify-start w-full">
                     {MODE_CONFIGS.map((mode) => (
                        <button
                            key={mode.id}
                            onClick={() => setActiveMode(mode.id)}
                            className={`
                                px-4 py-2 text-sm font-bold uppercase tracking-wide transition-all flex items-center gap-2 border-2 border-black
                                ${activeMode === mode.id
                                    ? 'bg-[#ccff00] text-black shadow-[4px_4px_0px_0px_#000] translate-x-[-2px] translate-y-[-2px]'
                                    : 'bg-white text-black hover:bg-gray-50 hover:shadow-[2px_2px_0px_0px_#000]'
                                }
                            `}
                        >
                            {React.cloneElement(mode.icon as React.ReactElement<{ className?: string }>, { className: "w-5 h-5" })}
                            <span className="hidden md:inline">{mode.label}</span>
                            <span className="md:hidden">{mode.label.split(' ')[0]}</span>
                        </button>
                     ))}
                </div>
                <div className="w-full sm:w-auto min-w-[180px]">
                     <Button
                        onClick={handleProcess}
                        disabled={!inputText || processing.isProcessing}
                        isLoading={processing.isProcessing}
                        className="w-full"
                        size="md"
                        title="Ctrl+Enter to process"
                     >
                        {processing.isProcessing ? 'Working...' : 'Refine Text'}
                     </Button>
                </div>
            </div>

            <div className="text-sm font-bold px-2 flex items-center gap-2">
               <span className="bg-black text-[#ccff00] px-2 py-1 text-xs uppercase">Mode</span>
               <span className="uppercase tracking-wide">{activeConfig.label}: {activeConfig.description}</span>
            </div>

            {/* Editor Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[600px]">

                {/* Input Section */}
                <div className="flex flex-col bg-white border-2 border-black neobrutalist-shadow h-full transition-all focus-within:shadow-[6px_6px_0px_0px_#000] focus-within:translate-x-[-2px] focus-within:translate-y-[-2px]">
                     <div className="px-4 py-3 bg-gray-100 border-b-2 border-black flex justify-between items-center">
                        <h3 className="font-black text-black text-sm uppercase tracking-wider">Input</h3>
                        <div className="flex gap-3">
                            <button
                                onClick={() => navigator.clipboard.readText().then(t => setInputText(t))}
                                className="text-xs font-bold uppercase border border-black px-2 py-1 bg-white hover:bg-[#ccff00] transition-colors"
                            >
                                Paste
                            </button>
                            <button
                                onClick={clearAll}
                                title="Ctrl+D"
                                className="text-xs font-bold uppercase border border-black px-2 py-1 bg-white hover:bg-rose-400 transition-colors"
                            >
                                Clear
                            </button>
                        </div>
                     </div>
                     <textarea
                        ref={inputRef}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="TYPE OR PASTE YOUR TEXT HERE..."
                        className="flex-1 p-6 w-full resize-none outline-none text-black text-lg leading-relaxed font-medium focus:bg-yellow-50 transition-colors placeholder:text-gray-400"
                     />
                     <StatsBar text={inputText} label="SOURCE" />
                </div>

                {/* Output Section */}
                <div className="flex flex-col bg-white border-2 border-black neobrutalist-shadow h-full relative transition-all focus-within:shadow-[6px_6px_0px_0px_#000] focus-within:translate-x-[-2px] focus-within:translate-y-[-2px]">
                     <div className="px-4 py-3 bg-gray-100 border-b-2 border-black flex justify-between items-center">
                        <h3 className="font-black text-black text-sm uppercase tracking-wider">Output</h3>
                        <div className="flex gap-3">
                             <button
                                onClick={handleTTS}
                                disabled={!outputText || audioPlaying}
                                className={`text-xs flex items-center gap-2 font-bold uppercase border border-black px-2 py-1 transition-colors
                                    ${audioPlaying ? 'bg-[#ccff00] text-black' : 'bg-white hover:bg-[#ccff00]'}
                                `}
                             >
                                <Icons.SpeakerWave className={audioPlaying ? 'animate-pulse' : ''}/>
                                {audioPlaying ? 'Playing...' : 'Listen'}
                             </button>
                             <button
                                onClick={copyToClipboard}
                                disabled={!outputText}
                                title="Ctrl+Shift+C"
                                className={`text-xs flex items-center gap-2 font-bold uppercase border border-black px-2 py-1 transition-colors
                                    ${copied ? 'bg-black text-white' : 'bg-white hover:bg-[#ccff00]'}
                                `}
                             >
                                {copied ? <Icons.CheckBadge className="w-3 h-3"/> : <Icons.Copy className="w-3 h-3"/>}
                                {copied ? 'Copied!' : 'Copy'}
                             </button>
                        </div>
                     </div>

                     <div className="flex-1 relative bg-white">
                        {processing.error ? (
                            <div className="absolute inset-0 flex items-center justify-center text-black p-8 text-center bg-rose-100 font-bold border-2 border-rose-500 m-4">
                                ERROR: {processing.error}
                            </div>
                        ) : (
                            <textarea
                                readOnly
                                value={outputText}
                                placeholder="RESULT WILL APPEAR HERE..."
                                className="absolute inset-0 p-6 w-full h-full resize-none outline-none text-black text-lg leading-relaxed bg-transparent font-medium"
                            />
                        )}

                        {processing.isProcessing && !outputText && (
                            <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-10">
                                <div className="flex flex-col items-center gap-4">
                                    <div className="w-12 h-12 border-8 border-gray-200 border-t-black rounded-none animate-spin"></div>
                                    <span className="text-lg text-black font-black uppercase tracking-widest animate-pulse bg-[#ccff00] px-2">Processing</span>
                                </div>
                            </div>
                        )}
                     </div>

                     <StatsBar text={outputText} label="RESULT" />
                </div>
            </div>
        </div>

        <div className="mt-12 border-t-2 border-black pt-6 flex justify-between items-center text-xs font-bold uppercase tracking-wider">
             <p>Powered by Gemini AI</p>
             <div className="flex gap-4 opacity-50">
                <span>Ctrl+Enter: Process</span>
                <span>Ctrl+Shift+C: Copy</span>
                <span>Ctrl+D: Clear</span>
             </div>
        </div>

      </main>
    </div>
  );
};

export default App;