import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="w-full bg-black border-b-4 border-black">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-[#ccff00] border-2 border-white flex items-center justify-center text-black font-black text-lg shadow-[4px_4px_0px_0px_#fff]">
            AI
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tighter uppercase font-mono">
            Text<span className="text-[#ccff00]">Refiner</span>
          </h1>
        </div>
        <div className="hidden sm:block text-sm font-bold text-black bg-[#ccff00] px-3 py-1 border-2 border-white shadow-[4px_4px_0px_0px_#fff]">
          v2.0 ALPHA
        </div>
      </div>
    </header>
  );
};