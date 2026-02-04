import { useState, useRef, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useChartStore } from '../../stores/chartStore';
import type { ChartType, ChartConfig } from '../../stores/chartStore';
import { useConsoleStore } from '../../stores/consoleStore';
import { useSpreadsheetStore } from '../../stores/spreadsheetStore';
import './ChartPanel.css';

// 可拖拽的数据项
function SortableDataItem({ id, value, onChange, onDelete }: { 
  id: string; 
  value: number; 
  onChange: (val: number) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="sortable-item">
      <span {...attributes} {...listeners} className="drag-handle">⋮⋮</span>
      <input 
        type="number" 
        value={value} 
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <button onClick={onDelete} className="delete-btn">×</button>
    </div>
  );
}

// 从表格数据生成图表数据
const generateChartDataFromSpreadsheet = (): { xData: string[]; yData: number[] } => {
  const { sheets, activeSheetId } = useSpreadsheetStore.getState();
  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];
  
  if (!activeSheet || !activeSheet.data) {
    return { xData: [], yData: [] };
  }

  const xData: string[] = [];
  const yData: number[] = [];

  // 取前 10 行数据作为图表数据
  for (let i = 0; i < Math.min(10, activeSheet.data.length); i++) {
    const row = activeSheet.data[i];
    if (row && row.length >= 2) {
      const xValue = row[0]?.value;
      const yValue = row[1]?.value;
      
      if (xValue !== undefined && xValue !== '' && yValue !== undefined) {
        const yNum = typeof yValue === 'number' ? yValue : parseFloat(String(yValue));
        if (!isNaN(yNum)) {
          xData.push(String(xValue));
          yData.push(yNum);
        }
      }
    }
  }

  return { xData, yData };
};

// AI 指令处理函数
const handleAICommand = (command: string) => {
  console.log('处理AI指令:', command);
  return false;
};

