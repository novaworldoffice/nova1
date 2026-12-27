export type Review = { name: string; text: string; stars: number };

export type PersianProduct = {
  version: number;
  sourceKey: string;
  name: string;
  description: string;
  category: string;
  tag: string;
  variants: { value: string; label: string }[];
  specs: { key: string; label: string; value: string }[];
  reviews: {
    sourceName: string;
    sourceText: string;
    sourceStars: number;
    name: string;
    text: string;
  }[];
};

export type Product = {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  was: number;
  stock: number;
  rating: number;
  count: number;
  images: string[];
  description: string;
  variants: string[];
  specs: Record<string, string>;
  reviews: Review[];
  tag: string;
  digital?: boolean;
  fa?: PersianProduct;
};

export type Line = { id: string; variant: string; qty: number };
export type Profile = { alias: string; address: string };
export type Status = "Confirmed" | "Packed" | "Shipped" | "Delivered" | "Refunded";

export type Order = {
  id: string;
  date: string;
  alias: string;
  address: string;
  status: Status;
  method: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  items: { productId?: string; name: string; variant: string; qty: number; price: number }[];
};

export type State = {
  products: Product[];
  cart: Line[];
  wish: string[];
  compare: string[];
  recent: string[];
  searches: string[];
  orders: Order[];
  profiles: Profile[];
  active: string;
  coupon: string;
  promo: string;
  subscribed: boolean;
  removed?: string[];
};

export const toman = (value: number) =>
  `${new Intl.NumberFormat("en-US").format(value)} Toman`;

export const photo = (src: string) =>
  /^https:\/\//.test(src) ? src : `${import.meta.env.BASE_URL}${src}`;

export const statuses: Status[] = [
  "Confirmed", "Packed", "Shipped", "Delivered", "Refunded"
];

export const defaultPromo = "Studio offer: take 10% off with NOVA10.";

export function promoLabel(value: string, language: "fa" | "en") {
  return language === "fa" && value === defaultPromo
    ? "پیشنهاد نووا: با کد NOVA10 ده درصد تخفیف بگیرید."
    : value;
}

const categoriesFa = new Map([
  ["Electronics", "کالای دیجیتال"],
  ["Fashion", "پوشاک و مد"],
  ["Accessories", "لوازم جانبی"],
  ["Smart Devices", "دستگاه‌های هوشمند"],
  ["Lifestyle", "سبک زندگی"],
  ["Gaming", "بازی و سرگرمی"]
]);

const tagsFa = new Map([
  ["Editor's pick", "منتخب نووا"],
  ["Best seller", "پرفروش"],
  ["New arrival", "تازه‌رسیده"],
  ["Popular", "محبوب"]
]);

const optionsFa = new Map([
  ["S", "کوچک (S)"],
  ["M", "متوسط (M)"],
  ["L", "بزرگ (L)"],
  ["Standard", "استاندارد"],
  ["PC digital", "نسخهٔ دیجیتال رایانه"]
]);

export function categoryLabel(value: string, language: "fa" | "en") {
  return language === "fa" ? categoriesFa.get(value) ?? value : value;
}

export function tagLabel(value: string, language: "fa" | "en") {
  return language === "fa" ? tagsFa.get(value) ?? value : value;
}

export function productText(product: Product, language: "fa" | "en") {
  const fa = language === "fa" ? product.fa : undefined;
  let source: unknown[] = [];

  if (fa?.version === 1) {
    try {
      const parsed: unknown = JSON.parse(fa.sourceKey);
      if (Array.isArray(parsed)) source = parsed;
    } catch {
      // اگر ترجمه ناقص باشد، متن اصلی نمایش داده می‌شود.
    }
  }

  const sourceSpecs = new Map<string, string>();
  if (Array.isArray(source[6])) {
    for (const entry of source[6]) {
      if (Array.isArray(entry) && typeof entry[0] === "string" &&
          typeof entry[1] === "string") {
        sourceSpecs.set(entry[0], entry[1]);
      }
    }
  }

  return {
    name: fa && source[0] === product.name ? fa.name : product.name,
    description: fa && source[4] === product.description
      ? fa.description
      : product.description,
    category: fa && source[2] === product.category
      ? fa.category
      : categoryLabel(product.category, language),
    tag: fa && source[3] === product.tag
      ? fa.tag
      : tagLabel(product.tag, language),
    option(value: string) {
      if (language === "en") return value;
      return fa?.variants.find(entry => entry.value === value)?.label
        ?? optionsFa.get(value)
        ?? value;
    },
    spec(key: string, value: string) {
      const translated = fa?.specs.find(entry => entry.key === key);
      return {
        label: translated?.label ?? key,
        value: translated && sourceSpecs.get(key) === value
          ? translated.value
          : value
      };
    },
    review(review: Review): Review {
      const translated = fa?.reviews.find(entry =>
        entry.sourceName === review.name &&
        entry.sourceText === review.text &&
        entry.sourceStars === review.stars
      );

      if (translated) {
        return { ...review, name: translated.name, text: translated.text };
      }

      return language === "fa" && review.name === "Demo shopper"
        ? { ...review, name: "خریدار آزمایشی" }
        : review;
    }
  };
}
