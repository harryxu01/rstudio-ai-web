import { create } from 'zustand';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  apiKey: string;
  endpointId: string; // 豆包模型 Endpoint ID
  addMessage: (role: 'user' | 'assistant', content: string) => void;
  updateLastMessage: (content: string) => void;
  setLoading: (loading: boolean) => void;
  setApiKey: (key: string) => void;
  setEndpointId: (id: string) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  apiKey: '',
  endpointId: '', // 默认为空，需要用户配置

  addMessage: (role, content) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      role,
      content,
      timestamp: new Date(),
    };
    set({ messages: [...get().messages, newMessage] });
  },

  updateLastMessage: (content) => {
    const messages = [...get().messages];
    if (messages.length > 0) {
      messages[messages.length - 1].content = content;
      set({ messages });
    }
  },

  setLoading: (loading) => set({ isLoading: loading }),
  setApiKey: (key) => set({ apiKey: key }),
  setEndpointId: (id) => set({ endpointId: id }),
  clearMessages: () => set({ messages: [] }),
}));
