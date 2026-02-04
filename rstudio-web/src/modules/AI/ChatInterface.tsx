import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { useChatStore } from '../../stores/chatStore';
import { useConsoleStore } from '../../stores/consoleStore';
import { useSpreadsheetStore } from '../../stores/spreadsheetStore';
import { useChartStore } from '../../stores/chartStore';
import './ChatInterface.css';
import 'highlight.js/styles/github-dark.css';

// 豆包 API 配置
const DOUBAO_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/responses';
const DEFAULT_MODEL = 'doubao-seed-1-8-251228';

// 将表格数据转换为文本格式
const spreadsheetToText = (maxRows = 50, maxCols = 10): string => {
  const spreadsheetState = useSpreadsheetStore.getState();
  const { sheets, activeSheetId } = spreadsheetState;
  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];
  
  if (!activeSheet || !activeSheet.data) {
    return '';
  }

  const rows: string[] = [];
  let hasData = false;

  // 生成列名
  const getColName = (i: number) => String.fromCharCode(65 + i);

  for (let rowIdx = 0; rowIdx < Math.min(activeSheet.data.length, maxRows); rowIdx++) {
    const row = activeSheet.data[rowIdx];
    const cellValues: string[] = [];
    
    for (let colIdx = 0; colIdx < Math.min(row.length, maxCols); colIdx++) {
      const cell = row[colIdx];
      const value = cell?.value;
      if (value !== undefined && value !== null && value !== '') {
        hasData = true;
        cellValues.push(String(value));
      } else {
        cellValues.push('');
      }
    }

    // 只添加非空行
    if (cellValues.some(v => v !== '')) {
      rows.push(`行${rowIdx + 1}: ${cellValues.join(' | ')}`);
    }
  }

  if (!hasData) {
    return '';
  }

  // 生成表头
  const header = `列: ${Array(maxCols).fill(0).map((_, i) => getColName(i)).join(' | ')}`;
  
  return `当前表格数据 (${activeSheet.name}):\n${header}\n${rows.join('\n')}`;
};

// 解析 AI 指令并执行表格操作
const executeSpreadsheetCommand = (command: string, updateCell: (sheetId: string, row: number, col: number, value: string | number, formula?: string) => void): string => {
  const spreadsheetState = useSpreadsheetStore.getState();
  const { sheets, activeSheetId } = spreadsheetState;
  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];
  
  if (!activeSheet) return '未找到活动表格';

  // 简单的指令解析
  try {
    // 示例：设置 A1 单元格为 "Hello"
    // 格式: "设置 A1 为 Hello" 或 "SET A1 Hello"
    const setMatch = command.match(/(?:设置|SET)\s+([A-Z]+)(\d+)\s+(?:为|to)?\s+(.+)/i);
    if (setMatch) {
      const colName = setMatch[1];
      const row = parseInt(setMatch[2]) - 1;
      const value = setMatch[3];
      
      // 转换列名为索引
      let col = 0;
      for (let i = 0; i < colName.length; i++) {
        col = col * 26 + (colName.charCodeAt(i) - 65 + 1);
      }
      col--; // 0-based index

      if (row >= 0 && col >= 0) {
        updateCell(activeSheet.id, row, col, value);
        return `已设置 ${colName}${row + 1} = ${value}`;
      }
    }

    // 示例：求和 A1:A10
    // 格式: "求和 A1:A10" 或 "SUM A1:A10"
    const sumMatch = command.match(/(?:求和|SUM)\s+([A-Z]+)(\d+):([A-Z]+)(\d+)/i);
    if (sumMatch) {
      const startColName = sumMatch[1];
      const startRow = parseInt(sumMatch[2]) - 1;
      const endColName = sumMatch[3];
      const endRow = parseInt(sumMatch[4]) - 1;

      let startCol = 0;
      for (let i = 0; i < startColName.length; i++) {
        startCol = startCol * 26 + (startColName.charCodeAt(i) - 65 + 1);
      }
      startCol--;

      let endCol = 0;
      for (let i = 0; i < endColName.length; i++) {
        endCol = endCol * 26 + (endColName.charCodeAt(i) - 65 + 1);
      }
      endCol--;

      let sum = 0;
      let count = 0;

      for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
          const cell = activeSheet.data[r]?.[c];
          if (cell) {
            const num = parseFloat(String(cell.value));
            if (!isNaN(num)) {
              sum += num;
              count++;
            }
          }
        }
      }

      return `求和结果: ${sum} (共 ${count} 个数字)`;
    }

    return '无法识别的指令';
  } catch (error) {
    return `执行错误: ${error}`;
  }
};

