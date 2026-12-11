// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DecimalLike = { toNumber(): number } | any;

// ─── Indian Currency Formatting ─────────────────────────────

export function formatINR(value: number | string | DecimalLike): string {
  const num = typeof value === "string" ? parseFloat(value) : typeof value === "number" ? value : (value && typeof value.toNumber === "function") ? value.toNumber() : Number(value) || 0;
  
  if (isNaN(num)) return "₹0.00";
  
  const isNegative = num < 0;
  const absNum = Math.abs(num);
  const [intPart, decPart] = absNum.toFixed(2).split(".");
  
  // Indian number system: last 3 digits, then groups of 2
  let result = "";
  const digits = intPart;
  
  if (digits.length <= 3) {
    result = digits;
  } else {
    result = digits.slice(-3);
    let remaining = digits.slice(0, -3);
    while (remaining.length > 2) {
      result = remaining.slice(-2) + "," + result;
      remaining = remaining.slice(0, -2);
    }
    if (remaining.length > 0) {
      result = remaining + "," + result;
    }
  }
  
  return `${isNegative ? "-" : ""}₹${result}.${decPart}`;
}

// Format number without currency symbol (for inputs)
export function formatIndianNumber(value: number): string {
  if (isNaN(value)) return "0";
  
  const isNegative = value < 0;
  const absNum = Math.abs(value);
  const [intPart, decPart] = absNum.toFixed(2).split(".");
  
  let result = "";
  const digits = intPart;
  
  if (digits.length <= 3) {
    result = digits;
  } else {
    result = digits.slice(-3);
    let remaining = digits.slice(0, -3);
    while (remaining.length > 2) {
      result = remaining.slice(-2) + "," + result;
      remaining = remaining.slice(0, -2);
    }
    if (remaining.length > 0) {
      result = remaining + "," + result;
    }
  }
  
  return `${isNegative ? "-" : ""}${result}.${decPart}`;
}

// ─── Date Formatting ────────────────────────────────────────

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDay(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", {
    weekday: "long",
  });
}

// ─── Number to Indian Currency Words ────────────────────────

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];

const TENS = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
];

function convertTwoDigits(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one > 0 ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function convertThreeDigits(n: number): string {
  if (n === 0) return "";
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(convertTwoDigits(rest));
  return parts.join(" ");
}

function integerToIndianWords(num: number): string {
  if (num === 0) return "Zero";
  const parts: string[] = [];

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remainder = num % 1000;

  if (crore > 0) {
    parts.push(`${crore > 99 ? integerToIndianWords(crore) : convertTwoDigits(crore)} Crore`);
  }
  if (lakh > 0) {
    parts.push(`${convertTwoDigits(lakh)} Lakh`);
  }
  if (thousand > 0) {
    parts.push(`${convertTwoDigits(thousand)} Thousand`);
  }
  if (remainder > 0) {
    parts.push(convertThreeDigits(remainder));
  }

  return parts.join(" ");
}

export function numberToIndianWords(value: number | string | DecimalLike): string {
  const num = toNumber(value);
  if (isNaN(num) || num === 0) return "Rupees Zero Only";

  const isNegative = num < 0;
  const absNum = Math.abs(num);
  const rupees = Math.floor(absNum);
  const paise = Math.round((absNum - rupees) * 100);

  const rupeeWords = rupees > 0 ? integerToIndianWords(rupees) : "";
  const paiseWords = paise > 0 ? convertTwoDigits(paise) : "";

  let result = "";
  if (rupeeWords && paiseWords) {
    result = `Rupees ${rupeeWords} and ${paiseWords} Paise Only`;
  } else if (rupeeWords) {
    result = `Rupees ${rupeeWords} Only`;
  } else {
    result = `${paiseWords} Paise Only`;
  }

  return isNegative ? `Minus ${result}` : result;
}

// ─── Decimal Helpers ────────────────────────────────────────

export function toNumber(val: DecimalLike | number | string | null | undefined): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") return parseFloat(val) || 0;
  return val.toNumber();
}

export function serializeProduct<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== "object") return obj;

  if (typeof (obj as { toNumber?: unknown }).toNumber === "function") {
    return (obj as unknown as { toNumber: () => number }).toNumber() as unknown as T;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => serializeProduct(item)) as unknown as T;
  }

  const result: Record<string, unknown> = {};
  for (const key of Object.keys(obj as object)) {
    const val = (obj as Record<string, unknown>)[key];
    if (val !== null && typeof val === "object" && typeof (val as { toNumber?: unknown }).toNumber === "function") {
      result[key] = (val as { toNumber: () => number }).toNumber();
    } else if (Array.isArray(val)) {
      result[key] = val.map((item) => serializeProduct(item));
    } else if (val !== null && typeof val === "object" && !(val instanceof Date)) {
      result[key] = serializeProduct(val);
    } else {
      result[key] = val;
    }
  }
  return result as T;
}

// ─── Phone Formatting ───────────────────────────────────────

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

// ─── Pagination ─────────────────────────────────────────────

export const DEFAULT_PAGE_SIZE = 20;

export function getPaginationParams(searchParams: Record<string, string | undefined>) {
  const page = Math.max(1, parseInt(searchParams.page || "1"));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.pageSize || String(DEFAULT_PAGE_SIZE))));
  const skip = (page - 1) * pageSize;
  return { page, pageSize, skip };
}

// ─── WhatsApp URL ───────────────────────────────────────────

export function getWhatsAppUrl(phone: string, message: string): string {
  const cleaned = phone.replace(/\D/g, "");
  const withCountry = cleaned.length === 10 ? `91${cleaned}` : cleaned;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`;
}

export function getWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

// ─── Logistic Rent Note Helpers (No Schema Change) ──────────

const LOGISTIC_RENT_REGEX = /\[LOGISTIC_RENT:([0-9]+(?:\.[0-9]+)?)\]/;

export function encodeLogisticRentInNotes(
  notes: string | null | undefined,
  logisticRent: number
): string | undefined {
  const cleaned = (notes || "").replace(LOGISTIC_RENT_REGEX, "").trim();
  if (!logisticRent || logisticRent <= 0) {
    return cleaned || undefined;
  }
  const tag = `[LOGISTIC_RENT:${logisticRent}]`;
  return cleaned ? `${tag} ${cleaned}` : tag;
}

export function parseLogisticRentFromNotes(notes: string | null | undefined): {
  logisticRent: number;
  cleanNotes: string | null;
} {
  if (!notes) return { logisticRent: 0, cleanNotes: null };
  const match = notes.match(LOGISTIC_RENT_REGEX);
  const logisticRent = match ? parseFloat(match[1]) || 0 : 0;
  const cleanNotes = notes.replace(LOGISTIC_RENT_REGEX, "").trim() || null;
  return { logisticRent, cleanNotes };
}
