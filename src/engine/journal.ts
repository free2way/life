import { useEffect, useState } from 'react';
import { type BirthInput } from './types';
import { arcana, type Spread } from './tarot';

export type ReadingPage = 'natal' | 'tarot';
export interface Reading {
  id: string;
  input: BirthInput;
  question: string;
  note: string;
  spread: Spread | null;
  updated: number;
}
function fresh(input: BirthInput): Reading {
  return {id:crypto.randomUUID(), input, question:'', note:'', spread:null, updated:Date.now()};
}
function parse(raw: string | null): Reading | null {
  try {
    const r = JSON.parse(raw || 'null') as Reading | null;
    if (!r || typeof r.id !== 'string' || typeof r.input?.name !== 'string' ||
      !Array.isArray(r.input.migrations) || typeof r.question !== 'string' || typeof r.note !== 'string') return null;
    if (r.spread) {
      const { deck, picks } = r.spread;
      if (!Array.isArray(deck) || deck.length !== arcana.length || new Set(deck).size !== deck.length ||
        !deck.every(n=>Number.isInteger(n) && n>=0 && n<arcana.length) || !Array.isArray(picks) || picks.length>3 ||
        new Set(picks).size!==picks.length || !picks.every(n=>Number.isInteger(n) && n>=0 && n<deck.length)) return null;
    }
    return r;
  } catch { return null; }
}

export function useReadingJournal(userId: string, demo: BirthInput) {
  const prefix = 'xuanshu_reading_v1:' + userId + ':';
  const cursor = prefix + 'current';
  const draftKey = prefix + 'draft';
  const key = (id: string) => prefix + 'case:' + id;
  const [reading, setReading] = useState<Reading>(() => {
    try {
      const currentId = localStorage.getItem(cursor) || '';
      const saved = parse(localStorage.getItem(key(currentId)));
      const draft = parse(localStorage.getItem(draftKey));
      return saved ?? (draft?.id === currentId ? draft : fresh(demo));
    }
    catch { return fresh(demo); }
  });
  const [warning,setWarning] = useState('');
  const warn = () => setWarning('浏览器暂时无法保存案卷，本页仍可继续使用。');
  const select = (r: Reading) => {
    setReading(r);
    try { localStorage.setItem(cursor,r.id); } catch { warn(); }
  };
  const update = (change: (r: Reading) => Reading) => {
    let current = reading;
    try { current = parse(localStorage.getItem(key(reading.id))) ?? reading; } catch { /* use the open draft */ }
    const next = {...change(current), updated:Date.now()};
    setReading(next);
    try {
      localStorage.setItem(key(next.id), JSON.stringify(next));
      localStorage.setItem(cursor,next.id);
      setWarning('');
    } catch { warn(); }
  };
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === prefix + 'case:' + reading.id) {
        const next = parse(e.newValue);
        if (next) setReading(next);
      }
    };
    window.addEventListener('storage',sync);
    return () => window.removeEventListener('storage',sync);
  },[prefix,reading.id]);
  const list = () => {
    const result: Reading[] = [];
    try {
      for (let i=0;i<localStorage.length;i++) {
        const name = localStorage.key(i);
        if (name?.startsWith(prefix + 'case:')) {
          const r=parse(localStorage.getItem(name));
          if (r) result.push(r);
        }
      }
    } catch { /* unavailable storage has no readable archives */ }
    return result.sort((a,b)=>b.updated-a.updated);
  };
  const start = (input: BirthInput) => {
    const draft = fresh(input);
    try { localStorage.setItem(draftKey, JSON.stringify(draft)); } catch { warn(); }
    select(draft);
  };
  return {reading, warning, update, list, select, start};
}
export type Journal = ReturnType<typeof useReadingJournal>;
