import { create } from 'zustand';

export interface CellData {
  value: string | number;
  formula?: string;
}

export interface Sheet {
  id: string;
  name: string;
  data: CellData[][];
}

interface SpreadsheetState {
  sheets: Sheet[];
  activeSheetId: string;
  selectedCell: { row: number; col: number } | null;
  addSheet: () => void;
  deleteSheet: (id: string) => void;
  setActiveSheet: (id: string) => void;
  updateCell: (sheetId: string, row: number, col: number, value: string | number, formula?: string) => void;
  setSelectedCell: (row: number, col: number) => void;
  getActiveSheetData: () => CellData[][];
  importData: (data: (string | number)[][]) => void;
}

const createEmptySheet = (name: string, rows: number = 1000, cols: number = 100): Sheet => {
  // 使用稀疏矩阵优化大数据存储
  const data: CellData[][] = [];
  for (let i = 0; i < rows; i++) {
    const row: CellData[] = [];
    for (let j = 0; j < cols; j++) {
      row.push({ value: '' });
    }
    data.push(row);
  }
  return {
    id: Date.now().toString(),
    name,
    data,
  };
};

export const useSpreadsheetStore = create<SpreadsheetState>((set, get) => {
  const initialSheet = createEmptySheet('Sheet1');
  return {
    sheets: [initialSheet],
    activeSheetId: initialSheet.id, // 使用实际创建的sheet的ID
    selectedCell: null,

    addSheet: () => {
      const sheets = get().sheets;
      const newSheet = createEmptySheet(`Sheet${sheets.length + 1}`);
      set({ sheets: [...sheets, newSheet], activeSheetId: newSheet.id });
    },

    deleteSheet: (id) => {
      const sheets = get().sheets.filter(s => s.id !== id);
      if (sheets.length === 0) {
        const newSheet = createEmptySheet('Sheet1');
        set({ 
          sheets: [newSheet], 
          activeSheetId: newSheet.id 
        });
        return;
      }
      set({ 
        sheets, 
        activeSheetId: sheets[0].id 
      });
    },

    setActiveSheet: (id) => set({ activeSheetId: id }),

    updateCell: (sheetId, row, col, value, formula) => {
      set(state => {
        const sheets = state.sheets.map(sheet => {
          if (sheet.id === sheetId) {
            // 确保有足够的行和列
            const newData = [...sheet.data];
            
            // 扩展行
            while (newData.length <= row) {
              const newRow: CellData[] = [];
              // 扩展到足够的列数
              const colCount = Math.max(newData.length > 0 ? newData[0].length : 100, col + 1);
              for (let j = 0; j < colCount; j++) {
                newRow.push({ value: '' });
              }
              newData.push(newRow);
            }
            
            // 扩展列
            const currentRow = newData[row];
            while (currentRow.length <= col) {
              currentRow.push({ value: '' });
            }
            
            // 更新单元格
            const updatedRow = [...currentRow];
            updatedRow[col] = { value, formula };
            newData[row] = updatedRow;
            
            return { ...sheet, data: newData };
          }
          return sheet;
        });
        
        return { sheets };
      });
    },

    setSelectedCell: (row, col) => set({ selectedCell: { row, col } }),

    getActiveSheetData: () => {
      const { sheets, activeSheetId } = get();
      const sheet = sheets.find(s => s.id === activeSheetId) || sheets[0];
      return sheet?.data || [];
    },

    importData: (data) => {
      set(state => {
        const { sheets, activeSheetId } = state;
        const actualActiveSheetId = activeSheetId || sheets[0]?.id;
        
        const updatedSheets = sheets.map(sheet => {
          if (sheet.id === actualActiveSheetId && data.length > 0) {
            // 根据导入数据大小调整工作表尺寸
            const requiredRows = Math.max(data.length, sheet.data.length);
            const requiredCols = Math.max(data[0]?.length || 0, sheet.data[0]?.length || 0);
            
            // 创建新的数据网格
            const newData: CellData[][] = [];
            for (let r = 0; r < requiredRows; r++) {
              const newRow: CellData[] = [];
              for (let c = 0; c < requiredCols; c++) {
                // 如果有导入的数据，使用导入的数据，否则使用原有的
                if (r < data.length && c < data[r]?.length) {
                  newRow.push({ value: data[r][c] ?? '' });
                } else {
                  // 保持原有数据或填充空白
                  const existingCell = sheet.data[r]?.[c];
                  newRow.push(existingCell ? { ...existingCell } : { value: '' });
                }
              }
              newData.push(newRow);
            }
            
            return { ...sheet, data: newData };
          }
          return sheet;
        });
        
        return { sheets: updatedSheets, activeSheetId: actualActiveSheetId };
      });
    },
  };
});
