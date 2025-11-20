import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Plus, Wand2, Image as ImageIcon, Music, Type, Download, Settings, ChevronLeft, Layout, Grid, Search } from 'lucide-react';
import { generateCreativeIdeas, generateImage } from './services/geminiService';
import { VeoGenerator } from './components/VeoGenerator';
import { Timeline } from './components/Timeline';
import { Project, Track, Clip, MediaType } from './types';

// Mock Initial State
const INITIAL_PROJECT: Project = {
  id: 'proj_1',
  name: 'Untitled Video',
  tracks: [
    { id: 't1', type: MediaType.VIDEO, name: 'Main Track', clips: [] },
    { id: 't2', type: MediaType.AUDIO, name: 'Background Music', clips: [] },
    { id: 't3', type: MediaType.TEXT, name: 'Captions', clips: [] }
  ],
  duration: 30
};

export default function App() {
  // State
  const [project, setProject] = useState<Project>(INITIAL_PROJECT);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'media' | 'ai' | 'text' | 'effects'>('media');
  const [aiPrompt, setAiPrompt] = useState('');
  const [generatedAssets, setGeneratedAssets] = useState<Array<{type: 'image' | 'video', src: string, prompt: string}>>([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  
  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const playIntervalRef = useRef<number | null>(null);

  // Playback Logic
  useEffect(() => {
    if (isPlaying) {
      playIntervalRef.current = window.setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= project.duration) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 0.1;
        });
      }, 100);
    } else {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    }
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, project.duration]);

  // Determine what to show in player
  const currentVideoClip = project.tracks
    .find(t => t.type === MediaType.VIDEO)
    ?.clips.find(c => currentTime >= c.startTime && currentTime < c.startTime + c.duration);
  
  const currentImageClip = !currentVideoClip ? project.tracks
    .find(t => t.type === MediaType.IMAGE || t.type === MediaType.VIDEO) // Fallback to check image on video track or explicit image
    ?.clips.find(c => currentTime >= c.startTime && currentTime < c.startTime + c.duration && c.type === MediaType.IMAGE) : null;

  const activeMediaSrc = currentVideoClip?.src || currentImageClip?.src;

  // Actions
  const handleGenerateImage = async () => {
    if(!aiPrompt) return;
    setIsGeneratingImage(true);
    try {
        const url = await generateImage(aiPrompt);
        if(url) {
            setGeneratedAssets(prev => [{ type: 'image', src: url, prompt: aiPrompt }, ...prev]);
        }
    } catch(e) {
        console.error(e);
    } finally {
        setIsGeneratingImage(false);
        setAiPrompt('');
    }
  };

  const addClipToTimeline = (asset: {type: string, src: string, prompt?: string}) => {
    const type = asset.type === 'video' ? MediaType.VIDEO : MediaType.IMAGE;
    const trackId = type === MediaType.VIDEO ? 't1' : 't1'; // Simplified: put both on main track for now
    
    // Calculate start time (after last clip or at playhead)
    const track = project.tracks.find(t => t.id === trackId);
    let startTime = 0;
    if (track && track.clips.length > 0) {
        const lastClip = track.clips[track.clips.length - 1];
        startTime = lastClip.startTime + lastClip.duration;
    }

    const newClip: Clip = {
        id: Math.random().toString(36).substr(2, 9),
        type,
        src: asset.src,
        name: asset.prompt || 'New Clip',
        duration: 5, // Default duration
        startTime,
        offset: 0,
        thumbnail: asset.src
    };

    setProject(prev => ({
        ...prev,
        tracks: prev.tracks.map(t => {
            if (t.id === trackId) {
                return { ...t, clips: [...t.clips, newClip] };
            }
            return t;
        }),
        duration: Math.max(prev.duration, startTime + 5)
    }));
  };

  const deleteClip = (trackId: string, clipId: string) => {
    setProject(prev => ({
        ...prev,
        tracks: prev.tracks.map(t => {
            if (t.id === trackId) {
                return { ...t, clips: t.clips.filter(c => c.id !== clipId) };
            }
            return t;
        })
    }));
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-300 overflow-hidden font-sans">
      {/* Header */}
      <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-900/50">
                C
            </div>
            <h1 className="font-semibold text-white tracking-tight">CapCut AI Studio</h1>
            <nav className="flex gap-1 ml-6 bg-gray-800 p-1 rounded-md">
                 {['Edit', 'Export', 'Window'].map(item => (
                     <button key={item} className="px-3 py-1 text-xs hover:bg-gray-700 rounded transition-colors">{item}</button>
                 ))}
            </nav>
        </div>
        <div className="flex items-center gap-3">
             <div className="px-3 py-1.5 bg-gray-800 rounded-md text-xs flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                Autosaved
             </div>
             <button className="bg-cyan-500 hover:bg-cyan-400 text-black px-4 py-1.5 rounded-md text-sm font-semibold transition-colors flex items-center gap-2">
                <Download size={14} /> Export
             </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar: Asset Library */}
        <aside className="w-80 bg-gray-900 flex flex-col border-r border-gray-800 z-40">
            {/* Tabs */}
            <div className="flex h-12 border-b border-gray-800">
                <button 
                    onClick={() => setActiveTab('media')}
                    className={`flex-1 flex items-center justify-center gap-2 text-xs font-medium transition-colors ${activeTab === 'media' ? 'text-cyan-400 border-b-2 border-cyan-400 bg-gray-800/50' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    <Layout size={16} /> Media
                </button>
                <button 
                    onClick={() => setActiveTab('ai')}
                    className={`flex-1 flex items-center justify-center gap-2 text-xs font-medium transition-colors ${activeTab === 'ai' ? 'text-purple-400 border-b-2 border-purple-400 bg-purple-900/10' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    <Wand2 size={16} /> AI Gen
                </button>
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                
                {/* MEDIA TAB */}
                {activeTab === 'media' && (
                    <div className="p-4">
                         <div className="flex items-center justify-between mb-4">
                             <h3 className="text-sm font-semibold text-white">Project Assets</h3>
                             <button className="p-1.5 bg-gray-800 rounded hover:bg-gray-700"><Plus size={14} /></button>
                         </div>
                         <div className="grid grid-cols-2 gap-3">
                             <div className="aspect-square bg-gray-800 rounded-lg border border-dashed border-gray-700 flex flex-col items-center justify-center gap-2 hover:bg-gray-800/80 cursor-pointer transition-colors text-gray-500 hover:text-gray-300">
                                 <Plus size={24} />
                                 <span className="text-xs">Import</span>
                             </div>
                             {generatedAssets.map((asset, idx) => (
                                 <div key={idx} className="group relative aspect-video bg-black rounded-lg overflow-hidden border border-gray-800 cursor-pointer" onClick={() => addClipToTimeline(asset)}>
                                     {asset.type === 'video' ? (
                                         <video src={asset.src} className="w-full h-full object-cover" />
                                     ) : (
                                         <img src={asset.src} className="w-full h-full object-cover" alt="asset" />
                                     )}
                                     <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                         <Plus className="text-white" />
                                     </div>
                                     <span className="absolute bottom-1 left-1 text-[9px] bg-black/70 px-1 rounded text-white uppercase">{asset.type}</span>
                                 </div>
                             ))}
                         </div>
                    </div>
                )}

                {/* AI TAB */}
                {activeTab === 'ai' && (
                    <div className="flex flex-col h-full">
                        {/* Section: Image Gen */}
                        <div className="p-4 border-b border-gray-800">
                            <div className="flex items-center gap-2 mb-3 text-cyan-400">
                                <ImageIcon size={16} />
                                <h3 className="text-sm font-semibold">Image Generator</h3>
                            </div>
                            <div className="flex gap-2 mb-2">
                                <input 
                                    type="text" 
                                    value={aiPrompt}
                                    onChange={(e) => setAiPrompt(e.target.value)}
                                    placeholder="Cyberpunk street at night..."
                                    className="flex-1 bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-xs text-white focus:ring-1 focus:ring-cyan-500 outline-none"
                                />
                                <button 
                                    onClick={handleGenerateImage}
                                    disabled={isGeneratingImage || !aiPrompt}
                                    className="bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded px-3 text-xs font-medium disabled:opacity-50"
                                >
                                    {isGeneratingImage ? '...' : 'Gen'}
                                </button>
                            </div>
                        </div>

                        {/* Section: Video Gen (Veo) */}
                        <div className="flex-1 min-h-0">
                             <VeoGenerator 
                                onVideoGenerated={(url, prompt) => {
                                    setGeneratedAssets(prev => [{ type: 'video', src: url, prompt }, ...prev]);
                                }} 
                             />
                        </div>
                    </div>
                )}
            </div>
        </aside>

        {/* Center Stage: Player */}
        <main className="flex-1 bg-gray-950 flex flex-col relative">
            <div className="flex-1 flex items-center justify-center p-8 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-900 to-gray-950">
                {/* Video Player Container */}
                <div className="relative shadow-2xl shadow-black/50 aspect-video w-full max-w-4xl bg-black rounded-lg overflow-hidden border border-gray-800">
                    {activeMediaSrc ? (
                        <div className="w-full h-full relative">
                             {currentVideoClip ? (
                                 <video 
                                    ref={videoRef}
                                    src={activeMediaSrc}
                                    className="w-full h-full object-contain"
                                    // Sync video time with timeline time roughly for preview
                                    onLoadedMetadata={(e) => {
                                        if (videoRef.current) {
                                            // Just a simple seek for MVP preview
                                            videoRef.current.currentTime = currentTime - currentVideoClip.startTime + currentVideoClip.offset;
                                        }
                                    }}
                                 />
                             ) : (
                                 <img src={activeMediaSrc} className="w-full h-full object-contain" alt="Preview" />
                             )}
                             
                             {/* Overlay text tracks */}
                             {project.tracks.find(t => t.type === MediaType.TEXT)?.clips.map(c => {
                                 if (currentTime >= c.startTime && currentTime < c.startTime + c.duration) {
                                     return (
                                         <div key={c.id} className="absolute bottom-10 left-0 right-0 text-center pointer-events-none">
                                             <span className="text-white text-2xl font-bold drop-shadow-lg bg-black/30 px-4 py-2 rounded">{c.name}</span>
                                         </div>
                                     )
                                 }
                                 return null;
                             })}
                        </div>
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-600">
                            <div className="w-16 h-16 rounded-full bg-gray-900 flex items-center justify-center mb-4">
                                <Play size={24} className="ml-1 opacity-50" />
                            </div>
                            <p className="text-sm">Drag media to timeline to start editing</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Playback Controls */}
            <div className="h-12 bg-gray-900 border-t border-gray-800 flex items-center justify-center gap-6 px-4">
                <span className="text-xs font-mono text-cyan-400 absolute left-4">{currentTime.toFixed(2)}s / {project.duration.toFixed(2)}s</span>
                
                <button className="text-gray-400 hover:text-white"><SkipBack size={18} onClick={() => setCurrentTime(0)} /></button>
                <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
                >
                    {isPlaying ? <Pause size={16} fill="black" /> : <Play size={16} fill="black" className="ml-0.5" />}
                </button>
                <button className="text-gray-400 hover:text-white"><SkipForward size={18} onClick={() => setCurrentTime(project.duration)} /></button>
            </div>

            {/* Timeline */}
            <div className="h-72 flex-shrink-0 z-50">
                 <Timeline 
                    tracks={project.tracks}
                    currentTime={currentTime}
                    duration={project.duration}
                    onSeek={(t) => {
                        setCurrentTime(t);
                        setIsPlaying(false);
                    }}
                    onDeleteClip={deleteClip}
                 />
            </div>
        </main>

        {/* Right Panel: Properties */}
        <aside className="w-72 bg-gray-900 border-l border-gray-800 p-4 hidden lg:block">
             <div className="flex items-center gap-2 mb-6 text-gray-400 uppercase text-xs font-bold tracking-wider">
                 <Settings size={12} /> Properties
             </div>
             
             <div className="space-y-6">
                 <div className="space-y-2">
                     <label className="text-xs text-gray-500">Scale</label>
                     <div className="flex items-center gap-3">
                        <input type="range" className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
                        <span className="text-xs w-8 text-right">100%</span>
                     </div>
                 </div>
                 
                 <div className="space-y-2">
                     <label className="text-xs text-gray-500">Position</label>
                     <div className="grid grid-cols-2 gap-2">
                         <div className="bg-gray-950 border border-gray-700 rounded px-2 py-1 text-xs flex justify-between">
                             <span className="text-gray-500">X</span> 0
                         </div>
                         <div className="bg-gray-950 border border-gray-700 rounded px-2 py-1 text-xs flex justify-between">
                             <span className="text-gray-500">Y</span> 0
                         </div>
                     </div>
                 </div>

                 <div className="space-y-2">
                     <label className="text-xs text-gray-500">Opacity</label>
                     <div className="flex items-center gap-3">
                        <input type="range" className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
                        <span className="text-xs w-8 text-right">100%</span>
                     </div>
                 </div>

                 <div className="pt-6 border-t border-gray-800">
                     <h4 className="text-xs font-bold text-gray-400 mb-3">AI Tools</h4>
                     <button className="w-full py-2 bg-gray-800 hover:bg-gray-700 rounded text-xs flex items-center justify-center gap-2 transition-colors mb-2">
                         <Wand2 size={12} /> Remove Background
                     </button>
                     <button className="w-full py-2 bg-gray-800 hover:bg-gray-700 rounded text-xs flex items-center justify-center gap-2 transition-colors">
                         <Music size={12} /> Auto-Captions
                     </button>
                 </div>
             </div>
        </aside>
      </div>
    </div>
  );
}
