import React, { useMemo } from 'react';
import { TextStats } from '../types';

interface StatsBarProps {
  text: string;
  label: string;
}

export const StatsBar: React.FC<StatsBarProps> = ({ text, label }) => {
  const stats: TextStats = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return { words: 0, characters: 0, sentences: 0 };
    
    return {
      words: trimmed.split(/\s+/).length,
      characters: text.length,
      sentences: trimmed.split(/[.!?]+/).filter(Boolean).length
    };
  }, [text]);

  return (
    <div className="flex items-center justify-between text-xs text-black px-3 py-3 select-none bg-gray-100 font-mono border-t-2 border-black">
      <span className="font-bold uppercase tracking-wider">{label}</span>
      <div className="flex gap-4 font-bold">
        <span>{stats.words} WDS</span>
        <span>{stats.characters} CHR</span>
      </div>
    </div>
  );
};