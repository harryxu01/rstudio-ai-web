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

const createEmptySheet = (name: string): Sheet => ({
  id: Date.now().toString(),
  name,
  data: Array(100).fill(null).map(() => 
    Array(100).fill(null).map(() => ({ value: '' }))
  ),
});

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
      const sheets = get().sheets.map(sheet => {
        if (sheet.id === sheetId) {
          const newData = [...sheet.data];
          // 确保行存在
          if (!newData[row]) {
            // 扩展行直到包含目标行
            while (newData.length <= row) {
              newData.push(Array(newData[0]?.length || 100).fill(null).map(() => ({ value: '' })));
            }
          }
          // 确保列存在
          const currentColCount = newData[row].length;
          if (col >= currentColCount) {
            // 扩展列直到包含目标列
            for (let r = 0; r < newData.length; r++) {
              while (newData[r].length <= col) {
                newData[r].push({ value: '' });
              }
            }
          }
          
          newData[row] = [...newData[row]];
          newData[row][col] = { value, formula };
          return { ...sheet, data: newData };
        }
        return sheet;
      });
      set({ sheets });
    },

    setSelectedCell: (row, col) => set({ selectedCell: { row, col } }),

    getActiveSheetData: () => {
      const { sheets, activeSheetId } = get();
      const sheet = sheets.find(s => s.id === activeSheetId) || sheets[0];
      return sheet?.data || [];
    },

    importData: (data) => {
      const sheets = get().sheets;
      const activeId = get().activeSheetId || sheets[0]?.id;
      const updatedSheets = sheets.map(sheet => {
        if (sheet.id === activeId) {
          const rowCount = Math.max(100, data.length);
          const colCount = Math.max(100, data[0]?.length || 0);
          const newData = Array(rowCount).fill(null).map((_, rowIdx) =>
            Array(colCount).fill(null).map((_, colIdx) => ({
              value: data[rowIdx]?.[colIdx] ?? '',
            }))
          );
          return { ...sheet, data: newData };
        }
        return sheet;
      });
      // 确保 activeSheetId 已设置
      set({ sheets: updatedSheets, activeSheetId: activeId });
    },
  };
});
