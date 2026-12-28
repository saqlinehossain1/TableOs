/** ৳1,250 for whole amounts and ৳1,249.50 when there are paisa. */
export function formatTaka(value: number): string {
  const amount = Math.round(value * 100) / 100;
  const digits = Number.isInteger(amount) ? 0 : 2;
  return `${amount < 0 ? "−" : ""}৳${Math.abs(amount).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

const DARK_INK = "#1c211e";
const LIGHT_INK = "#f6f5f1";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Text colour that stays readable on whatever accent a restaurant picks. */
export function readableInk(background: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(background)) return LIGHT_INK;
  return contrast(background, LIGHT_INK) >= contrast(background, DARK_INK)
    ? LIGHT_INK
    : DARK_INK;
}
