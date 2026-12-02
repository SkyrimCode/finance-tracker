// Transaction categories and the keyword rules used to guess one from a note.
// Pure module (no Firebase), so the migration can also run in Node.

export const EXPENSE_CATEGORIES = [
  "Health & Medical",
  "Transport",
  "Family & Pocket Money",
  "Food & Dining",
  "Groceries",
  "Shopping & Clothing",
  "Personal Care & Beauty",
  "Rent & Rentals",
  "Travel & Stays",
  "Gifts & Celebrations",
  "Bills & Recharges",
  "EMI & Loans",
  "Fitness",
  "Books & Learning",
  "Cash Withdrawal",
  "Investments & Savings",
  "Other",
];

export const INCOME_CATEGORIES = [
  "Salary",
  "Work / Client Income",
  "Refunds & Cashback",
  "Gifts Received",
  "Other",
];

export const INVESTMENT_CATEGORY = "Investments";

export const INVESTMENT_TYPES = [
  { value: "usStock", label: "US Stock" },
  { value: "usBond", label: "US Bond" },
  { value: "indStock", label: "Indian Stock" },
  { value: "indBond", label: "Indian Bond" },
  { value: "gold", label: "Gold" },
  { value: "fixed", label: "Fixed" },
  { value: "others", label: "Others" },
];

// Small icon per category for compact lists
export const CATEGORY_ICONS = {
  "Health & Medical": "💊",
  Transport: "🚕",
  "Family & Pocket Money": "👪",
  "Food & Dining": "🍽️",
  Groceries: "🛒",
  "Shopping & Clothing": "🛍️",
  "Personal Care & Beauty": "💄",
  "Rent & Rentals": "🏠",
  "Travel & Stays": "✈️",
  "Gifts & Celebrations": "🎁",
  "Bills & Recharges": "🧾",
  "EMI & Loans": "🏦",
  Fitness: "🏋️",
  "Books & Learning": "📚",
  "Cash Withdrawal": "🏧",
  "Investments & Savings": "📈",
  Salary: "💼",
  "Work / Client Income": "🧑‍💻",
  "Refunds & Cashback": "↩️",
  "Gifts Received": "🎁",
  Investments: "📈",
  Other: "🏷️",
};

export const categoryIcon = (category) => CATEGORY_ICONS[category] || "🏷️";

export const categoriesFor = (type) =>
  type === "income"
    ? INCOME_CATEGORIES
    : type === "investment"
      ? [INVESTMENT_CATEGORY]
      : EXPENSE_CATEGORIES;

// First match wins, so more specific rules come first.
const EXPENSE_RULES = [
  ["Health & Medical", /medic|\bmeds?\b|psych|\bpsy\b|apollo|doctor|dermat|gyno|\btests?\b|medplus|pharm|hospital|clinic|modalert|therap/],
  ["Transport", /uber|\bola\b|rapido|\bcab\b|\bauto\b|\bbus\b|train|metro|yatri|sathi|fuel|petrol|\bcar\b|transport/],
  ["Travel & Stays", /flight|hotel|mariott|marriott|\btrip\b|\btour\b|tirupati|\bstay\b/],
  ["Rent & Rentals", /rent/],
  ["EMI & Loans", /\bemi\b|loan/],
  ["Food & Dining", /breakfast|lunch|dinner|snack|food|swiggy|zomato|robodiner|restaurant|cafe|\beat/],
  ["Groceries", /grocer|blinkit|zepto|bigbasket|instamart|\bmilk\b|vegetable/],
  ["Shopping & Clothing", /shopping|blouse|saree|dress|shoe|petticoat|\bmall\b|cloth|amazon|flipkart|myntra/],
  ["Personal Care & Beauty", /nykaa|makeup|ponds|serum|cosmetic|\bpads\b|salon|parlour|skin/],
  ["Family & Pocket Money", /pocket|money|didi|\bbaby\b|\bhome\b|\bmom\b|\bdad\b|\bmaa\b|family/],
  ["Gifts & Celebrations", /gift|treat|birthday|bday|party/],
  ["Bills & Recharges", /recharge|topup|top up|\bbill|electric|wifi|internet|broadband|mobile/],
  ["Fitness", /\bgym\b|yoga/],
  ["Books & Learning", /\bbooks?\b|course|class/],
  ["Cash Withdrawal", /\batm\b|\bcash\b/],
  ["Investments & Savings", /\bgold\b|\bsip\b|mutual|stock|\bfd\b|\bppf\b|\bnps\b/],
];

const INCOME_RULES = [
  ["Salary", /salary|\bsal\b|payroll/],
  ["Refunds & Cashback", /refund|cashback|voucher|bogo/],
  ["Gifts Received", /gift/],
];

// Guess a category for a note. Unmatched income is assumed to be work/client
// payments (true for almost all existing income notes); unmatched expenses
// are "Other".
export function guessCategory(type, note) {
  if (type === "investment") return INVESTMENT_CATEGORY;
  const text = String(note || "").toLowerCase();
  const rules = type === "income" ? INCOME_RULES : EXPENSE_RULES;
  const hit = rules.find(([, re]) => re.test(text));
  if (hit) return hit[0];
  return type === "income" ? "Work / Client Income" : "Other";
}