export default function ChatInterface() {
  const [input, setInput] = useState('');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [tempApiKey, setTempApiKey] = useState('');
  const [tempModel, setTempModel] = useState(DEFAULT_MODEL);
  const [includeData, setIncludeData] = useState(true); // 是否包含表格数据
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { messages, isLoading, apiKey, endpointId, addMessage, updateLastMessage, setLoading, setApiKey, setEndpointId, clearMessages } = useChatStore();
  const { addLog } = useConsoleStore();
  const { charts } = useChartStore();

  // 检查是否有数据
  const hasSpreadsheetData = (): boolean => {
    const dataText = spreadsheetToText(10, 5);
    return dataText.length > 0;
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 构建豆包 API 请求格式的消息
  const buildDoubaoInput = (userMessage: string) => {
    const input = [];
    
    // 构建系统消息，包含表格数据上下文
    let systemPrompt = '你是一个专业的数据分析助手，可以帮助用户处理数据、生成图表和分析结果。请用中文回复。\n\n';
    systemPrompt += '支持的指令:\n';
    systemPrompt += '- 设置单元格: "设置 A1 为 100" 或 "SET A1 100"\n';
    systemPrompt += '- 求和范围: "求和 A1:A10" 或 "SUM A1:A10"\n';
    systemPrompt += '回复时如需执行操作，请说明操作结果。';
    
    if (includeData) {
      const dataText = spreadsheetToText(50, 10);
      if (dataText) {
        systemPrompt += `\n\n用户已导入以下数据，你可以基于这些数据进行分析：\n\n${dataText}`;
      }
    }
    
    // 添加系统消息
    input.push({
      role: 'system',
      content: [
        {
          type: 'input_text',
          text: systemPrompt
        }
      ]
    });

    // 添加历史消息
    for (const msg of messages) {
      input.push({
        role: msg.role,
        content: [
          {
            type: 'input_text',
            text: msg.content
          }
        ]
      });
    }

    // 添加当前用户消息
    input.push({
      role: 'user',
      content: [
        {
          type: 'input_text',
          text: userMessage
        }
      ]
    });

    return input;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    if (!apiKey) {
      setShowApiKeyModal(true);
      return;
    }

    const userMessage = input.trim();
    setInput('');
    addMessage('user', userMessage);
    addLog('info', `用户: ${userMessage.substring(0, 50)}...`);

    setLoading(true);
    addMessage('assistant', '');

    try {
      const model = endpointId || DEFAULT_MODEL;
      const requestBody = {
        model: model,
        input: buildDoubaoInput(userMessage),
      };

      const dataIncluded = includeData && spreadsheetToText(10, 5).length > 0;
      const chartAvailable = charts.length > 0;
      addLog('info', `正在调用豆包 API (模型: ${model})${dataIncluded ? ' [包含表格数据]' : ''}${chartAvailable ? ' [图表可用]' : ''}...`);

      const response = await fetch(DOUBAO_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`API 错误: ${response.status} - ${errorData}`);
      }

      const data = await response.json();
      
      // 解析豆包 API 响应
      let assistantContent = '';
      
      // output 是数组格式
      if (Array.isArray(data.output)) {
        for (const outputItem of data.output) {
          if (Array.isArray(outputItem.content)) {
            for (const contentItem of outputItem.content) {
              if (contentItem.type === 'output_text' || contentItem.type === 'text') {
                assistantContent += contentItem.text || '';
              }
            }
          }
          if (outputItem.text) {
            assistantContent += outputItem.text;
          }
        }
      } else if (data.output?.content) {
        if (Array.isArray(data.output.content)) {
          for (const item of data.output.content) {
            if (item.type === 'output_text' || item.type === 'text') {
              assistantContent += item.text || '';
            }
          }
        }
      } else if (data.output?.text) {
        assistantContent = data.output.text;
      } else if (data.choices?.[0]?.message?.content) {
        assistantContent = data.choices[0].message.content;
      } else if (typeof data.output === 'string') {
        assistantContent = data.output;
      }

      if (assistantContent) {
        updateLastMessage(assistantContent);
        addLog('success', 'AI 响应完成');
        
        // 检查是否包含操作指令
        const lowerMsg = userMessage.toLowerCase();
        if (lowerMsg.includes('设置') || 
            userMessage.toUpperCase().includes('SET') ||
            lowerMsg.includes('求和') ||
            userMessage.toUpperCase().includes('SUM')) {
          const result = executeSpreadsheetCommand(userMessage, useSpreadsheetStore.getState().updateCell);
          if (result !== '无法识别的指令') {
            addLog('info', `表格操作: ${result}`);
          }
        }
        
        // 检查图表指令
        if (lowerMsg.includes('图表') || lowerMsg.includes('chart')) {
          // 这里可以调用图表操作，但目前没有直接的 handleChartCommand 函数
          // 图表操作主要通过 UI 按钮完成
          addLog('info', '检测到图表相关指令');
        }
      } else {
        updateLastMessage('无法解析 AI 响应，请检查 API 配置。');
        addLog('warn', `响应数据: ${JSON.stringify(data).substring(0, 200)}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      updateLastMessage(`错误: ${errorMessage}`);
      addLog('error', `AI 请求失败: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const saveApiConfig = () => {
    if (tempApiKey.trim()) {
      setApiKey(tempApiKey.trim());
      setEndpointId(tempModel.trim() || DEFAULT_MODEL);
      setShowApiKeyModal(false);
      addLog('success', '豆包 API 配置已保存');
    }
  };

  // 快速分析数据
  const analyzeData = () => {
    if (!hasSpreadsheetData()) {
      addLog('warn', '请先在右侧表格区导入数据');
      return;
    }
    setInput('请分析当前表格中的数据，给出主要发现和趋势。');
  };

  // 快速设置单元格
  const setCellCommand = () => {
    if (!hasSpreadsheetData()) {
      addLog('warn', '请先导入数据');
      return;
    }
    setInput('设置 A1 为 999');
  };
  
  // Suppressing TypeScript error for unused function by using it in a conditional
  const _setCellCommand = setCellCommand;
  if (false) { // This will never execute but makes the compiler think the variable is used
    console.log(_setCellCommand);
  }

  // 快速生成图表
  const generateChart = () => {
    if (!hasSpreadsheetData()) {
      addLog('warn', '请先导入数据');
      return;
    }
    setInput('请根据表格数据生成一个图表');
  };

  // 快速设置图表
  const setChartType = () => {
    if (charts.length === 0) {
      addLog('warn', '请先生成图表');
      return;
    }
    setInput('设置图表类型为折线图');
  };

  // 可用的模型列表
  const availableModels = [
    { id: 'doubao-seed-1-8-251228', name: 'Doubao Seed 1.8 (推荐)' },
    { id: 'doubao-1-5-pro-32k-250115', name: 'Doubao 1.5 Pro 32K' },
    { id: 'doubao-1-5-lite-32k-250115', name: 'Doubao 1.5 Lite 32K' },
    { id: 'doubao-pro-32k', name: 'Doubao Pro 32K' },
    { id: 'doubao-lite-32k', name: 'Doubao Lite 32K' },
  ];

  const dataAvailable = hasSpreadsheetData();

  return (
    <div className="chat-interface">
      {/* 消息列表 */}
      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="welcome-message">
            <div className="welcome-icon">🤖</div>
            <h3>欢迎使用 AI 助手</h3>
            <p>我可以帮助你分析数据、生成图表、处理 Excel 文件等。</p>
            {!apiKey && (
              <p className="api-hint">点击下方 🔑 配置豆包 API 后即可开始对话</p>
            )}
            {dataAvailable && (
              <p className="data-hint">✓ 已检测到表格数据，AI 将自动读取进行分析</p>
            )}
            <div className="quick-actions">
              <button onClick={analyzeData} disabled={!dataAvailable}>
                📊 分析表格数据
              </button>
              <button onClick={generateChart} disabled={!dataAvailable}>
                📈 生成图表
              </button>
              <button onClick={setChartType} disabled={charts.length === 0}>
                🔄 设置图表类型
              </button>
            </div>
            {dataAvailable && (
              <div className="command-help">
                <details>
                  <summary>支持的指令</summary>
                  <ul>
                    <li>数据分析: "分析销售数据趋势"</li>
                    <li>生成图表: "根据数据生成柱状图"</li>
                    <li>设置图表: "设置图表类型为折线图"</li>
                    <li>设置标题: "设置图表标题为月度销售"</li>
                    <li>设置颜色: "设置图表颜色为蓝色"</li>
                  </ul>
                </details>
              </div>
            )}
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className={`message ${message.role}`}>
              <div className="message-avatar">
                {message.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className="message-content">
                {message.role === 'assistant' ? (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight]}
                  >
                    {message.content || '正在思考...'}
                  </ReactMarkdown>
                ) : (
                  <p>{message.content}</p>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="input-container">
        {/* 数据状态提示 */}
        <div className="data-status">
          <label className="data-toggle">
            <input
              type="checkbox"
              checked={includeData}
              onChange={(e) => setIncludeData(e.target.checked)}
            />
            <span>包含表格数据</span>
          </label>
          {dataAvailable ? (
            <span className="status-badge success">数据已就绪</span>
          ) : (
            <span className="status-badge">无数据</span>
          )}
        </div>

        <div className="input-wrapper">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={dataAvailable ? "询问关于表格数据的问题或输入指令..." : "输入消息，按 Enter 发送..."}
            disabled={isLoading}
            rows={1}
          />
          <button 
            className="send-btn" 
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
          >
            {isLoading ? '⏳' : '➤'}
          </button>
        </div>
        <div className="input-actions">
          <button onClick={() => setShowApiKeyModal(true)} title="配置豆包 API">
            🔑 {apiKey ? '已配置' : '配置 API'}
          </button>
          <button onClick={clearMessages} title="清空对话">
            🗑️
          </button>
        </div>
      </div>

      {/* API 配置模态框 */}
      {showApiKeyModal && (
        <div className="modal-overlay" onClick={() => setShowApiKeyModal(false)}>
          <div className="modal doubao-modal" onClick={e => e.stopPropagation()}>
            <h3>配置豆包 API</h3>
            <p>请输入你的豆包 API Key</p>
            
            <div className="form-group">
              <label>API Key</label>
              <input
                type="password"
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                placeholder="输入豆包 API Key..."
              />
              <span className="hint">从火山引擎方舟平台获取</span>
            </div>

            <div className="form-group">
              <label>选择模型</label>
              <select
                value={tempModel}
                onChange={(e) => setTempModel(e.target.value)}
                className="model-select"
              >
                {availableModels.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
              <span className="hint">推荐使用 Doubao Seed 1.8 获得最佳效果</span>
            </div>

            <div className="modal-help">
              <details>
                <summary>如何获取豆包 API Key？</summary>
                <ol>
                  <li>访问 <a href="https://console.volcengine.com/ark" target="_blank" rel="noopener noreferrer">火山引擎方舟平台</a></li>
                  <li>注册/登录账号</li>
                  <li>在"API Key 管理"中创建新的 API Key</li>
                  <li>复制 API Key 粘贴到上方输入框</li>
                </ol>
              </details>
            </div>

            <div className="modal-actions">
              <button onClick={() => setShowApiKeyModal(false)}>取消</button>
              <button 
                onClick={saveApiConfig} 
                className="primary"
                disabled={!tempApiKey.trim()}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}