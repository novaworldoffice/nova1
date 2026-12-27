import React, { lazy, Suspense, useEffect, useRef, type ReactNode } from "react";
import ReactDOM from "react-dom/client";
import {
  HashRouter,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  useParams
} from "react-router-dom";

import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "./styles.css";

import { Provider, useMarket } from "./store";
import { usePreferences } from "./preferences";
import { productText } from "./types";
import { Header } from "./ui";
import { Home, Shop, Detail, Saved, Missing } from "./Storefront";
import { Information, Brands, Blog, Article } from "./Information";
import SiteFooter from "./Footer";
import "./dark-layout-fixes.css";

// These pages are downloaded only when a visitor opens them.
const purchase = () => import("./Purchase");
const Cart = lazy(() => purchase().then(m => ({ default: m.Cart })));
const Checkout = lazy(() => purchase().then(m => ({ default: m.Checkout })));
const Receipt = lazy(() => purchase().then(m => ({ default: m.Receipt })));
const Account = lazy(() => purchase().then(m => ({ default: m.Account })));
const Admin = lazy(() => import("./Admin").then(m => ({ default: m.Admin })));

class ErrorBoundary extends React.Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      let fa = true;
      try {
        fa = localStorage.getItem("nova.language") !== "en";
      } catch {
        // Storage may be unavailable; Persian is the default.
      }
      const t = (persian: string, english: string) => fa ? persian : english;
      return (
        <main className="wrap error-page">
          <section className="panel narrow">
            <small className="kicker">{t("نووا / بازیابی", "NOVA / RECOVERY")}</small>
            <h1>{t("این بخش باز نشد.", "We couldn’t open this workspace.")}</h1>
            <p>
              {t(
                "اول صفحه را دوباره بارگذاری کنید. اگر دادهٔ آزمایشی ذخیره‌شده خراب شده است، فضای محلی را بازنشانی کنید تا کاتالوگ نمونه برگردد.",
                "Try reloading first. If saved demo data is damaged, reset the local workspace to restore the sample catalog."
              )}
            </p>

            <div className="row">
              <button onClick={() => window.location.reload()}>
                {t("بارگذاری دوباره", "Reload")}
              </button>

              <button
                className="danger"
                onClick={() => {
                  if (
                    !window.confirm(
                      t(
                        "سفارش‌ها و تغییرات آزمایشی نووا در این مرورگر حذف شوند؟",
                        "Delete this browser’s NOVA demo orders and changes?"
                      )
                    )
                  ) {
                    return;
                  }

                  try {
                    localStorage.removeItem("nova.marketplace.v1");
                  } catch {
                    // Browser storage may be disabled.
                  }

                  window.location.hash = "/";
                  window.location.reload();
                }}
              >
                {t("بازنشانی فروشگاه آزمایشی", "Reset local demo")}
              </button>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

// با تغییر شناسهٔ محصول، گالری، تعداد و گزینهٔ انتخابی از نو ساخته می‌شوند.
function ProductRoute() {
  const { id } = useParams();
  return <Detail key={id} />;
}

function RouteEffects() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { s } = useMarket();
  const { language } = usePreferences();
  const previous = useRef(location.pathname);

  useEffect(() => {
    const path = location.pathname;
    const fa = language === "fa";
    const t = (persian: string, english: string) => fa ? persian : english;

    const titles: Record<string, string> = {
      "/": t("راهی تازه برای خرید", "A New Way to Shop."),
      "/shop": t("فروشگاه", "Shop the collection"),
      "/deals": t("پیشنهادهای ویژه", "Special offers"),
      "/brands": t("فهرست برندها", "Brand directory"),
      "/blog": t("مجلهٔ نووا", "Journal"),
      "/compare": t("مقایسهٔ محصولات", "Product comparison"),
      "/wishlist": t("علاقه‌مندی‌های شما", "Your wishlist"),
      "/cart": t("سبد خرید", "Shopping bag"),
      "/checkout": t("ثبت سفارش آزمایشی", "Demo checkout"),
      "/account": t("حساب کاربری شما", "Your account"),
      "/admin": t("پنل مدیریت", "Operations workspace")
    };

    const product = path.startsWith("/p/")
      ? s.products.find(p => p.id === decodeURIComponent(path.slice(3)))
      : undefined;
    const view = product ? productText(product, language) : undefined;

    const fallback =
      path.split("/").filter(Boolean).pop()?.replaceAll("-", " ") ||
      t("فروشگاه", "Storefront");

    const title = view?.name || titles[path] || fallback;
    document.title = `${title} | ${t("نووا", "NOVA")}`;

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]'
    );

    if (meta) {
      meta.content =
        view?.description ||
        t(
          `${title} در نووا؛ فروشگاه تعاملی نمونه‌کار با ثبت سفارش آزمایشی.`,
          `${title} at NOVA. Explore the interactive portfolio marketplace with local demo checkout.`
        );
    }

    if (previous.current !== path) {
      // با دکمهٔ برگشت مرورگر، جای اسکرول قبلی حفظ می‌شود.
      if (navigationType !== "POP") {
        window.scrollTo(0, 0);
        document.getElementById("main")?.focus({ preventScroll: true });
      }
      previous.current = path;
    }
  }, [location.pathname, navigationType, language, s.products]);

  return null;
}

function App() {
  return (
    <HashRouter>
      <Provider>
        <RouteEffects />
        <Header />

        <main id="main" className="wrap page-main" tabIndex={-1}>
          <Suspense fallback={<p role="status">…</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/deals" element={<Shop deals />} />
              <Route path="/p/:id" element={<ProductRoute />} />
              <Route path="/brands" element={<Brands />} />

              <Route path="/wishlist" element={<Saved />} />
              <Route path="/compare" element={<Saved compare />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />

              <Route path="/order/:id" element={<Receipt />} />
              <Route path="/account" element={<Account />} />
              <Route path="/admin" element={<Admin />} />

              <Route path="/info/:slug" element={<Information />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:id" element={<Article />} />

              <Route path="*" element={<Missing />} />
            </Routes>
          </Suspense>
        </main>

        <SiteFooter />
      </Provider>
    </HashRouter>
  );
}

const root = document.getElementById("root");

if (!root) {
  throw new Error("Missing #root element.");
}

ReactDOM.createRoot(root).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
