/**
 * Generate SKU from product code, colour, and size.
 * Pattern: {CODE}-{COLOUR_SHORT}-{SIZE}
 * Example: SS102-BLK-8
 */
export function generateSKU(
  productCode: string,
  colour: string,
  size: string
): string {
  const code = productCode.toUpperCase().replace(/\s+/g, "");
  const colourShort = getColourShort(colour);
  const sizeClean = size.replace(/\s+/g, "");
  return `${code}-${colourShort}-${sizeClean}`;
}

/**
 * Generate a product code from name and design number
 * Example: "School Shoe" + "102" → "SS102"
 */
export function generateProductCode(name: string, designNumber?: string): string {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 3);
  
  if (designNumber) {
    return `${initials}${designNumber}`;
  }
  
  // Use a random 3-digit suffix if no design number
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${initials}${suffix}`;
}

// ─── Colour Abbreviations ───────────────────────────────────

const COLOUR_MAP: Record<string, string> = {
  black: "BLK",
  white: "WHT",
  brown: "BRN",
  red: "RED",
  blue: "BLU",
  green: "GRN",
  grey: "GRY",
  gray: "GRY",
  tan: "TAN",
  navy: "NVY",
  beige: "BEG",
  maroon: "MRN",
  pink: "PNK",
  yellow: "YLW",
  orange: "ORG",
  purple: "PRP",
  camel: "CML",
  cream: "CRM",
  olive: "OLV",
  default: "DEF",
};

function getColourShort(colour: string): string {
  const lower = colour.toLowerCase().trim();
  return COLOUR_MAP[lower] || colour.toUpperCase().slice(0, 3);
}

/**
 * Generate multiple SKUs for a product with given sizes and colours
 */
export function generateVariantSKUs(
  productCode: string,
  sizes: string[],
  colours: string[]
): Array<{ sku: string; size: string; colour: string }> {
  const variants: Array<{ sku: string; size: string; colour: string }> = [];
  
  for (const colour of colours) {
    for (const size of sizes) {
      variants.push({
        sku: generateSKU(productCode, colour, size),
        size,
        colour,
      });
    }
  }
  
  return variants;
}
