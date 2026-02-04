import { create } from 'zustand';

export interface LogEntry {
  id: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  timestamp: Date;
}

interface ConsoleState {
  logs: LogEntry[];
  addLog: (level: LogEntry['level'], message: string) => void;
  clearLogs: () => void;
}

export const useConsoleStore = create<ConsoleState>((set, get) => ({
  logs: [
    {
      id: '1',
      level: 'info',
      message: 'RStudio AI 已启动',
      timestamp: new Date(),
    },
    {
      id: '2',
      level: 'success',
      message: '所有模块加载完成',
      timestamp: new Date(),
    },
  ],

  addLog: (level, message) => {
    const newLog: LogEntry = {
      id: Date.now().toString(),
      level,
      message,
      timestamp: new Date(),
    };
    set({ logs: [...get().logs, newLog] });
  },

  clearLogs: () => set({ logs: [] }),
}));
