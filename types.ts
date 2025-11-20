import React from 'react';

export enum RefineMode {
  CLEAN = 'CLEAN',
  HUMANIZE = 'HUMANIZE',
  PROFESSIONAL = 'PROFESSIONAL',
  SIMPLIFY = 'SIMPLIFY',
  EXPAND = 'EXPAND',
  GRAMMAR = 'GRAMMAR'
}

export interface ProcessingState {
  isProcessing: boolean;
  error: string | null;
}

export interface TextStats {
  words: number;
  characters: number;
  sentences: number;
}

export interface ModeConfig {
  id: RefineMode;
  label: string;
  icon: React.ReactNode;
  description: string;
  systemInstruction: string;
}