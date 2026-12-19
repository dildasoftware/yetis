// Öğrencinin okuma ayarları. Kişisel veri değildir; yalnız bu tarayıcıda localStorage'da tutulur.
export type TextSize = 'normal' | 'large' | 'larger';

export const TEXT_SIZES: readonly TextSize[] = ['normal', 'large', 'larger'];

const TEXT_SIZE_KEY = 'yetis.textSize';
const CONTRAST_KEY = 'yetis.highContrast';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // gizli pencere ya da kapalı depolama: varsayılanla devam
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // depolama yoksa ayar yalnız bu oturumda geçerli olur
  }
}

export function loadTextSize(): TextSize {
  const value = read(TEXT_SIZE_KEY);
  return TEXT_SIZES.includes(value as TextSize) ? (value as TextSize) : 'normal';
}

export function loadHighContrast(): boolean {
  return read(CONTRAST_KEY) === '1';
}

export function nextTextSize(current: TextSize): TextSize {
  return TEXT_SIZES[(TEXT_SIZES.indexOf(current) + 1) % TEXT_SIZES.length];
}

/** Seçimi kök öğeye uygular (tokens.css bu öznitelikleri okur) ve saklar. */
export function applyPreferences(textSize: TextSize, highContrast: boolean): void {
  const root = document.documentElement;
  root.dataset.textSize = textSize;
  if (highContrast) root.dataset.theme = 'high-contrast';
  else delete root.dataset.theme;
  write(TEXT_SIZE_KEY, textSize);
  write(CONTRAST_KEY, highContrast ? '1' : '0');
}
