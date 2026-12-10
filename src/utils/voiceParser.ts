/**
 * Voice Command Parser for Vendor Inventory
 * Extracts quantity, unit, price, category, and cleaned product name
 * Example: "Add 5 packets of Milk at 65 rupees" -> { name: "Milk", quantity: 5, unit: "packets", price: 65, category: "Dairy" }
 */

export interface ParsedVoiceItem {
  name: string;
  quantity: number;
  unit: string;
  price?: number;
  category: string;
  rawTranscript: string;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  twentyfive: 25,
  thirty: 30,
  forty: 40,
  fifty: 50,
  hundred: 100,
};

export function parseVoiceInventoryCommand(transcript: string): ParsedVoiceItem {
  const cleanTranscript = transcript.trim();
  let text = cleanTranscript.toLowerCase();

  // Strip leading action keywords: "add", "please add", "insert", "create", "new", "register"
  text = text.replace(/^(please\s+)?(add|insert|record|enter|put|create|include)\s+/i, '');

  let quantity = 1;
  let unit = 'pcs';
  let price: number | undefined;
  let category = 'Grocery';

  // 1. Extract Price if present (e.g., "at 50 rupees", "for 120 rs", "price 80", "cost 45")
  const priceMatch = text.match(/(?:at|for|price|cost|rs\.?|rupees|inr)\s*(?:of)?\s*₹?\s*(\d+)/i) ||
                     text.match(/₹\s*(\d+)/i);
  if (priceMatch) {
    price = parseInt(priceMatch[1], 10);
    // Remove price portion from text
    text = text.replace(priceMatch[0], '').trim();
  }

  // 2. Extract Quantity (digits or word numbers)
  const digitQtyMatch = text.match(/\b(\d+)\b/);
  if (digitQtyMatch) {
    quantity = parseInt(digitQtyMatch[1], 10);
    text = text.replace(digitQtyMatch[0], '').trim();
  } else {
    for (const [word, val] of Object.entries(NUMBER_WORDS)) {
      const wordRegex = new RegExp(`\\b${word}\\b`, 'i');
      if (wordRegex.test(text)) {
        quantity = val;
        text = text.replace(wordRegex, '').trim();
        break;
      }
    }
  }

  // 3. Extract Unit if mentioned (e.g., packets, bags, bottles, kg, boxes, cans, liters, pcs)
  const unitPatterns = [
    { regex: /\b(packets?|packs?|pkt)\b/i, unit: 'packets' },
    { regex: /\b(bags?|sack)\b/i, unit: 'bags' },
    { regex: /\b(bottles?|btl)\b/i, unit: 'bottles' },
    { regex: /\b(kgs?|kilos?|kilograms?)\b/i, unit: 'kg' },
    { regex: /\b(liters?|litres?|ltrs?|l)\b/i, unit: 'liters' },
    { regex: /\b(boxes?|cartons?)\b/i, unit: 'boxes' },
    { regex: /\b(cans?|tins?)\b/i, unit: 'cans' },
    { regex: /\b(bars?)\b/i, unit: 'bars' },
    { regex: /\b(pieces?|pcs?)\b/i, unit: 'pcs' },
  ];

  for (const { regex, unit: matchedUnit } of unitPatterns) {
    if (regex.test(text)) {
      unit = matchedUnit;
      text = text.replace(regex, '').trim();
      break;
    }
  }

  // 4. Remove connector word "of" (e.g., "packets OF milk")
  text = text.replace(/^\s*of\s+/i, '').replace(/\s+of\s+/i, ' ').trim();

  // 5. Clean up product name
  let name = text
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  if (!name || name.length < 2) {
    name = 'General Retail Item';
  }

  // 6. Infer Category
  const lowerName = name.toLowerCase();
  if (/milk|curd|paneer|butter|cheese|dahi|yogurt|ghee|cream|dairy/i.test(lowerName)) {
    category = 'Dairy';
  } else if (/tea|coffee|juice|water|soda|coke|pepsi|drink|beverage/i.test(lowerName)) {
    category = 'Beverages';
  } else if (/biscuit|cookie|chips|snack|maggi|noodle|namkeen|wafers|chocolate/i.test(lowerName)) {
    category = 'Snacks';
  } else if (/soap|shampoo|paste|toothbrush|colgate|dettol|sanitizer|lotion|cream|shave/i.test(lowerName)) {
    category = 'Personal Care';
  } else if (/surf|detergent|cleaner|harpic|dishwash|rin|vim|phenyl/i.test(lowerName)) {
    category = 'Household';
  } else {
    category = 'Grocery';
  }

  // Suggest default price if not specified
  if (!price) {
    if (category === 'Dairy') price = 65;
    else if (category === 'Beverages') price = 40;
    else if (category === 'Snacks') price = 30;
    else if (category === 'Personal Care') price = 85;
    else price = 120;
  }

  return {
    name,
    quantity,
    unit,
    price,
    category,
    rawTranscript: cleanTranscript,
  };
}
