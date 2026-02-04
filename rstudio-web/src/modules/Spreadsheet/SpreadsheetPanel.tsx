import { useState, useRef, useCallback, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { CellValueChangedEvent, CellClickedEvent } from 'ag-grid-community';
import { HyperFormula } from 'hyperformula';
import * as XLSX from 'xlsx';
import { useSpreadsheetStore } from '../../stores/spreadsheetStore';
import { useConsoleStore } from '../../stores/consoleStore';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import './SpreadsheetPanel.css';

// 生成列名 A-Z, AA-AZ 等
const getColumnName = (index: number): string => {
  let name = '';
  while (index >= 0) {
    name = String.fromCharCode(65 + (index % 26)) + name;
    index = Math.floor(index / 26) - 1;
  }
  return name;
};

export default function SpreadsheetPanel() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<AgGridReact>(null);
  const [formulaBarValue, setFormulaBarValue] = useState('');
  
  const { sheets, activeSheetId, addSheet, deleteSheet, setActiveSheet, selectedCell, setSelectedCell, importData } = useSpreadsheetStore();
  const { addLog } = useConsoleStore();

  // 初始化 HyperFormula
  const hf = useRef<any>(null);

  // 初始化和清理 HyperFormula 实例
  useEffect(() => {
    hf.current = HyperFormula.buildEmpty({ licenseKey: 'gpl-v3' });

    // 清理函数
    return () => {
      if (hf.current) {
        // 清理所有工作表
        const sheetIds = hf.current.getSheetIds();
        sheetIds.forEach((id: number) => {
          try {
            hf.current?.destroySheet(id);
          } catch (e) {
            console.warn('Error destroying sheet:', e);
          }
        });
        hf.current = null;
      }
    };
  }, []);

  // 设置默认活动 sheet
  useEffect(() => {
    if (!activeSheetId && sheets.length > 0) {
      setActiveSheet(sheets[0].id);
    }
  }, [activeSheetId, sheets, setActiveSheet]);

  // 确保至少有一个工作表
  useEffect(() => {
    if (sheets.length === 0) {
      addSheet();
    }
  }, [sheets.length, addSheet]);

  // 获取当前活动的 sheet
  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];

  // 生成列定义 - 支持更多列
  const columnDefs = Array(100).fill(null).map((_, i) => ({
    field: getColumnName(i),
    headerName: getColumnName(i),
    width: 100,
    editable: true,
    sortable: true,
    filter: true,
    resizable: true,
  }));

  // 转换数据为 AG Grid 格式 - 支持更多行和列
  const rowData = activeSheet?.data.map((row, rowIdx) => {
    const rowObj: Record<string, string | number> = { __rowIndex: rowIdx };
    const limit = 100;  // 显示列限制
    const endCol = Math.min(row.length, limit);
    for (let i = 0; i < endCol; i++) {
      const cell = row[i];
      if (cell) {
        rowObj[getColumnName(i)] = cell.value || '';
      } else {
        rowObj[getColumnName(i)] = '';
      }
    }
    return rowObj;
  }) || [];

  // 单元格值变化处理
  const onCellValueChanged = useCallback((event: CellValueChangedEvent) => {
    if (!hf.current) {
      addLog('error', 'HyperFormula未初始化');
      return;
    }
    
    const { colDef, newValue, rowIndex } = event;
    const colIndex = (colDef.field as string).charCodeAt(0) - 65;
    
    let finalValue = newValue;
    
    // 处理公式
    if (typeof newValue === 'string' && newValue.startsWith('=')) {
      try {
        // 创建临时工作表进行公式计算
        const tempSheetName = 'temp_calc';
        const existingSheetId = hf.current.getSheetId(tempSheetName);
        
        if (existingSheetId !== undefined) {
          hf.current.destroySheet(existingSheetId);
        }
        
        const sheetId = hf.current.addSheet(tempSheetName);
        if (sheetId !== undefined && rowIndex !== null && colIndex !== null) {
          hf.current.setCellContents({ sheet: sheetId, row: Number(rowIndex), col: Number(colIndex) }, newValue);
          const result = hf.current.getCellValue({ sheet: sheetId, row: Number(rowIndex), col: Number(colIndex) });
          finalValue = result;
          addLog('info', `公式计算: ${newValue} = ${result}`);
          hf.current.destroySheet(sheetId);
        }
      } catch (error) {
        addLog('error', `公式错误: ${(error as Error).message || newValue}`);
      }
    }

    // 更新 store
    if (activeSheet && rowIndex !== null) {
      useSpreadsheetStore.getState().updateCell(activeSheet.id, Number(rowIndex), Number(colIndex), finalValue, newValue);
    }
  }, [activeSheet, addLog]);

  // 单元格选中处理
  const onCellClicked = useCallback((event: CellClickedEvent) => {
    const { colDef, rowIndex, value } = event;
    const colIndex = (colDef.field as string).charCodeAt(0) - 65;
    if (rowIndex !== null) {
      setSelectedCell(Number(rowIndex), Number(colIndex));
    }
    
    const cellData = rowIndex !== null ? activeSheet?.data[Number(rowIndex)]?.[Number(colIndex)] : undefined;
    setFormulaBarValue(cellData?.formula || String(value || ''));
  }, [activeSheet, setSelectedCell]);

  // 导入 Excel/CSV
  const handleImport = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as (string | number)[][];
        
        // 支持大数据量
        const maxRows = 10000;  // 最大行数
        const maxCols = 100;    // 最大列数
        const limitedData = jsonData.slice(0, maxRows).map(row => row.slice(0, maxCols));
        
        importData(limitedData);
        addLog('success', `成功导入文件: ${file.name} (${limitedData.length} 行 × ${limitedData[0]?.length || 0} 列)`);
      } catch (error) {
        addLog('error', `导入失败: ${error}`);
      }
    };
    reader.readAsBinaryString(file);
    
    // 清空 input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [importData, addLog]);

  // 导出 Excel
  const handleExportExcel = useCallback(() => {
    if (!activeSheet) return;
    
    const data = activeSheet.data.map(row => row.map(cell => cell.value));
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, activeSheet.name);
    XLSX.writeFile(workbook, `${activeSheet.name}.xlsx`);
    addLog('success', `已导出: ${activeSheet.name}.xlsx`);
  }, [activeSheet, addLog]);

  // 导出 CSV
  const handleExportCSV = useCallback(() => {
    if (!activeSheet) return;
    
    const data = activeSheet.data.map(row => row.map(cell => cell.value));
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${activeSheet.name}.csv`;
    link.click();
    addLog('success', `已导出: ${activeSheet.name}.csv`);
  }, [activeSheet, addLog]);

  return (
    <div className="spreadsheet-panel">
      {/* 工具栏 */}
      <div className="spreadsheet-toolbar">
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleImport}
          style={{ display: 'none' }}
        />
        <button onClick={() => fileInputRef.current?.click()} title="导入 Excel/CSV">
          📥 导入
        </button>
        <button onClick={handleExportExcel} title="导出为 Excel">
          📤 导出 Excel
        </button>
        <button onClick={handleExportCSV} title="导出为 CSV">
          📄 导出 CSV
        </button>
        <div className="toolbar-spacer"></div>
        <span className="cell-reference">
          {selectedCell ? `${getColumnName(selectedCell.col)}${selectedCell.row + 1}` : '-'}
        </span>
      </div>

      {/* 公式栏 */}
      <div className="formula-bar">
        <span className="formula-label">fx</span>
        <input
          type="text"
          value={formulaBarValue}
          onChange={(e) => setFormulaBarValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && selectedCell && activeSheet && hf.current) {
              useSpreadsheetStore.getState().updateCell(
                activeSheet.id,
                selectedCell.row,
                selectedCell.col,
                formulaBarValue,
                formulaBarValue.startsWith('=') ? formulaBarValue : undefined
              );
              gridRef.current?.api?.refreshCells();
            }
          }}
          placeholder="输入值或公式 (例如: =SUM(A1:A10))"
        />
      </div>

      {/* 表格 */}
      <div className="ag-theme-alpine spreadsheet-grid">
        <AgGridReact
          ref={gridRef}
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={{
            sortable: true,
            filter: true,
            resizable: true,
            editable: true,
            width: 100,
          }}
          onCellValueChanged={onCellValueChanged}
          onCellClicked={onCellClicked}
          rowSelection="multiple"
          enableRangeSelection={true}
          suppressRowClickSelection={true}
          animateRows={true}
          getRowId={(params) => String(params.data.__rowIndex)}
          domLayout="normal"
          suppressScrollOnNewData={false}
          suppressAnimationFrame={false}
        />
      </div>

      {/* Sheet 标签 */}
      <div className="sheet-tabs">
        {sheets.map((sheet) => (
          <div
            key={sheet.id}
            className={`sheet-tab ${sheet.id === activeSheetId ? 'active' : ''}`}
            onClick={() => setActiveSheet(sheet.id)}
          >
            <span>{sheet.name}</span>
            {sheets.length > 1 && (
              <button
                className="close-tab"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  deleteSheet(sheet.id);
                }}
              >
                ×
              </button>
            )}
          </div>
        ))}
        <button className="add-sheet-btn" onClick={(e) => { e.stopPropagation(); addSheet(); }} title="添加工作表">
          +
        </button>
      </div>
    </div>
  );
}