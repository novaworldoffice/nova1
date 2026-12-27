import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import catalog from "./catalog.generated.json";
import { usePreferences } from "./preferences";
import {
  defaultPromo, type State, type Order, type Product, type Line, type Profile
} from "./types";

const products: Product[] = catalog.map(product => {
  const specs: Record<string, string> = {};

  for (const [key, value] of Object.entries(product.specs)) {
    if (typeof value === "string") specs[key] = value;
  }

  return { ...product, specs };
});

const catalogById = new Map(products.map(product => [product.id, product]));
const KEY = "nova.marketplace.v1";

const samples: Order[] = products.slice(0, 9).map((p, n) => ({
  id: `NV-S${1001 + n}`,
  date: new Date(Date.now() - n * 86400000).toISOString(),
  alias: ["Alex", "Morgan", "Riley"][n % 3],
  address: "Demo Studio, Sample City",
  status: n < 2 ? "Confirmed" : "Delivered",
  method: "Standard",
  subtotal: p.price,
  shipping: 0,
  discount: 0,
  total: p.price,
  items: [{ name: p.name, variant: p.variants[0], qty: 1, price: p.price }]
}));

const initial: State = {
  products,
  cart: [],
  wish: [],
  compare: [],
  recent: [],
  searches: [],
  orders: samples,
  profiles: ["Alex", "Morgan", "Riley"].map(alias => ({
    alias,
    address: "Demo Studio, Sample City"
  })),
  active: "",
  coupon: "",
  promo: defaultPromo,
  subscribed: false
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function validProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.name === "string" &&
    typeof value.category === "string" && typeof value.brand === "string" &&
    Number.isFinite(value.price) && Number.isFinite(value.was) &&
    Number.isFinite(value.stock) && Number.isFinite(value.rating) &&
    Number.isFinite(value.count) && typeof value.description === "string" &&
    typeof value.tag === "string" &&
    Array.isArray(value.images) && value.images.every(item => typeof item === "string") &&
    Array.isArray(value.variants) && value.variants.every(item => typeof item === "string") &&
    isRecord(value.specs) && Array.isArray(value.reviews);
}

function normalizeState(saved: unknown): State {
  if (!isRecord(saved) || !Array.isArray(saved.products)) return initial;

  const removed = Array.isArray(saved.removed)
    ? saved.removed.filter((id): id is string => typeof id === "string")
    : [];

  const savedProducts = saved.products.filter(validProduct).map(product => {
    const fresh = catalogById.get(product.id);
    if (!fresh) return product;
    // ترجمه و دیجیتال‌بودن را از کاتالوگ تازه می‌گیریم؛ ویرایش‌های مدیر می‌مانند.
    // قیمت‌های قدیمی دلاری (به سنت) هم به قیمت تومانی کاتالوگ تبدیل می‌شوند.
    const legacy = product.price < 1000000;
    return {
      ...product, fa: fresh.fa, digital: fresh.digital,
      ...(legacy ? { price: fresh.price, was: fresh.was } : {})
    };
  });

  // کالاهای تازهٔ کاتالوگ به مرورگرهای قدیمی هم می‌رسند،
  // مگر آن‌هایی که مدیر عمداً حذف کرده است.
  const known = new Set(savedProducts.map(product => product.id));
  const products = [
    ...savedProducts,
    ...initial.products.filter(product => !known.has(product.id) && !removed.includes(product.id))
  ];
  const byId = new Map(products.map(product => [product.id, product]));

  const lines = Array.isArray(saved.cart) ? saved.cart.filter((line): line is Line =>
    isRecord(line) && typeof line.id === "string" && typeof line.variant === "string" &&
    Number.isInteger(line.qty) && (line.qty as number) > 0 &&
    (byId.get(line.id)?.variants.includes(line.variant) ?? false)
  ) : [];

  const ids = (value: unknown) => Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === "string" && byId.has(id)))]
    : [];

  return {
    products,
    cart: lines,
    wish: ids(saved.wish),
    compare: ids(saved.compare).slice(0, 4),
    recent: ids(saved.recent).slice(0, 12),
    searches: Array.isArray(saved.searches)
      ? saved.searches.filter((item): item is string => typeof item === "string").slice(0, 6)
      : [],
    orders: Array.isArray(saved.orders)
      ? saved.orders
          .filter((order): order is Order =>
            isRecord(order) && typeof order.id === "string" && Array.isArray(order.items) &&
            Number.isFinite(order.total))
          // سفارش‌های قدیمی دلاری به تومان تبدیل می‌شوند.
          .map(order => order.total >= 1000000 ? order : {
            ...order,
            subtotal: Math.round(order.subtotal * 2870),
            discount: Math.round(order.discount * 2870),
            shipping: Math.round(order.shipping * 2870),
            total: Math.round(order.total * 2870),
            items: order.items.map(item => ({ ...item, price: Math.round(item.price * 2870) }))
          })
      : initial.orders,
    profiles: Array.isArray(saved.profiles)
      ? saved.profiles.filter((profile): profile is Profile =>
          isRecord(profile) && typeof profile.alias === "string" &&
          typeof profile.address === "string")
      : initial.profiles,
    active: typeof saved.active === "string" ? saved.active : "",
    coupon: saved.coupon === "NOVA10" ? "NOVA10" : "",
    promo: typeof saved.promo === "string" && saved.promo ? saved.promo : defaultPromo,
    subscribed: saved.subscribed === true,
    removed
  };
}

function loadState(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    return normalizeState(JSON.parse(raw));
  } catch {
    return initial;
  }
}

