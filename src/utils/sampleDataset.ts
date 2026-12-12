// Deterministic synthetic retail & e-commerce dataset generator (120 records)
// Clearly marked as synthetic sample data for demonstration and MBA analysis.

interface CatalogItem {
  category: string;
  name: string;
  unitPrice: number;
}

const CATALOG: CatalogItem[] = [
  { category: 'Electronics', name: 'Wireless Noise-Canceling Headphones', unitPrice: 189.99 },
  { category: 'Electronics', name: 'Smart Fitness Watch Pro', unitPrice: 249.5 },
  { category: 'Electronics', name: 'USB-C Multiport Hub', unitPrice: 54.0 },
  { category: 'Electronics', name: '4K Streaming Stick', unitPrice: 69.99 },
  { category: 'Apparel & Fashion', name: 'Merino Wool Crewneck Sweater', unitPrice: 92.0 },
  { category: 'Apparel & Fashion', name: 'Tailored Chino Trousers', unitPrice: 78.5 },
  { category: 'Apparel & Fashion', name: 'Lightweight Running Jacket', unitPrice: 115.0 },
  { category: 'Home & Living', name: 'Ceramic Pour-Over Coffee Set', unitPrice: 48.0 },
  { category: 'Home & Living', name: 'Organic Cotton Throw Blanket', unitPrice: 64.0 },
  { category: 'Home & Living', name: 'Smart LED Desk Lamp', unitPrice: 82.5 },
  { category: 'Beauty & Personal Care', name: 'Vitamin C Brightening Serum', unitPrice: 42.0 },
  { category: 'Beauty & Personal Care', name: 'Botanical Hydrating Cleanser', unitPrice: 29.5 },
  { category: 'Beauty & Personal Care', name: 'Ionic Hair Dryer', unitPrice: 129.0 },
  { category: 'Sports & Outdoors', name: 'Insulated Stainless Bottle 1L', unitPrice: 36.0 },
  { category: 'Sports & Outdoors', name: 'Non-Slip Yoga Mat', unitPrice: 58.0 },
  { category: 'Sports & Outdoors', name: 'Trail Running Hydration Vest', unitPrice: 96.0 },
];

const CITIES = ['New York', 'San Francisco', 'Chicago', 'Austin', 'Seattle', 'Boston', 'Denver', 'Atlanta'];
const GENDERS = ['Female', 'Male', 'Non-Binary'];
const PAYMENTS = ['Credit Card', 'Digital Wallet', 'Debit Card', 'Buy Now Pay Later'];

// Simple deterministic PRNG (Mulberry32) so sample data is reproducible & realistic
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSyntheticSampleCSV(): string {
  const rand = createRng(20261212);
  const headers = [
    'Order_ID',
    'Order_Date',
    'Customer_ID',
    'Customer_Age',
    'Gender',
    'City',
    'Product_Category',
    'Product_Name',
    'Quantity',
    'Unit_Price',
    'Purchase_Amount',
    'Payment_Method',
    'Customer_Rating',
    'Repeat_Customer',
  ];

  const startDate = new Date('2026-04-01T00:00:00Z');
  const rows: string[][] = [];

  for (let i = 1; i <= 118; i++) {
    const dayOffset = Math.floor((i / 118) * 180 + (rand() * 5 - 2));
    const clampedOffset = Math.max(0, Math.min(182, dayOffset));
    const orderDate = new Date(startDate.getTime() + clampedOffset * 86400000);
    const dateStr = orderDate.toISOString().slice(0, 10);

    // 48 recurring customers across 118 orders to create realistic repeat behavior
    const custNum = 1001 + Math.floor(Math.pow(rand(), 1.2) * 52);
    const customerId = `CUST-${custNum}`;
    const isRepeat = custNum <= 1028 ? (rand() < 0.78 ? 'Yes' : 'No') : rand() < 0.25 ? 'Yes' : 'No';

    // Realistic age distribution (21 - 67), plus intentional missingness
    let age = String(Math.round(22 + rand() * 44));
    if (i === 14 || i === 53 || i === 91) {
      age = '';
    }

    const genderRoll = rand();
    const gender = genderRoll < 0.51 ? GENDERS[0] : genderRoll < 0.94 ? GENDERS[1] : GENDERS[2];

    // Weight major hubs slightly higher
    const cityIdx = Math.floor(Math.pow(rand(), 1.15) * CITIES.length);
    let city = CITIES[Math.min(cityIdx, CITIES.length - 1)];
    if (i === 27 || i === 79) {
      city = ''; // Intentional missing value
    }

    // Weight Electronics & Apparel higher for realistic Pareto revenue shape
    const catPickRoll = rand();
    let item: CatalogItem;
    if (catPickRoll < 0.34) {
      item = CATALOG[Math.floor(rand() * 4)]; // Electronics
    } else if (catPickRoll < 0.58) {
      item = CATALOG[4 + Math.floor(rand() * 3)]; // Apparel
    } else if (catPickRoll < 0.76) {
      item = CATALOG[7 + Math.floor(rand() * 3)]; // Home
    } else if (catPickRoll < 0.9) {
      item = CATALOG[10 + Math.floor(rand() * 3)]; // Beauty
    } else {
      item = CATALOG[13 + Math.floor(rand() * 3)]; // Sports
    }

    let quantity = 1 + Math.floor(Math.pow(rand(), 2.2) * 4);
    // Intentional bulk corporate outliers for IQR outlier detection
    if (i === 42) quantity = 14;
    if (i === 98) quantity = 18;

    const unitPrice = item.unitPrice;
    const discountFactor = quantity >= 4 ? 0.94 : 1.0;
    const purchaseAmount = (quantity * unitPrice * discountFactor).toFixed(2);

    let payment = PAYMENTS[Math.floor(rand() * PAYMENTS.length)];
    // Intentional casing inconsistency & missing payment method
    if (i === 35) payment = 'credit card';
    if (i === 68) payment = 'digital wallet ';
    if (i === 84) payment = '';

    // Rating 1.0 to 5.0 correlated slightly with repeat status
    const baseRating = isRepeat === 'Yes' ? 3.8 + rand() * 1.2 : 2.6 + rand() * 2.3;
    let rating = Math.min(5, Math.max(1, Number(baseRating.toFixed(1)))).toString();
    if (i === 19 || i === 61 || i === 104) {
      rating = ''; // Intentional missing rating
    }

    rows.push([
      `ORD-${10000 + i}`,
      dateStr,
      customerId,
      age,
      gender,
      city,
      item.category,
      item.name,
      String(quantity),
      unitPrice.toFixed(2),
      purchaseAmount,
      payment,
      rating,
      isRepeat,
    ]);
  }

  // Add 2 exact duplicate records so duplicate detection is demonstrable (total = 120 records)
  rows.splice(45, 0, [...rows[12]]);
  rows.splice(102, 0, [...rows[64]]);

  const escapeCsv = (cell: string) => {
    if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
      return `"${cell.replace(/"/g, '""')}"`;
    }
    return cell;
  };

  return [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
}

export const SAMPLE_DATASET_FILENAME = 'synthetic_retail_ecommerce_sample_120.csv';
