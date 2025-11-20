import React, { useState } from 'react';
import { generateVideo } from '../services/geminiService';
import { Loader2, Video, Sparkles, AlertCircle } from 'lucide-react';

interface VeoGeneratorProps {
  onVideoGenerated: (url: string, prompt: string) => void;
}

export const VeoGenerator: React.FC<VeoGeneratorProps> = ({ onVideoGenerated }) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showKeySelector, setShowKeySelector] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);

    try {
      const url = await generateVideo(prompt);
      if (url) {
        onVideoGenerated(url, prompt);
        setPrompt(''); // clear after success
      } else {
        setError("Failed to generate video. Please try a different prompt.");
      }
    } catch (err: any) {
      if (err.message === "API_KEY_REQUIRED") {
        setShowKeySelector(true);
      } else {
        setError(err.message || "An unexpected error occurred.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenKeySelector = async () => {
    if (window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
        setShowKeySelector(false);
        // Retry generation immediately or let user click button again?
        // Let user click again to be safe/clear.
      } catch (e) {
        console.error("Error selecting key:", e);
      }
    }
  };

  return (
    <div className="p-4 flex flex-col gap-4 h-full overflow-y-auto">
      <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 p-4 rounded-xl border border-white/10">
        <div className="flex items-center gap-2 mb-2 text-cyan-400 font-semibold">
          <Sparkles size={18} />
          <h3>AI Video Generator (Veo)</h3>
        </div>
        <p className="text-xs text-gray-300 mb-4">
          Generate high-quality video clips using Google's Veo model. Describe the scene, movement, and style.
        </p>
        
        <textarea
          className="w-full h-32 bg-gray-950/50 border border-gray-700 rounded-lg p-3 text-sm text-white placeholder-gray-500 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none resize-none transition-all"
          placeholder="A neon hologram of a cat driving at top speed in a cyberpunk city..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isGenerating}
        />

        {error && (
          <div className="mt-3 p-2 bg-red-900/30 border border-red-800 rounded text-xs text-red-200 flex items-center gap-2">
            <AlertCircle size={12} />
            {error}
          </div>
        )}

        {showKeySelector && (
          <div className="mt-3 p-3 bg-yellow-900/20 border border-yellow-700/50 rounded flex flex-col gap-2">
             <p className="text-xs text-yellow-200">Veo requires a selected API key.</p>
             <div className="flex gap-2 items-center">
                <button 
                  onClick={handleOpenKeySelector}
                  className="text-xs bg-yellow-600 hover:bg-yellow-500 text-white px-3 py-1.5 rounded font-medium"
                >
                  Select API Key
                </button>
                <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-[10px] underline text-gray-400">
                  Billing Info
                </a>
             </div>
          </div>
        )}

        <button
          className={`mt-4 w-full py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all ${
            isGenerating 
              ? 'bg-gray-700 cursor-not-allowed text-gray-400' 
              : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-900/20'
          }`}
          onClick={handleGenerate}
          disabled={isGenerating || !prompt}
        >
          {isGenerating ? (
            <>
              <Loader2 className="animate-spin" size={16} />
              Generating (this may take a minute)...
            </>
          ) : (
            <>
              <Video size={16} />
              Generate Video
            </>
          )}
        </button>
      </div>
      
      <div className="flex-1">
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Tips</h4>
        <ul className="text-xs text-gray-500 space-y-2 list-disc list-inside">
           <li>Be specific about lighting (e.g., "cinematic lighting", "sunset").</li>
           <li>Describe camera movement (e.g., "drone shot", "slow zoom").</li>
           <li>Mention the style (e.g., "photorealistic", "cartoon", "claymation").</li>
           <li>Video generation can take 1-2 minutes.</li>
        </ul>
      </div>
    </div>
  );
};