export function totals(s: State, express = false) {
  const subtotal = s.cart.reduce(
    (sum, line) =>
      sum + (s.products.find(p => p.id === line.id)?.price || 0) * line.qty,
    0
  );
  const discount = s.coupon === "NOVA10" ? Math.round(subtotal / 10) : 0;
  const physical = s.cart.some(line => {
    const product = s.products.find(p => p.id === line.id);
    return product !== undefined &&
      !(product.digital ?? product.category === "Gaming");
  });
  const shipping = !physical ? 0 : express ? 890000 : subtotal - discount >= 20000000 ? 0 : 490000;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

type API = {
  s: State;
  change: (fn: (s: State) => State) => void;
  notify: (msg: string) => void;
  add: (p: Product, variant?: string, qty?: number) => boolean;
  quantity: (l: Line, n: number) => void;
  toggle: (field: "wish" | "compare", id: string) => void;
};

const Context = createContext<API | null>(null);
export const useMarket = () => useContext(Context)!;

const messages = {
  storage: {
    fa: "حافظهٔ مرورگر در دسترس نیست. تغییرات فقط تا وقتی این صفحه باز است باقی می‌مانند.",
    en: "Browser storage unavailable. Changes last for this session only."
  },
  unavailable: {
    fa: "این تعداد کالا موجود نیست.",
    en: "That quantity is not available."
  },
  added: {
    fa: "کالا به سبد خرید اضافه شد.",
    en: "Added to your bag."
  },
  stock: {
    fa: "تعداد کالا از موجودی بیشتر است.",
    en: "Stock limit reached."
  },
  compare: {
    fa: "حداکثر چهار کالا را هم‌زمان می‌توانید مقایسه کنید.",
    en: "Compare up to four products at a time."
  }
};

type ToastContent =
  | { kind: "text"; text: string }
  | { kind: "message"; key: keyof typeof messages };

export function Provider({ children }: { children: ReactNode }) {
  const { language } = usePreferences();
  const [s, change] = useState<State>(loadState);
  const [toast, setToast] = useState<{ content: ToastContent | null; seq: number }>({
    content: null,
    seq: 0
  });

  const notify = (text: string) => {
    setToast(current => ({ content: { kind: "text", text }, seq: current.seq + 1 }));
  };

  function notifyMessage(key: keyof typeof messages) {
    setToast(current => ({ content: { kind: "message", key }, seq: current.seq + 1 }));
  }

  const lastWritten = useRef<string | null>(null);
  const storageWarned = useRef(false);

  useEffect(() => {
    const serialized = JSON.stringify(s);
    if (serialized === lastWritten.current) return;
    try {
      localStorage.setItem(KEY, serialized);
      lastWritten.current = serialized;
    } catch {
      if (!storageWarned.current) {
        storageWarned.current = true;
        setToast(current => ({
          content: { kind: "message", key: "storage" },
          seq: current.seq + 1
        }));
      }
    }
  }, [s]);

  // هم‌گام‌سازی بین تب‌ها: تغییر یک تب، تب دیگر را به‌روز می‌کند
  // تا سفارش یا سبد خرید همدیگر را پاک نکنند.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== KEY || !event.newValue) return;
      if (event.newValue === lastWritten.current) return;
      try {
        lastWritten.current = event.newValue;
        change(normalizeState(JSON.parse(event.newValue)));
      } catch {
        // دادهٔ خراب تب دیگر نادیده گرفته می‌شود.
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (toast.seq === 0) return;
    const id = setTimeout(() => {
      setToast(current => current.seq === toast.seq
        ? { ...current, content: null }
        : current);
    }, 2900);
    return () => clearTimeout(id);
  }, [toast.seq]);

  function add(p: Product, variant = p.variants[0], qty = 1) {
    const used = s.cart
      .filter(line => line.id === p.id)
      .reduce((sum, line) => sum + line.qty, 0);

    if (!Number.isInteger(qty) || qty < 1 || used + qty > p.stock) {
      notifyMessage("unavailable");
      return false;
    }

    change(state => {
      const same = state.cart.some(line => line.id === p.id && line.variant === variant);
      return {
        ...state,
        cart: same
          ? state.cart.map(line => line.id === p.id && line.variant === variant
            ? { ...line, qty: line.qty + qty }
            : line)
          : [...state.cart, { id: p.id, variant, qty }]
      };
    });
    notifyMessage("added");
    return true;
  }

  function quantity(line: Line, n: number) {
    const other = s.cart
      .filter(item => item.id === line.id && item.variant !== line.variant)
      .reduce((sum, item) => sum + item.qty, 0);
    const stock = s.products.find(p => p.id === line.id)?.stock || 0;

    if (n + other > stock && n > line.qty) {
      notifyMessage("stock");
      return;
    }

    change(state => ({
      ...state,
      cart: state.cart.flatMap(item =>
        item.id !== line.id || item.variant !== line.variant
          ? [item]
          : n > 0 ? [{ ...item, qty: n }] : []
      )
    }));
  }

  function toggle(field: "wish" | "compare", id: string) {
    if (field === "compare" && !s.compare.includes(id) && s.compare.length >= 4) {
      notifyMessage("compare");
      return;
    }

    change(state => ({
      ...state,
      [field]: state[field].includes(id)
        ? state[field].filter(value => value !== id)
        : [...state[field], id]
    }));
  }

  const toastText = toast.content?.kind === "message"
    ? messages[toast.content.key][language]
    : toast.content?.text ?? "";

  return (
    <Context.Provider value={{ s, change, notify, add, quantity, toggle }}>
      {children}
      <div className="toast" role="status">{toastText}</div>
    </Context.Provider>
  );
}
