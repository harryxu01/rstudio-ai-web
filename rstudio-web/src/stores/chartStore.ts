import { create } from 'zustand';

export type ChartType = 'line' | 'bar' | 'pie' | 'scatter' | 'area' | 'radar';

export interface ChartConfig {
  id: string;
  type: ChartType;
  title: string;
  xData: string[];
  yData: number[];
  seriesName: string;
  color: string;
}

interface ChartState {
  charts: ChartConfig[];
  activeChartId: string | null;
  addChart: (type: ChartType) => void;
  updateChart: (id: string, config: Partial<ChartConfig>) => void;
  deleteChart: (id: string) => void;
  setActiveChart: (id: string | null) => void;
  getActiveChart: () => ChartConfig | null;
}

const defaultColors = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272'];

const createDefaultChart = (type: ChartType): ChartConfig => ({
  id: Date.now().toString(),
  type,
  title: '新图表',
  xData: ['一月', '二月', '三月', '四月', '五月', '六月'],
  yData: [120, 200, 150, 80, 70, 110],
  seriesName: '数据系列',
  color: defaultColors[Math.floor(Math.random() * defaultColors.length)],
});

export const useChartStore = create<ChartState>((set, get) => ({
  charts: [createDefaultChart('bar')],
  activeChartId: null,

  addChart: (type) => {
    const newChart = createDefaultChart(type);
    set({ 
      charts: [...get().charts, newChart],
      activeChartId: newChart.id,
    });
  },

  updateChart: (id, config) => {
    const charts = get().charts.map(chart => 
      chart.id === id ? { ...chart, ...config } : chart
    );
    set({ charts });
  },

  deleteChart: (id) => {
    const charts = get().charts.filter(c => c.id !== id);
    const activeChartId = get().activeChartId === id 
      ? (charts[0]?.id || null) 
      : get().activeChartId;
    set({ charts, activeChartId });
  },

  setActiveChart: (id) => set({ activeChartId: id }),

  getActiveChart: () => {
    const { charts, activeChartId } = get();
    return charts.find(c => c.id === activeChartId) || charts[0] || null;
  },
}));
