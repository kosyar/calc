const ASCII_FONT: Record<string, string[]> = {
  '0': [' ███ ', '█   █', '█ █ █', '█   █', ' ███ '],
  '1': ['  █  ', ' ██  ', '  █  ', '  █  ', '█████'],
  '2': ['████ ', '    █', ' ███ ', '█    ', '█████'],
  '3': ['████ ', '    █', ' ███ ', '    █', '████ '],
  '4': ['█   █', '█   █', '█████', '    █', '    █'],
  '5': ['█████', '█    ', '████ ', '    █', '████ '],
  '6': [' ███ ', '█    ', '████ ', '█   █', ' ███ '],
  '7': ['█████', '    █', '   █ ', '  █  ', '  █  '],
  '8': [' ███ ', '█   █', ' ███ ', '█   █', ' ███ '],
  '9': [' ███ ', '█   █', ' ████', '    █', ' ███ '],
  '.': ['     ', '     ', '     ', '     ', '  ██ '],
  ',': ['     ', '     ', '     ', '  ██ ', ' █   '],
  '-': ['     ', '     ', '█████', '     ', '     '],
  '+': ['     ', '  █  ', '█████', '  █  ', '     '],
  'e': ['     ', ' ███ ', '█████', '█    ', ' ████'],
  'E': ['█████', '█    ', '████ ', '█    ', '█████'],
  'R': ['████ ', '█   █', '████ ', '█  █ ', '█   █'],
  'O': [' ███ ', '█   █', '█   █', '█   █', ' ███ '],
  'A': [' ███ ', '█   █', '█████', '█   █', '█   █'],
  'B': ['████ ', '█   █', '████ ', '█   █', '████ '],
  'C': [' ████', '█    ', '█    ', '█    ', ' ████'],
  'D': ['████ ', '█   █', '█   █', '█   █', '████ '],
  'F': ['█████', '█    ', '████ ', '█    ', '█    '],
  'N': ['█   █', '██  █', '█ █ █', '█  ██', '█   █'],
  'a': ['     ', ' ███ ', '█   █', '█████', '█   █'],
  'I': ['█████', '  █  ', '  █  ', '  █  ', '█████'],
  'n': ['     ', '████ ', '█   █', '█   █', '█   █'],
  'f': ['  ███', ' █   ', '████ ', ' █   ', ' █   '],
  ' ': ['  ', '  ', '  ', '  ', '  ']
};

export function formatResult(n: number): string {
  if (Number.isNaN(n)) return 'NaN';
  if (!Number.isFinite(n)) return n > 0 ? 'Inf' : '-Inf';
  if (Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-8)) {
    return n.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(Number(n.toPrecision(12)));
}

export function renderAsciiBig(text: string): string {
  const trimmed = text.slice(0, 14);
  const rows = ['', '', '', '', ''];
  for (const ch of trimmed) {
    const glyph = ASCII_FONT[ch] ?? ASCII_FONT[' '];
    for (let r = 0; r < 5; r++) {
      rows[r] += glyph[r] + ' ';
    }
  }
  return rows.map((r) => r.trimEnd()).join('\n');
}

export interface DevBases {
  dec: string;
  hex: string;
  bin: string;
  oct: string;
  note?: string;
}

export function formatDevBases(n: number): DevBases {
  if (!Number.isFinite(n)) {
    return { dec: String(n), hex: 'N/A', bin: 'N/A', oct: 'N/A' };
  }
  const truncated = Math.trunc(n);
  const isFloat = truncated !== n;
  const unsigned = truncated >>> 0;
  const binRaw = unsigned.toString(2);
  const binGrouped = binRaw.padStart(Math.ceil(binRaw.length / 4) * 4, '0').replace(/(.{4})/g, '$1 ').trim();
  return {
    dec: String(truncated),
    hex: '0x' + unsigned.toString(16).toUpperCase(),
    bin: '0b' + binGrouped,
    oct: '0o' + unsigned.toString(8),
    note: isFloat ? 'Дробная часть отброшена (trunc)' : undefined
  };
}
