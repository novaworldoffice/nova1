import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, Bell, Check, Eye, GitCompareArrows, Heart,
  Menu, Moon, Search, ShoppingBag, Star, Sun, UserRound, X
} from "lucide-react";
import { useMarket, totals } from "./store";
import {
  categoryLabel, photo, productText, promoLabel, type Product, type Status
} from "./types";
import { usePreferences } from "./preferences";

const statusLabels: Record<Status, string> = {
  Confirmed: "تأییدشده",
  Packed: "بسته‌بندی‌شده",
  Shipped: "ارسال‌شده",
  Delivered: "تحویل‌داده‌شده",
  Refunded: "وجه بازپرداخت‌شده"
};

function normalizeSearch(value: string) {
  return value.toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\u200c\s]+/g, " ")
    .trim();
}

export const shopLink = (key: string, value: string) =>
  `/shop?${new URLSearchParams({ [key]: value })}`;

export function match(p: Product, q: string) {
  const query = normalizeSearch(q);
  if (!query) return true;

  const fa = productText(p, "fa");
  const searchable = normalizeSearch([
    p.name, p.brand, p.category, p.description, p.tag,
    fa.name, fa.category, fa.description, fa.tag,
    ...p.variants, ...p.variants.map(fa.option),
    ...Object.entries(p.specs).flat()
  ].join(" "));

  return query.split(" ").every(word => searchable.includes(word));
}

export function Wordmark() {
  const { language } = usePreferences();

  return (
    <Link
      to="/"
      className="wordmark"
      dir="ltr"
      lang="en"
      aria-label={language === "fa" ? "صفحهٔ اصلی نووا" : "NOVA home"}
    >
      N<span>O</span>VA<i>.</i>
    </Link>
  );
}

