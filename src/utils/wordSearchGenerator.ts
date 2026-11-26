export interface GridCell {
  row: number;
  col: number;
  letter: string;
}

export interface PlacedWord {
  word: string;
  cells: GridCell[];
}

export interface GeneratedWordSearch {
  grid: string[][];
  placedWords: PlacedWord[];
}

const BASHKIR_ALPHABET_FILL = 'АБВГҒДЕӘЖЗҘИЙКҠЛМНҢОӨПРСТУҮФХҺЦЧШЩЫЭЮЯ';


export function generateWordSearchGrid(
  words: string[],
  size: number = 7
): GeneratedWordSearch {
  const upperWords = words.map((w) => w.toUpperCase().trim());
  const maxWordLen = Math.max(...upperWords.map((w) => w.length), size);
  const gridSize = Math.max(size, maxWordLen);

  const grid: string[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill('')
  );
  const placedWords: PlacedWord[] = [];

  for (const word of upperWords) {
    let placed = false;
    let attempts = 0;

    while (!placed && attempts < 150) {
      attempts++;
      const isHorizontal = Math.random() > 0.5;
      const maxRow = isHorizontal ? gridSize : gridSize - word.length + 1;
      const maxCol = isHorizontal ? gridSize - word.length + 1 : gridSize;

      if (maxRow <= 0 || maxCol <= 0) break;

      const startRow = Math.floor(Math.random() * maxRow);
      const startCol = Math.floor(Math.random() * maxCol);

      let canPlace = true;
      for (let i = 0; i < word.length; i++) {
        const r = isHorizontal ? startRow : startRow + i;
        const c = isHorizontal ? startCol + i : startCol;
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
          canPlace = false;
          break;
        }
      }

      if (canPlace) {
        const cells: GridCell[] = [];
        for (let i = 0; i < word.length; i++) {
          const r = isHorizontal ? startRow : startRow + i;
          const c = isHorizontal ? startCol + i : startCol;
          grid[r][c] = word[i];
          cells.push({ row: r, col: c, letter: word[i] });
        }
        placedWords.push({ word, cells });
        placed = true;
      }
    }

    if (!placed) {
      for (let r = 0; r < gridSize; r++) {
        if (word.length <= gridSize) {
          const cells: GridCell[] = [];
          for (let c = 0; c < word.length; c++) {
            grid[r][c] = word[c];
            cells.push({ row: r, col: c, letter: word[c] });
          }
          placedWords.push({ word, cells });
          break;
        }
      }
    }
  }

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === '') {
        const randomIndex = Math.floor(Math.random() * BASHKIR_ALPHABET_FILL.length);
        grid[r][c] = BASHKIR_ALPHABET_FILL[randomIndex];
      }
    }
  }

  return { grid, placedWords };
}