export default function ChartPanel() {
  const chartRef = useRef<ReactECharts>(null);
  const [showConfig, setShowConfig] = useState(true);
  
  const { charts, activeChartId, addChart, updateChart, deleteChart, setActiveChart, getActiveChart } = useChartStore();
  const { addLog } = useConsoleStore();
  
  const activeChart = getActiveChart();

  // 生成 ECharts 配置
  const getChartOption = useCallback((chart: ChartConfig) => {
    const baseOption = {
      title: { 
        text: chart.title, 
        left: 'center',
        textStyle: { fontSize: 16 }
      },
      tooltip: { 
        trigger: chart.type === 'pie' ? 'item' : 'axis',
        backgroundColor: 'rgba(0,0,0,0.7)',
        textStyle: { color: '#fff' }
      },
      color: [chart.color],
    };

    if (chart.type === 'pie') {
      return {
        ...baseOption,
        series: [{
          name: chart.seriesName,
          type: 'pie',
          radius: '60%',
          data: chart.xData.map((name, i) => ({ name, value: chart.yData[i] })),
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        }],
      };
    }

    if (chart.type === 'radar') {
      const max = Math.max(...chart.yData) * 1.2;
      return {
        ...baseOption,
        radar: {
          indicator: chart.xData.map(name => ({ name, max })),
        },
        series: [{
          name: chart.seriesName,
          type: 'radar',
          data: [{ value: chart.yData, name: chart.seriesName }],
        }],
      };
    }

    return {
      ...baseOption,
      xAxis: { 
        type: 'category', 
        data: chart.xData,
        axisLabel: { fontSize: 12 }
      },
      yAxis: { 
        type: 'value',
        axisLabel: { fontSize: 12 }
      },
      series: [{
        name: chart.seriesName,
        type: chart.type,
        data: chart.yData,
        smooth: chart.type === 'line',
        areaStyle: chart.type === 'area' ? {} : undefined,
        barWidth: chart.type === 'bar' ? '60%' : undefined,
      }],
    };
  }, []);

  // 导出图表
  const handleExport = useCallback((format: 'png' | 'svg') => {
    const chart = chartRef.current?.getEchartsInstance();
    if (!chart) return;

    const url = chart.getDataURL({
      type: format,
      pixelRatio: 2,
      backgroundColor: '#fff',
    });

    const link = document.createElement('a');
    link.href = url;
    link.download = `chart.${format}`;
    link.click();
    addLog('success', `图表已导出为 ${format.toUpperCase()}`);
  }, [addLog]);

  // 拖拽结束处理
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !activeChart) return;

    const oldIndex = activeChart.yData.findIndex((_, i) => `item-${i}` === active.id);
    const newIndex = activeChart.yData.findIndex((_, i) => `item-${i}` === over.id);

    const newYData = arrayMove(activeChart.yData, oldIndex, newIndex);
    const newXData = arrayMove(activeChart.xData, oldIndex, newIndex);
    
    updateChart(activeChart.id, { yData: newYData, xData: newXData });
  }, [activeChart, updateChart]);

  // 更新数据项
  const updateDataItem = useCallback((index: number, value: number) => {
    if (!activeChart) return;
    const newYData = [...activeChart.yData];
    newYData[index] = value;
    updateChart(activeChart.id, { yData: newYData });
  }, [activeChart, updateChart]);

  // 删除数据项
  const deleteDataItem = useCallback((index: number) => {
    if (!activeChart) return;
    const newYData = activeChart.yData.filter((_, i) => i !== index);
    const newXData = activeChart.xData.filter((_, i) => i !== index);
    updateChart(activeChart.id, { yData: newYData, xData: newXData });
  }, [activeChart, updateChart]);

  // 添加数据项
  const addDataItem = useCallback(() => {
    if (!activeChart) return;
    const newYData = [...activeChart.yData, 100];
    const newXData = [...activeChart.xData, `项目${activeChart.xData.length + 1}`];
    updateChart(activeChart.id, { yData: newYData, xData: newXData });
  }, [activeChart, updateChart]);

  // 从表格生成图表
  const generateChartFromSpreadsheet = useCallback(() => {
    const { xData, yData } = generateChartDataFromSpreadsheet();
    
    if (xData.length === 0) {
      addLog('warn', '表格中没有可用数据');
      return;
    }

    const newChart: ChartConfig = {
      id: Date.now().toString(),
      type: 'bar',
      title: '来自表格的数据',
      xData,
      yData,
      seriesName: '数据系列',
      color: '#5470c6',
    };

    addChart(newChart.type);
    // 获取新添加的图表ID并更新数据
    const updatedCharts = useChartStore.getState().charts;
    const lastChart = updatedCharts[updatedCharts.length - 1];
    if (lastChart) {
      updateChart(lastChart.id, newChart);
      setActiveChart(lastChart.id);
    }
    addLog('success', `已从表格生成图表 (${xData.length} 个数据点)`);
  }, [addChart, updateChart, setActiveChart, addLog]);

  const chartTypes: { type: ChartType; label: string; icon: string }[] = [
    { type: 'line', label: '折线图', icon: '📈' },
    { type: 'bar', label: '柱状图', icon: '📊' },
    { type: 'pie', label: '饼图', icon: '🥧' },
    { type: 'scatter', label: '散点图', icon: '⚬' },
    { type: 'area', label: '面积图', icon: '▤' },
    { type: 'radar', label: '雷达图', icon: '🎯' },
  ];

  return (
    <div className="chart-panel">
      {/* 工具栏 */}
      <div className="chart-toolbar">
        <div className="chart-tabs">
          {charts.map((chart) => (
            <div
              key={chart.id}
              className={`chart-tab ${chart.id === activeChartId ? 'active' : ''}`}
              onClick={() => setActiveChart(chart.id)}
            >
              {chart.title}
              {charts.length > 1 && (
                <button onClick={(e) => { e.stopPropagation(); deleteChart(chart.id); }}>×</button>
              )}
            </div>
          ))}
          <button className="add-chart-btn" onClick={() => addChart('bar')}>+</button>
        </div>
        <div className="toolbar-actions">
          <button onClick={generateChartFromSpreadsheet} title="从表格生成图表">
            📊
          </button>
          <button onClick={() => setShowConfig(!showConfig)}>
            {showConfig ? '隐藏配置' : '显示配置'}
          </button>
          <button onClick={() => handleExport('png')}>导出 PNG</button>
          <button onClick={() => handleExport('svg')}>导出 SVG</button>
        </div>
      </div>

      <div className="chart-content">
        {/* 图表显示区 */}
        <div className="chart-canvas">
          {activeChart && (
            <ReactECharts
              ref={chartRef}
              option={getChartOption(activeChart)}
              style={{ height: '100%', width: '100%' }}
              opts={{ renderer: 'canvas' }}
              notMerge={true}
              lazyUpdate={true}
            />
          )}
        </div>

        {/* 配置面板 */}
        {showConfig && activeChart && (
          <div className="chart-config">
            <h4>图表配置</h4>
            
            <div className="config-section">
              <label>标题</label>
              <input
                type="text"
                value={activeChart.title}
                onChange={(e) => updateChart(activeChart.id, { title: e.target.value })}
              />
            </div>

            <div className="config-section">
              <label>系列名称</label>
              <input
                type="text"
                value={activeChart.seriesName}
                onChange={(e) => updateChart(activeChart.id, { seriesName: e.target.value })}
              />
            </div>

            <div className="config-section">
              <label>图表类型</label>
              <div className="chart-type-grid">
                {chartTypes.map(({ type, label, icon }) => (
                  <button
                    key={type}
                    className={`type-btn ${activeChart.type === type ? 'active' : ''}`}
                    onClick={() => updateChart(activeChart.id, { type })}
                    title={label}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="config-section">
              <label>主题色</label>
              <input
                type="color"
                value={activeChart.color}
                onChange={(e) => updateChart(activeChart.id, { color: e.target.value })}
              />
            </div>

            <div className="config-section">
              <label>数据 (可拖拽排序)</label>
              <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext
                  items={activeChart.yData.map((_, i) => `item-${i}`)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="data-list">
                    {activeChart.yData.map((value, index) => (
                      <div key={`data-${index}`} className="data-row">
                        <input
                          type="text"
                          className="label-input"
                          value={activeChart.xData[index]}
                          onChange={(e) => {
                            const newXData = [...activeChart.xData];
                            newXData[index] = e.target.value;
                            updateChart(activeChart.id, { xData: newXData });
                          }}
                          placeholder="标签"
                        />
                        <SortableDataItem
                          id={`item-${index}`}
                          value={value}
                          onChange={(val) => updateDataItem(index, val)}
                          onDelete={() => deleteDataItem(index)}
                        />
                      </div>
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <button className="add-data-btn" onClick={addDataItem}>
                + 添加数据
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 导出 AI 指令处理函数供外部使用
export { handleAICommand };