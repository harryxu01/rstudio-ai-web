import { Group, Panel, Separator } from 'react-resizable-panels';
import ChatInterface from '../../modules/AI/ChatInterface';
import ConsolePanel from '../../modules/Console/ConsolePanel';
import SpreadsheetPanel from '../../modules/Spreadsheet/SpreadsheetPanel';
import ChartPanel from '../../modules/Chart/ChartPanel';
import './MainLayout.css';

export default function MainLayout() {
  return (
    <div className="main-layout">
      {/* 顶部菜单栏 */}
      <div className="top-menu-bar">
        <div className="menu-left">
          <span className="app-title">RStudio AI</span>
          <span className="menu-item">文件</span>
          <span className="menu-item">编辑</span>
          <span className="menu-item">视图</span>
          <span className="menu-item">工具</span>
          <span className="menu-item">帮助</span>
        </div>
        <div className="menu-right">
          <span className="status-indicator">已连接</span>
        </div>
      </div>

      {/* 工具栏 */}
      <div className="toolbar">
        <button className="toolbar-btn" title="新建">
          <span>📄</span>
        </button>
        <button className="toolbar-btn" title="打开">
          <span>📂</span>
        </button>
        <button className="toolbar-btn" title="保存">
          <span>💾</span>
        </button>
        <div className="toolbar-separator"></div>
        <button className="toolbar-btn" title="导入数据">
          <span>📥</span>
        </button>
        <button className="toolbar-btn" title="导出">
          <span>📤</span>
        </button>
        <div className="toolbar-separator"></div>
        <button className="toolbar-btn" title="设置">
          <span>⚙️</span>
        </button>
      </div>

      {/* 主内容区域 - 四面板布局 */}
      <div className="panel-container">
        <Group orientation="horizontal" id="main-horizontal">
          {/* 左侧区域 */}
          <Panel id="left" defaultSize={50} minSize={25}>
            <Group orientation="vertical" id="left-vertical">
              {/* 左上：AI 对话区 */}
              <Panel id="ai" defaultSize={60} minSize={20}>
                <div className="panel-wrapper">
                  <div className="panel-header">
                    <span className="panel-title">AI 助手</span>
                    <div className="panel-actions">
                      <button className="panel-btn" title="新对话">+</button>
                      <button className="panel-btn" title="清空">🗑</button>
                    </div>
                  </div>
                  <div className="panel-content">
                    <ChatInterface />
                  </div>
                </div>
              </Panel>

              <Separator className="resize-handle-horizontal" />

              {/* 左下：控制台 */}
              <Panel id="console" defaultSize={40} minSize={15}>
                <div className="panel-wrapper">
                  <div className="panel-header">
                    <span className="panel-title">控制台</span>
                    <div className="panel-actions">
                      <button className="panel-btn" title="清空">🗑</button>
                    </div>
                  </div>
                  <div className="panel-content console-content">
                    <ConsolePanel />
                  </div>
                </div>
              </Panel>
            </Group>
          </Panel>

          <Separator className="resize-handle-vertical" />

          {/* 右侧区域 */}
          <Panel id="right" defaultSize={50} minSize={25}>
            <Group orientation="vertical" id="right-vertical">
              {/* 右上：表格区 */}
              <Panel id="spreadsheet" defaultSize={50} minSize={20}>
                <div className="panel-wrapper">
                  <div className="panel-header">
                    <span className="panel-title">数据表格</span>
                    <div className="panel-actions">
                      <button className="panel-btn" title="导入">📥</button>
                      <button className="panel-btn" title="导出">📤</button>
                    </div>
                  </div>
                  <div className="panel-content">
                    <SpreadsheetPanel />
                  </div>
                </div>
              </Panel>

              <Separator className="resize-handle-horizontal" />

              {/* 右下：图表区 */}
              <Panel id="chart" defaultSize={50} minSize={20}>
                <div className="panel-wrapper">
                  <div className="panel-header">
                    <span className="panel-title">图表编辑</span>
                    <div className="panel-actions">
                      <button className="panel-btn" title="添加图表">+</button>
                      <button className="panel-btn" title="导出图表">📤</button>
                    </div>
                  </div>
                  <div className="panel-content">
                    <ChartPanel />
                  </div>
                </div>
              </Panel>
            </Group>
          </Panel>
        </Group>
      </div>

      {/* 底部状态栏 */}
      <div className="status-bar">
        <span>就绪</span>
        <span className="status-spacer"></span>
        <span>行: 1, 列: 1</span>
      </div>
    </div>
  );
}