export function Modal({
  title, close, children
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { language } = usePreferences();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault();
        close();
      }}
      onClick={event => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="modal-body">
        <div className="row between">
          <h2 id={titleId} dir="auto">{title}</h2>
          <button
            type="button"
            aria-label={language === "fa" ? "بستن" : "Close"}
            onClick={close}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Card({ p }: { p: Product }) {
  const { s, add, toggle } = useMarket();
  const { language, number, money } = usePreferences();
  const [quick, setQuick] = useState(false);
  const fa = language === "fa";
  const t = (persian: string, english: string) => fa ? persian : english;
  const view = productText(p, language);
  const wished = s.wish.includes(p.id);
  const compared = s.compare.includes(p.id);
  const DirectionArrow = fa ? ArrowLeft : ArrowRight;
  const image = p.images[0];
  const href = `/p/${encodeURIComponent(p.id)}`;

  const percentOff = p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
  const percentLabel = new Intl.NumberFormat(
    fa ? "fa-IR" : "en-US", { style: "percent" }
  ).format(percentOff / 100);
  const rating = new Intl.NumberFormat(fa ? "fa-IR" : "en-US", {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  }).format(p.rating);

  return (
    <article className="card">
      <div className="card-art">
        {image && <Link to={href}><img src={photo(image)} alt={view.name} loading="lazy" /></Link>}
        <small className="badge">{view.tag}</small>
        <button
          type="button"
          className="heart"
          aria-label={t(`علاقه‌مندی‌ها: ${view.name}`, `Wishlist ${view.name}`)}
          aria-pressed={wished}
          onClick={() => toggle("wish", p.id)}
        >
          <Heart size={16} fill={wished ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>

      <div className="card-info">
        <small><bdi>{p.brand}</bdi></small>
        <h3><Link to={href}><bdi>{view.name}</bdi></Link></h3>

        <div className="rating">
          <Star size={13} aria-hidden="true" />
          {rating}{" · "}{number(p.count)} {t("دیدگاه", p.count === 1 ? "review" : "reviews")}
        </div>

        <div className="price">
          <b><bdi>{money(p.price)}</bdi></b>
          {p.was > p.price && (
            <>
              <del><bdi>{money(p.was)}</bdi></del>
              <small>{t(`${percentLabel} تخفیف`, `−${percentLabel}`)}</small>
            </>
          )}
        </div>

        <small>
          {p.stock > 0
            ? t(`${number(p.stock)} عدد موجود`, `${number(p.stock)} available`)
            : t("ناموجود", "Sold out")}
        </small>

        <div className="card-actions">
          <button
            type="button"
            disabled={p.stock <= 0}
            onClick={() => add(p)}
            aria-label={t(`افزودن ${view.name} به سبد خرید`, `Add ${view.name} to bag`)}
          >
            <ShoppingBag size={15} aria-hidden="true" />
            {t("افزودن به سبد", "Add")}
          </button>

          <button
            type="button"
            aria-label={t(`نمایش سریع ${view.name}`, `Quick view ${view.name}`)}
            onClick={() => setQuick(true)}
          >
            <Eye size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={t(`مقایسهٔ ${view.name}`, `Compare ${view.name}`)}
            aria-pressed={compared}
            onClick={() => toggle("compare", p.id)}
          >
            <GitCompareArrows size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {quick && (
        <Modal title={view.name} close={() => setQuick(false)}>
          {image && <img className="quick-img" src={photo(image)} alt={view.name} />}
          <p dir="auto">{view.description}</p>
          <p><b><bdi>{money(p.price)}</bdi></b></p>
          <Link className="btn primary" to={href} onClick={() => setQuick(false)}>
            {t("مشاهدهٔ گزینه‌ها و مشخصات کالا", "Options and specifications")}
            <DirectionArrow size={16} aria-hidden="true" />
          </Link>
        </Modal>
      )}
    </article>
  );
}

export function Shelf({
  title, intro, products, to = "/shop"
}: {
  title: string;
  intro: string;
  products: Product[];
  to?: string;
}) {
  const { language } = usePreferences();
  const ref = useRef<HTMLDivElement>(null);
  const fa = language === "fa";

  if (!products.length) return null;

  const PreviousArrow = fa ? ArrowRight : ArrowLeft;
  const NextArrow = fa ? ArrowLeft : ArrowRight;

  function scroll(direction: -1 | 1) {
    const shelf = ref.current;
    if (!shelf) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shelf.scrollBy({
      left: direction * (fa ? -1 : 1) * shelf.clientWidth * 0.8,
      behavior: reducedMotion ? "instant" : "smooth"
    });
  }

  return (
    <section className="section">
      <div className="row between">
        <div>
          <h2 dir="auto">{title}</h2>
          <p className="muted" dir="auto">{intro}</p>
        </div>
        <div className="row">
          <Link to={to}>{fa ? "مشاهدهٔ همه" : "View all"}</Link>
          <button type="button" aria-label={fa ? `محصولات قبلی در ${title}` : `Previous products in ${title}`}
            onClick={() => scroll(-1)}>
            <PreviousArrow size={16} aria-hidden="true" />
          </button>
          <button type="button" aria-label={fa ? `محصولات بعدی در ${title}` : `Next products in ${title}`}
            onClick={() => scroll(1)}>
            <NextArrow size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="shelf" ref={ref}>
        {products.map(product => <Card key={product.id} p={product} />)}
      </div>
    </section>
  );
}

export function Header() {
  const { s, change } = useMarket();
  const { language, theme, setLanguage, setTheme, number, money } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [panel, setPanel] = useState<"menu" | "updates" | "bag" | null>(null);
  const fa = language === "fa";
  const t = (persian: string, english: string) => fa ? persian : english;
  const categoryName = (key: string) => categoryLabel(key, language);
  const categories = [...new Set(s.products.map(product => product.category))];
  const query = normalizeSearch(q);
  const bagCount = s.cart.reduce((sum, line) => sum + line.qty, 0);
  const nextThemeLabel = theme === "dark"
    ? t("فعال‌کردن حالت روشن", "Switch to light mode")
    : t("فعال‌کردن حالت تاریک", "Switch to dark mode");

  useEffect(() => {
    setPanel(null);
    setFocused(false);
  }, [location.key]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQ(params.get("q") ?? "");
  }, [location.search]);

  function remember(value: string) {
    const cleaned = value.trim();
    if (!cleaned) return;
    change(current => ({
      ...current,
      searches: [
        cleaned,
        ...current.searches.filter(item => normalizeSearch(item) !== normalizeSearch(cleaned))
      ].slice(0, 6)
    }));
  }

  function categoryTerms(key: string) {
    return [normalizeSearch(key), normalizeSearch(categoryLabel(key, "fa"))];
  }

  function searchUrl(value: string) {
    const normalized = normalizeSearch(value);
    if (!normalized) return "/shop";
    const exactCategory = categories.find(key => categoryTerms(key).includes(normalized));
    return exactCategory
      ? shopLink("category", exactCategory)
      : shopLink("q", value.trim());
  }

  const panelTitle = panel === "menu"
    ? t("دسته‌بندی‌ها و بخش‌های نووا", "Explore NOVA")
    : panel === "updates" ? t("اعلان‌ها", "Updates") : t("سبد خرید", "Your bag");

  return (
    <>
      <a className="skip" href="#main" onClick={event => {
        const target = document.getElementById("main");
        if (target) {
          event.preventDefault();
          target.focus();
        }
      }}>
        {t("رفتن به محتوای اصلی", "Skip to content")}
      </a>

      <div className="announce">
        {t(
          "ارسال عادی رایگان برای سفارش‌های واجد شرایط از ۲۰ میلیون تومان پس از تخفیف · فروشگاه آزمایشی",
          "Free standard shipping on eligible orders of 20,000,000 Toman or more after discounts · Demo store"
        )}
      </div>

      <header>
        <div className="wrap header-row">
          <Wordmark />
          <form className="search" role="search"
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setFocused(false);
              }
            }}
            onSubmit={event => {
              event.preventDefault();
              remember(q);
              navigate(searchUrl(q));
              setFocused(false);
            }}>
            <label className="sr" htmlFor="site-search">
              {t("جست‌وجو در فروشگاه", "Search the collection")}
            </label>
            <input
              id="site-search"
              dir="auto"
              placeholder={t("جست‌وجوی کالا، برند و دسته‌بندی", "Search products, brands and collections")}
              autoComplete="off"
              value={q}
              onFocus={() => setFocused(true)}
              onKeyDown={event => {
                if (event.key === "Escape") setFocused(false);
              }}
              onChange={event => {
                setQ(event.target.value);
                setFocused(true);
              }}
            />
            <button type="submit" aria-label={t("جست‌وجو", "Search")}>
              <Search size={19} aria-hidden="true" />
            </button>

            {focused && (
              <div className="suggest" onMouseDown={event => event.preventDefault()}>
                <small>
                  {query ? t("پیشنهادهای جست‌وجو", "Matching results")
                    : t("جست‌وجوهای اخیر و محبوب", "Recent & popular")}
                </small>
                {query ? (
                  <>
                    {s.products.filter(product => match(product, q)).slice(0, 5).map(product => (
                      <Link key={product.id} to={`/p/${encodeURIComponent(product.id)}`} onClick={() => remember(q)}>
                        <bdi>{productText(product, language).name}</bdi>{" "}
                        <small><bdi>{product.brand}</bdi></small>
                      </Link>
                    ))}
                    {categories.filter(key => categoryTerms(key).some(term => term.includes(query))).map(key => (
                      <Link key={key} to={shopLink("category", key)}>
                        {t("دسته‌بندی", "Collection")} · {categoryName(key)}
                      </Link>
                    ))}
                    <Link to={searchUrl(q)} onClick={() => remember(q)}>
                      {t("همهٔ نتایج برای", "All results for")}{" "}
                      {t("«", "“")}<bdi>{q.trim()}</bdi>{t("»", "”")}
                    </Link>
                  </>
                ) : (
                  [...new Set([...s.searches, "Gaming", "Fashion"])].slice(0, 6).map(value => (
                    <Link key={value} to={searchUrl(value)} onClick={() => {
                      setQ(categoryName(value));
                      remember(value);
                    }}>
                      <bdi>{categoryName(value)}</bdi>
                    </Link>
                  ))
                )}
              </div>
            )}
          </form>

          <div className="tools">
            <button type="button" className="nova-pref"
              aria-label={fa ? "Change language to English" : "تغییر زبان به فارسی"}
              onClick={() => setLanguage(fa ? "en" : "fa")}>
              <span lang={fa ? "en" : "fa"}>{fa ? "EN" : "فارسی"}</span>
            </button>

            <button type="button" className="nova-pref" aria-label={nextThemeLabel} title={nextThemeLabel}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark"
                ? <Sun size={18} aria-hidden="true" />
                : <Moon size={18} aria-hidden="true" />}
            </button>

            <Link to="/account" aria-label={t("حساب کاربری", "Account")}>
              <UserRound aria-hidden="true" />
            </Link>
            <Link to="/wishlist" aria-label={t("علاقه‌مندی‌ها", "Wishlist")}>
              <Heart aria-hidden="true" />
            </Link>
            <button type="button" aria-label={t("اعلان‌ها", "Notifications")} onClick={() => setPanel("updates")}>
              <Bell aria-hidden="true" />
            </button>
            <button type="button" aria-label={t("باز کردن سبد خرید", "Open bag")} onClick={() => setPanel("bag")}>
              <ShoppingBag aria-hidden="true" />{bagCount > 0 && <b>{number(bagCount)}</b>}
            </button>
            <button type="button" aria-label={t("باز کردن منو", "Open navigation")} onClick={() => setPanel("menu")}>
              <Menu aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav className="wrap navrow" aria-label={t("منوی اصلی", "Main navigation")}>
          <Link to="/">{t("خانه", "Home")}</Link>
          <Link to="/shop">{t("فروشگاه", "Shop")}</Link>
          <button type="button" onClick={() => setPanel("menu")}>{t("دسته‌بندی‌ها", "Categories")}</button>
          <Link to="/brands">{t("برندها", "Brands")}</Link>
          <Link to={shopLink("tag", "New arrival")}>{t("تازه‌رسیده‌ها", "New arrivals")}</Link>
          <Link to={shopLink("tag", "Best seller")}>{t("پرفروش‌ها", "Best sellers")}</Link>
          <Link to="/deals">{t("پیشنهادهای ویژه", "Deals")}</Link>
          <Link to="/compare">{t("مقایسه", "Compare")} ({number(s.compare.filter(id => s.products.some(p => p.id === id)).length)})</Link>
        </nav>
      </header>

      {panel && (
        <Modal title={panelTitle} close={() => setPanel(null)}>
          {panel === "menu" ? (
            <div className="menu-grid">
              {categories.map(key => {
                const image = s.products.find(product => product.category === key)?.images[0];
                return (
                  <Link key={key} to={shopLink("category", key)}>
                    {image && <img src={photo(image)} alt="" />}
                    <b>{categoryName(key)}</b>
                  </Link>
                );
              })}
              <Link to="/brands">{t("فهرست برندها", "Brand directory")}</Link>
              <Link to="/compare">{t("جدول مقایسه", "Comparison table")}</Link>
              <Link to="/deals">{t("پیشنهادهای ویژه", "Special offers")}</Link>
              <Link to="/admin">{t("پنل مدیریت نووا", "NOVA Admin")}</Link>
            </div>
          ) : panel === "updates" ? (
            <>
              <p dir="auto">{promoLabel(s.promo, language)}</p>
              {s.orders.filter(order => order.alias === s.active).slice(0, 3).map(order => (
                <p key={order.id}>
                  <Check size={15} aria-hidden="true" />
                  {" "}
                  <Link to={`/order/${order.id}`}><bdi>{order.id}</bdi></Link>
                  {" · "}
                  {fa ? statusLabels[order.status] ?? order.status : order.status}
                </p>
              ))}
              {!s.orders.some(order => order.alias === s.active) && (
                <p>{t(
                  "هنوز سفارشی برای پروفایل فعال ثبت نشده است.",
                  "No orders yet for the active profile."
                )}</p>
              )}
            </>
          ) : (
            <>
              {!s.cart.length && (
                <p>{t("سبد خرید شما خالی است. برای انتخاب کالا به فروشگاه بروید.",
                  "Your bag is empty. Explore the collection to get started.")}</p>
              )}
              {s.cart.map(line => {
                const product = s.products.find(item => item.id === line.id);
                const view = product ? productText(product, language) : undefined;
                const option = view?.option(line.variant) ?? line.variant;
                return (
                  <p key={JSON.stringify([line.id, line.variant])}>
                    <bdi>{view?.name ?? t("کالای حذف‌شده", "Removed product")}</bdi>
                    {option && <>{" · "}<bdi>{option}</bdi></>}
                    {" × "}{number(line.qty)}
                  </p>
                );
              })}
              {s.cart.length > 0 && (
                <>
                  <p>
                    <b>{t("جمع مبلغ کالاها", "Subtotal")}: <bdi>{money(totals(s).subtotal)}</bdi></b>
                  </p>
                  <Link className="btn primary" to="/cart">{t("مشاهدهٔ سبد خرید", "Open shopping bag")}</Link>
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
