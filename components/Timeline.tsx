import React, { useRef, useEffect } from 'react';
import { Track, Clip, MediaType } from '../types';
import { Video, Image, Music, Type, Scissors, Trash2, GripVertical } from 'lucide-react';

interface TimelineProps {
  tracks: Track[];
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onDeleteClip: (trackId: string, clipId: string) => void;
}

export const Timeline: React.FC<TimelineProps> = ({ tracks, currentTime, duration, onSeek, onDeleteClip }) => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const ZOOM = 20; // pixels per second

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - 200; // 200px is sidebar width offset
    const newTime = Math.max(0, x / ZOOM);
    onSeek(newTime);
  };

  const getIcon = (type: MediaType) => {
    switch (type) {
      case MediaType.VIDEO: return <Video size={14} />;
      case MediaType.IMAGE: return <Image size={14} />;
      case MediaType.AUDIO: return <Music size={14} />;
      case MediaType.TEXT: return <Type size={14} />;
    }
  };

  const getColor = (type: MediaType) => {
    switch (type) {
      case MediaType.VIDEO: return 'bg-cyan-600/80 border-cyan-500';
      case MediaType.IMAGE: return 'bg-purple-600/80 border-purple-500';
      case MediaType.AUDIO: return 'bg-emerald-600/80 border-emerald-500';
      case MediaType.TEXT: return 'bg-orange-600/80 border-orange-500';
    }
  };

  // Generate time markers
  const markers = [];
  for (let i = 0; i < Math.max(duration + 10, 60); i += 5) {
    markers.push(
      <div key={i} className="absolute top-0 h-full border-l border-gray-700 text-[10px] text-gray-500 pl-1" style={{ left: i * ZOOM }}>
        {i}s
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full h-64 bg-gray-950 border-t border-gray-800 select-none relative">
      {/* Timeline Header / Ruler */}
      <div className="h-8 bg-gray-900 border-b border-gray-800 flex">
        <div className="w-48 min-w-[12rem] bg-gray-850 border-r border-gray-800 flex items-center justify-center text-xs text-gray-400 font-medium z-10">
          Layers
        </div>
        <div 
          className="flex-1 relative overflow-hidden cursor-pointer"
          ref={timelineRef}
          onClick={handleTimelineClick}
        >
          <div className="absolute inset-0 pointer-events-none">
            {markers}
          </div>
          {/* Playhead Indicator */}
          <div 
            className="absolute top-0 bottom-0 w-px bg-red-500 z-30 pointer-events-none"
            style={{ left: currentTime * ZOOM }}
          >
            <div className="w-3 h-3 bg-red-500 transform -translate-x-1/2 rotate-45 -mt-1.5 shadow-md"></div>
          </div>
        </div>
      </div>

      {/* Tracks */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {tracks.map(track => (
          <div key={track.id} className="flex h-16 border-b border-gray-800/50 group">
            {/* Track Header */}
            <div className="w-48 min-w-[12rem] bg-gray-900 border-r border-gray-800 flex items-center px-3 justify-between z-10">
              <div className="flex items-center gap-2 text-gray-300">
                {getIcon(track.type)}
                <span className="text-xs font-medium truncate w-24">{track.name}</span>
              </div>
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                 {/* Placeholder for track actions */}
              </div>
            </div>

            {/* Track Content */}
            <div className="flex-1 relative min-w-[1000px] bg-gray-900/30" onClick={handleTimelineClick}>
               {track.clips.map(clip => (
                 <div
                  key={clip.id}
                  className={`absolute top-2 bottom-2 rounded-md border ${getColor(clip.type)} text-white flex items-center px-2 overflow-hidden cursor-pointer hover:brightness-110 transition-all group/clip`}
                  style={{
                    left: clip.startTime * ZOOM,
                    width: clip.duration * ZOOM
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(clip.startTime);
                  }}
                 >
                   <div className="flex items-center gap-2 w-full">
                     {clip.thumbnail && <img src={clip.thumbnail} className="w-8 h-8 object-cover rounded bg-black/50" alt="" />}
                     <div className="flex flex-col truncate">
                       <span className="text-[10px] font-bold truncate drop-shadow-md leading-tight">{clip.name}</span>
                       <span className="text-[9px] opacity-80">{clip.duration.toFixed(1)}s</span>
                     </div>
                   </div>
                   
                   {/* Clip Actions */}
                   <div className="absolute right-1 top-1 opacity-0 group-hover/clip:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteClip(track.id, clip.id);
                        }}
                        className="p-1 bg-black/50 rounded hover:bg-red-500/80"
                      >
                        <Trash2 size={10} />
                      </button>
                   </div>
                   
                   {/* Drag Handles (Visual Only for MVP) */}
                   <div className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20"></div>
                   <div className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20"></div>
                 </div>
               ))}
            </div>
          </div>
        ))}
        
        {/* Empty State for nice visual padding */}
        <div className="h-full min-h-[100px] bg-gray-950/50"></div>
      </div>
    </div>
  );
};
