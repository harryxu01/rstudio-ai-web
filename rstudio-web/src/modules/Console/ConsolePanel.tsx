import { useConsoleStore } from '../../stores/consoleStore';
import './ConsolePanel.css';

export default function ConsolePanel() {
  const { logs, clearLogs } = useConsoleStore();

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error': return '#ff6b6b';
      case 'warn': return '#ffd93d';
      case 'success': return '#6bcb77';
      default: return '#4d96ff';
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'error': return '✗';
      case 'warn': return '⚠';
      case 'success': return '✓';
      default: return 'ℹ';
    }
  };

  return (
    <div className="console-panel">
      <div className="console-toolbar">
        <button onClick={clearLogs} className="clear-btn">
          清空
        </button>
      </div>
      <div className="console-logs">
        {logs.length === 0 ? (
          <div className="console-empty">
            控制台已清空
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className={`log-entry log-${log.level}`}>
              <span className="log-icon" style={{ color: getLevelColor(log.level) }}>
                {getLevelIcon(log.level)}
              </span>
              <span className="log-time">[{formatTime(log.timestamp)}]</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
