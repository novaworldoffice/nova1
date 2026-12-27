import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, SlidersHorizontal, ZoomIn } from "lucide-react";
import { Card, match, Modal, Shelf, shopLink } from "./ui";
import { useMarket } from "./store";
import { usePreferences } from "./preferences";
import { categoryLabel, photo, productText, promoLabel, tagLabel, type Product } from "./types";

function useCopy() {
  const { language, number, money } = usePreferences();
  const fa = language === "fa";
  const t = (persian: string, english: string) => fa ? persian : english;
  const score = (value: number) => new Intl.NumberFormat(fa ? "fa-IR" : "en-US", {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  }).format(value);

  return {
    language, number, money, t, score,
    category: (key: string) => categoryLabel(key, language),
    tag: (key: string) => tagLabel(key, language),
    count: (n: number) => t(`${number(n)} کالا`, `${number(n)} ${n === 1 ? "product" : "products"}`),
    Arrow: fa ? ArrowLeft : ArrowRight
  };
}

const specLabels = new Map([
  ["sku", "شناسهٔ کالا"],
  ["weight", "وزن"],
  ["collection", "دسته‌بندی"],
  ["platform", "پلتفرم"],
  ["genre", "سبک"],
  ["delivery", "نوع تحویل"]
]);

const specValues = new Map([
  ["PC", "رایانه"],
  ["Puzzle", "معمایی"],
  ["Action", "اکشن"],
  ["Simulation", "شبیه‌سازی"],
  ["Adventure", "ماجراجویی"],
  ["Digital demo", "نسخهٔ دیجیتال آزمایشی"]
]);

function displaySpec(p: Product, key: string, value: string, language: "fa" | "en") {
  const translated = productText(p, language).spec(key, value);
  if (language === "en") return translated;

  const normalizedKey = key.trim().toLowerCase();
  let labelValue = translated.value;
  if (labelValue === value) {
    if (normalizedKey === "collection") {
      labelValue = categoryLabel(value, language);
    } else if (normalizedKey === "weight") {
      const weight = /^(\d+(?:\.\d+)?)\s*kg$/i.exec(value);
      if (weight) labelValue = `${new Intl.NumberFormat("fa-IR").format(Number(weight[1]))} کیلوگرم`;
    } else if (["platform", "genre", "delivery"].includes(normalizedKey)) {
      labelValue = specValues.get(value) ?? value;
    }
  }

  return { label: specLabels.get(normalizedKey) ?? translated.label, value: labelValue };
}

export function Home() {
  const { s } = useMarket();
  const { language, t, number, category, Arrow } = useCopy();
  const categories = [...new Set(s.products.map(p => p.category))];
  const hero = s.products.find(p => p.category === "Electronics") ?? s.products[0];
  const brands = [...new Set(s.products.map(p => p.brand))].sort((a, b) => a.localeCompare(b)).slice(0, 7);
  const last = s.products.find(p => p.id === s.recent[0]);

  return (
    <>
      <section className="hero">
        <div>
          <span className="kicker">{t("منتخب نووا / شمارهٔ ۰۱", "NOVA FIELD SELECTION / VOL. 01")}</span>
          <h1>{t("انتخابی بهتر", "A better edit")}<br />{t("برای زندگی روزمره", "of the everyday.")}</h1>
          <p>{t("فناوری، پوشاک و وسایل کاربردی؛ انتخاب‌هایی برای زندگی روزمره.",
            "Considered technology, personal style and objects worth making room for.")}</p>
          <div className="row">
            <Link className="btn light" to="/shop">
              {t("مشاهدهٔ محصولات مجموعه", "Shop the collection")} <Arrow size={16} aria-hidden="true" />
            </Link>
            <Link className="hero-link" to="/deals">{t("دیدن پیشنهادهای ویژه", "Explore offers")}</Link>
          </div>
        </div>
        {hero?.images[0] && (
          <Link className="hero-art" to={`/p/${encodeURIComponent(hero.id)}`}>
            <img fetchPriority="high" src={photo(hero.images[0])} alt={productText(hero, language).name} />
            <span>{t("منتخب", "Selection")} {number(1)} / <bdi>{hero.brand}</bdi></span>
          </Link>
        )}
      </section>

      <section className="section">
        <small className="kicker">{t("راهنمای فروشگاه", "THE DIRECTORY")}</small>
        <h2>{t("خرید بر اساس دسته‌بندی", "Shop by collection")}</h2>
        <div className="categories">
          {categories.map(key => {
            const image = s.products.find(p => p.category === key)?.images[0];
            return (
              <Link key={key} to={shopLink("category", key)}>
                {image && <img src={photo(image)} alt="" loading="lazy" />}
                <b>{category(key)}</b>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="nova-trending">
        <Shelf
          title={t("محبوب این روزها", "Trending now")}
          intro={t("منتخب این روزهای نووا.", "The current studio selection.")}
          products={s.products.filter((_, i) => i % 3 === 0)}
        />
      </div>

      <div className="promo">
        <div>
          <small>{t("ویژهٔ اعضا / پیشنهاد آزمایشی", "MEMBER EDIT / PORTFOLIO OFFER")}</small>
          <h2 dir="auto">{promoLabel(s.promo, language)}</h2>
        </div>
        <Link className="btn light" to="/deals">
          {t("مشاهدهٔ تخفیف‌ها", "Browse deals")} <Arrow size={16} aria-hidden="true" />
        </Link>
      </div>

      <Shelf title={t("پرفروش‌ها", "Best sellers")}
        intro={t("کالاهای پرفروش فروشگاه آزمایشی.", "Highlights from the demo catalog.")}
        products={s.products.filter(p => p.tag === "Best seller")} to={shopLink("tag", "Best seller")} />
      <Shelf title={t("تازه‌رسیده‌ها", "New arrivals")}
        intro={t("تازه‌ترین کالاهای مجموعهٔ نووا.", "New additions to the NOVA edit.")}
        products={s.products.filter(p => p.tag === "New arrival")} to={shopLink("tag", "New arrival")} />

      <section className="section panel">
        <h2>{t("فهرست برندها", "Brand index")}</h2>
        <div className="row">
          {brands.map(brand => (
            <Link className="pill" key={brand} to={shopLink("brand", brand)}><bdi>{brand}</bdi></Link>
          ))}
          <Link to="/brands">{t("همهٔ برندها", "All brands")}</Link>
        </div>
      </section>

      <Shelf title={t("پیشنهاد برای شما", "Recommended for you")}
        intro={last
          ? t("از دسته‌بندی آخرین کالایی که دیدید.", "Based on the collection you last visited.")
          : t("برای شروع، کالاهای منتخب نووا را ببینید.", "Start with these editor selections.")}
        products={s.products.filter(p => last
          ? p.category === last.category && p.id !== last.id
          : p.tag === "Editor's pick")}
        to={last ? shopLink("category", last.category) : shopLink("tag", "Editor's pick")} />

      <section className="quote">
        <small>{t("دیدگاه نمونهٔ خریدار", "ILLUSTRATIVE CUSTOMER NOTE")}</small>
        <blockquote>{t(
          "«اینکه پیش از افزودن کالا به سبد خرید می‌توانستم جزئیات را مقایسه کنم، انتخاب را آسان‌تر کرد.»",
          "“Being able to compare the details before opening my bag made the choice easier.”"
        )}</blockquote>
        <span>{t("الکس · خریدار آزمایشی", "Alex · demo shopper")}</span>
      </section>
    </>
  );
}

const filterKeys = ["category", "brand", "tag", "q", "max", "rating", "stock", "variant", "sort"] as const;
type FilterKey = (typeof filterKeys)[number];

export function Shop({ deals = false }: { deals?: boolean }) {
  const { s } = useMarket();
  const { language, t, number, category, tag, count } = useCopy();
  const [params, setParams] = useSearchParams();
  const [drawer, open] = useState(false);
  const [list, setList] = useState(false);
  const [limit, setLimit] = useState(12);
  const location = useLocation();

  useEffect(() => {
    setLimit(12);
    open(false);
  }, [location.pathname, location.search]);

  const v = (key: FilterKey) => params.get(key) ?? "";

  function put(key: FilterKey, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setLimit(12);
  }

  function clear() {
    setParams({}, { replace: true });
    setLimit(12);
  }

  const labels: Record<FilterKey, string> = {
    category: t("دسته‌بندی", "Collection"),
    brand: t("برند", "Brand"),
    tag: t("برچسب", "Tag"),
    q: t("جست‌وجو", "Search"),
    max: t("حداکثر قیمت (تومان)", "Maximum price (Toman)"),
    rating: t("حداقل امتیاز", "Minimum rating"),
    stock: t("موجودی", "Availability"),
    variant: t("گزینهٔ کالا", "Product option"),
    sort: t("مرتب‌سازی", "Sort")
  };

  const sorts = new Map([
    ["", t("منتخب‌ها", "Featured")],
    ["low", t("قیمت: از کم به زیاد", "Price: low first")],
    ["high", t("قیمت: از زیاد به کم", "Price: high first")],
    ["rating", t("بیشترین امتیاز", "Top rated")]
  ]);

  const maxPrice = Number(v("max"));
  const minRating = Number(v("rating"));
  const base = s.products.filter(p => !deals || p.was > p.price);
  const candidates = base.filter(p => !v("category") || p.category === v("category"));
  const filtered = candidates.filter(p =>
    (!v("brand") || p.brand === v("brand")) &&
    (!v("tag") || p.tag === v("tag")) &&
    (!v("q") || match(p, v("q"))) &&
    (!v("max") || !Number.isFinite(maxPrice) || maxPrice < 0 || p.price <= maxPrice) &&
    (!v("rating") || !Number.isFinite(minRating) || p.rating >= minRating) &&
    (v("stock") !== "1" || p.stock > 0) &&
    (!v("variant") || p.variants.includes(v("variant")))
  );

  if (v("sort") === "low") filtered.sort((a, b) => a.price - b.price);
  if (v("sort") === "high") filtered.sort((a, b) => b.price - a.price);
  if (v("sort") === "rating") filtered.sort((a, b) => b.rating - a.rating);

  const variantLabels = new Map<string, string>();
  for (const p of candidates) {
    const view = productText(p, language);
    for (const key of p.variants) {
      const label = view.option(key);
      if (!variantLabels.has(key) || variantLabels.get(key) === key) variantLabels.set(key, label);
    }
  }

  function display(key: FilterKey, value: string) {
    switch (key) {
      case "category": return category(value);
      case "tag": return tag(value);
      case "variant": return variantLabels.get(value) ?? value;
      case "stock": return t("فقط کالاهای موجود", "In stock only");
      case "sort": return sorts.get(value) ?? value;
      case "rating":
      case "max": return Number.isFinite(Number(value)) ? number(Number(value)) : value;
      default: return value;
    }
  }

  function filterSelect(key: FilterKey, options: string[]) {
    const current = v(key);
    const values = current && !options.includes(current) ? [current, ...options] : options;
    return (
      <label>
        {labels[key]}
        <select value={current} onChange={e => put(key, e.target.value)}>
          <option value="">{t("همه", "All")}</option>
          {values.map(value => <option key={value} value={value}>{display(key, value)}</option>)}
        </select>
      </label>
    );
  }

  const controls = (
    <>
      {filterSelect("category", [...new Set(base.map(p => p.category))])}
      {filterSelect("brand", [...new Set(base.map(p => p.brand))].sort())}
      {filterSelect("tag", [...new Set(base.map(p => p.tag))])}
      {filterSelect("variant", [...variantLabels.keys()])}
      <label>{labels.max}
        <input type="number" min="0" step="0.01" value={v("max")} onChange={e => put("max", e.target.value)} />
      </label>
      {filterSelect("rating", ["3", "4", "4.5"])}
      <label className="check">
        <input type="checkbox" checked={Boolean(v("stock"))} onChange={e => put("stock", e.target.checked ? "1" : "")} />
        {t("فقط کالاهای موجود", "In stock only")}
      </label>
      <button type="button" onClick={clear}>{t("پاک‌کردن همهٔ فیلترها", "Clear all filters")}</button>
    </>
  );

  const activeCategory = category(v("category"));

  return (
    <>
      <p className="crumb">
        <Link to="/">{t("خانه", "Home")}</Link>{" / "}
        <Link to="/shop">{t("فروشگاه", "Shop")}</Link>{" / "}
        {activeCategory || t("همهٔ دسته‌بندی‌ها", "All collections")}
      </p>
      <h1>{deals
        ? t("پیشنهادهای ویژه", "Special offers")
        : activeCategory || v("brand") || (v("tag") ? tag(v("tag")) : "") ||
          t("همهٔ محصولات", "The collection")}</h1>
      <p className="muted">
        {v("q") ? (
          <>{t("نتایج جست‌وجو برای", "Search results for")}{" "}{t("«", "“")}<bdi>{v("q")}</bdi>{t("»", "”")}</>
        ) : t("جزئیات کالاها را مقایسه کنید و مناسب‌ترین گزینه را انتخاب کنید.",
          "Compare the details. Choose what fits your everyday.")}
      </p>

      <div className="listing">
        <aside className="filters desktop"><h2>{t("فیلتر محصولات", "Refine")}</h2>{controls}</aside>
        <section>
          <div className="row between">
            <b>{count(filtered.length)}</b>
            <div className="row">
              <button type="button" className="mobile-filter" onClick={() => open(true)}>
                <SlidersHorizontal size={16} aria-hidden="true" /> {t("فیلترها", "Filters")}
              </button>
              <select aria-label={t("مرتب‌سازی محصولات", "Sort products")}
                value={sorts.has(v("sort")) ? v("sort") : ""}
                onChange={e => put("sort", e.target.value)}>
                {[...sorts].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button type="button" aria-pressed={list} onClick={() => setList(value => !value)}>
                {list ? t("نمای شبکه‌ای", "Grid") : t("نمای فهرستی", "List")}
              </button>
            </div>
          </div>

          <div className="chips">
            {filterKeys.filter(key => v(key)).map(key => (
              <button type="button" key={key} onClick={() => put(key, "")}
                aria-label={t(`حذف فیلتر ${labels[key]}`, `Remove ${labels[key]} filter`)}>
                {labels[key]}: <bdi>{display(key, v(key))}</bdi> <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>

          <div className={list ? "list" : "grid"}>{filtered.slice(0, limit).map(p => <Card key={p.id} p={p} />)}</div>
          {!filtered.length && (
            <div className="panel">
              <h2>{t("کالایی پیدا نشد.", "No matches this time.")}</h2>
              <p>{t("عبارت دیگری را جست‌وجو کنید یا یکی از فیلترها را بردارید.", "Try a broader search or remove a filter.")}</p>
              <button type="button" onClick={clear}>{t("پاک‌کردن جست‌وجو و فیلترها", "Reset search")}</button>
            </div>
          )}
          {filtered.length > limit && (
            <button type="button" className="load" onClick={() => setLimit(n => n + 12)}>
              {t("نمایش محصولات بیشتر", "Load more products")}
            </button>
          )}
        </section>
      </div>

      {drawer && (
        <Modal title={t("فیلتر محصولات", "Filter products")} close={() => open(false)}>
          <div className="filters">
            {controls}
            <button type="button" className="primary" onClick={() => open(false)}>
              {t("نمایش", "Show")} {count(filtered.length)}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Detail() {
  const { id } = useParams();
  const { s } = useMarket();
  const product = s.products.find(p => p.id === id);
  return product ? <ProductDetail key={product.id} p={product} /> : <Missing />;
}

function ProductDetail({ p }: { p: Product }) {
  const { s, change, add, toggle, notify } = useMarket();
  const { language, t, number, money, score } = useCopy();
  const navigate = useNavigate();
  const id = p.id;
  const view = productText(p, language);

  const [imageIndex, setImageIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [quantity, setQuantity] = useState("1");
  const [selected, setSelected] = useState(p.variants[0] ?? "");
  const [reviewError, setReviewError] = useState(false);

  useEffect(() => {
    change(state => ({
      ...state,
      recent: [id, ...state.recent.filter(item => item !== id)].slice(0, 12)
    }));
  }, [change, id]);

  const image = p.images[imageIndex] ?? p.images[0];
  const variant = p.variants.includes(selected) ? selected : p.variants[0] ?? "";
  const qty = Number(quantity);
  const inBag = s.cart.filter(line => line.id === id)
    .reduce((sum, line) => sum + line.qty, 0);
  const remaining = Math.max(0, p.stock - inBag);
  const canBuy = Number.isInteger(qty) && qty >= 1 && qty <= remaining;
  const related = s.products.filter(item => item.category === p.category && item.id !== id);
  const partner = related.find(item => item.stock > 0);
  const partnerView = partner ? productText(partner, language) : undefined;
  const recent = s.recent.filter(item => item !== id)
    .flatMap(item => s.products.filter(product => product.id === item));

  return (
    <>
      <p className="crumb">
        <Link to="/">{t("خانه", "Home")}</Link>{" / "}
        <Link to={shopLink("category", p.category)}>{view.category}</Link>{" / "}
        <bdi>{view.name}</bdi>
      </p>

      <section className="pdp">
        <div>
          {image && (
            <button type="button" className="gallery" onClick={() => setZoom(true)}
              aria-label={t("بزرگ‌نمایی تصویر کالا", "Enlarge product image")}>
              <img src={photo(image)} alt={view.name} /><ZoomIn aria-hidden="true" />
            </button>
          )}
          <div className="thumbs">
            {p.images.map((src, i) => (
              <button type="button" key={`${i}-${src}`}
                aria-label={t(`مشاهدهٔ تصویر ${number(i + 1)}`, `View image ${number(i + 1)}`)}
                aria-pressed={i === imageIndex} onClick={() => setImageIndex(i)}>
                <img src={photo(src)} alt="" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <small className="kicker"><bdi>{p.brand}</bdi> / {view.tag}</small>
          <h1><bdi>{view.name}</bdi></h1>
          <p><bdi>{score(p.rating)} / {number(5)}</bdi>{" · "}
            {number(p.count)} {t("دیدگاه نمونه", p.count === 1 ? "sample review" : "sample reviews")}
          </p>
          <div className="price big">
            <b><bdi>{money(p.price)}</bdi></b>
            {p.was > p.price && <del><bdi>{money(p.was)}</bdi></del>}
          </div>
          <p dir="auto">{view.description}</p>
          <p className="stock">
            {p.stock > 0 ? t(`${number(p.stock)} عدد در موجودی آزمایشی`, `${number(p.stock)} available in demo inventory`)
              : t("ناموجود", "Sold out")}
            {inBag > 0 && t(
              ` · ${number(inBag)} عدد در سبد خرید شماست`,
              ` · ${number(inBag)} already in your bag`
            )}
            {p.stock > 0 && remaining === 0 && t(
              " · همهٔ موجودی در سبد خرید شماست",
              " · All available stock is already in your bag"
            )}
          </p>

          <div className="row">
            {p.variants.length > 0 && (
              <label>{t("گزینهٔ کالا", "Option")}
                <select value={variant} onChange={e => setSelected(e.target.value)}>
                  {p.variants.map(value => <option key={value} value={value}>{view.option(value)}</option>)}
                </select>
              </label>
            )}
            <label>{t("تعداد", "Quantity")}
              <input type="number" min="1" max={Math.max(1, p.stock)} step="1" value={quantity}
                disabled={p.stock <= 0} onChange={e => setQuantity(e.target.value)} />
            </label>
          </div>

          <div className="row purchase">
            <button type="button" className="primary" disabled={!canBuy} onClick={() => add(p, variant, qty)}>
              {t("افزودن به سبد خرید", "Add to bag")}
            </button>
            <button type="button" disabled={!canBuy} onClick={() => {
              if (add(p, variant, qty)) navigate("/checkout");
            }}>{t("خرید فوری", "Buy now")}</button>
            <button type="button" aria-pressed={s.wish.includes(id)} onClick={() => toggle("wish", id)}>
              {t("علاقه‌مندی‌ها", "Wishlist")}
            </button>
          </div>

          <small>{t(
            "هزینهٔ ارسال عادی ۴۹۰ هزار تومان است. از ۲۰ میلیون تومان به بالا پس از تخفیف، ارسال عادی رایگان است. محصولات دیجیتال هزینهٔ ارسال ندارند.",
            "Standard shipping 490,000 Toman; free from 20,000,000 Toman after discounts. Digital delivery is free."
          )}</small>
        </div>
      </section>

      <div className="two section">
        <section className="panel">
          <h2>{t("مشخصات کالا", "Specifications")}</h2>
          {Object.entries(p.specs).map(([key, value]) => {
            const spec = displaySpec(p, key, value, language);
            return <div className="fact" key={key}><b>{spec.label}</b><bdi>{spec.value}</bdi></div>;
          })}
        </section>
        <section className="panel">
          <h2>{t("پرسش و پاسخ", "Questions & answers")}</h2>
          <details>
            <summary>{t("آیا کالا واقعاً ارسال می‌شود؟", "Will an item actually be shipped?")}</summary>
            <p>{t("نه. نووا یک فروشگاه آزمایشی است و ثبت سفارش فقط یک سفارش نمونه در همین مرورگر ایجاد می‌کند.",
              "No. NOVA is a portfolio store. Checkout creates a local demonstration order.")}</p>
          </details>
          <details>
            <summary>{t("کدام گزینه در سبد خرید ثبت می‌شود؟", "Which option will appear in my bag?")}</summary>
            <p>{t("گزینه‌ای که در بالا انتخاب می‌کنید در سبد خرید و رسید سفارش ثبت می‌شود.",
              "The option selected above is saved on each bag line and in the order receipt.")}</p>
          </details>
          {partner && partnerView && (
            <>
              <h3>{t("پیشنهاد در کنار این کالا:", "Pair it with")} <bdi>{partnerView.name}</bdi></h3>
              <p><bdi>{money(partner.price)}</bdi>
                {partner.variants[0] && <>{" · "}<bdi>{partnerView.option(partner.variants[0])}</bdi></>}
              </p>
              <button type="button" onClick={() => add(partner)}>{t("افزودن کالای پیشنهادی", "Add companion item")}</button>
            </>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>{t("دیدگاه‌های خریداران", "Customer reviews")}</h2>
        <small>{t("دیدگاه‌های نمونهٔ کاتالوگ و دیدگاه‌های ثبت‌شده در همین مرورگر.",
          "Catalog samples and reviews written on this browser.")}</small>
        <div className="two">
          <div>
            {[5, 4, 3, 2, 1].map(n => {
              const count = p.reviews.filter(review => review.stars === n).length;
              const label = t(`${number(n)} ستاره`, `${number(n)} ${n === 1 ? "star" : "stars"}`);
              return (
                <div className="fact" key={n}>
                  {label}
                  <meter min={0} max={Math.max(1, p.reviews.length)} value={count} aria-label={label} />
                  {number(count)}
                </div>
              );
            })}
          </div>

          <form noValidate onSubmit={event => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const text = String(data.get("text") ?? "").trim();
            if (text.length < 3 || text.length > 500) {
              setReviewError(true);
              return;
            }
            const review = { name: s.active || "Demo shopper", text, stars: Number(data.get("stars")) };
            change(state => ({
              ...state,
              products: state.products.map(item => {
                if (item.id !== id) return item;
                const reviews = [review, ...item.reviews];
                const count = item.count + 1;
                return { ...item, reviews, count,
                  rating: (item.rating * item.count + review.stars) / count };
              })
            }));
            setReviewError(false);
            form.reset();
            notify(t("دیدگاه در همین مرورگر ذخیره شد.", "Review saved on this browser."));
          }}>
            <label>{t("امتیاز شما", "Your rating")}
              <select name="stars" defaultValue="5">
                {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{number(n)}</option>)}
              </select>
            </label>
            <label>{t("دیدگاه شما", "Your review")}
              <textarea name="text" dir="auto" required minLength={3} maxLength={500}
                aria-invalid={reviewError || undefined}
                aria-describedby={reviewError ? "product-review-error" : undefined}
                onChange={() => setReviewError(false)} />
            </label>
            {reviewError && <p id="product-review-error" role="alert">
              {t("دیدگاه باید بین ۳ تا ۵۰۰ نویسه باشد.", "Enter a review between 3 and 500 characters.")}
            </p>}
            <button type="submit">{t("ثبت دیدگاه آزمایشی", "Publish demo review")}</button>
          </form>
        </div>

        {p.reviews.slice(0, 4).map((review, i) => {
          const display = view.review(review);
          return <p key={i}>
            <b><bdi>{display.name}</bdi>{" · "}<bdi>{number(display.stars)}/{number(5)}</bdi></b>
            <br /><bdi>{display.text}</bdi>
          </p>;
        })}
      </section>

      <Shelf title={t("محصولات مرتبط", "Related products")}
        intro={t("کالاهای دیگر از همین دسته‌بندی.", "From the same collection.")} products={related} />
      <Shelf title={t("آخرین بازدیدهای شما", "Recently viewed")}
        intro={t("کالاهایی که در این دستگاه دیده‌اید.", "Your browsing history on this device.")} products={recent} />

      {zoom && image && <Modal title={view.name} close={() => setZoom(false)}>
        <img className="zoom-img" src={photo(image)} alt={view.name} />
      </Modal>}
    </>
  );
}

export function Saved({ compare = false }: { compare?: boolean }) {
  const { s, toggle } = useMarket();
  const { language, t, number, money, score, Arrow } = useCopy();
  const items = (compare ? s.compare : s.wish)
    .flatMap(id => s.products.filter(p => p.id === id));
  const specKeys = [...new Set(items.flatMap(p => Object.keys(p.specs)))];

  const fields: { key: string; label: string; value: (p: Product) => string }[] = [
    { key: "price", label: t("قیمت", "Price"), value: p => money(p.price) },
    { key: "brand", label: t("برند", "Brand"), value: p => p.brand },
    { key: "rating", label: t("امتیاز", "Rating"), value: p => score(p.rating) },
    { key: "stock", label: t("موجودی", "Availability"),
      value: p => p.stock > 0 ? t(`${number(p.stock)} عدد`, `${number(p.stock)} available`) : t("ناموجود", "Sold out") },
    { key: "options", label: t("گزینه‌ها", "Options"),
      value: p => p.variants.map(productText(p, language).option).join(t("، ", ", ")) || "—" },
    ...specKeys.map(key => {
      const sample = items.find(p => Object.hasOwn(p.specs, key));
      return {
        key: `spec:${key}`,
        label: sample ? displaySpec(sample, key, sample.specs[key], language).label : key,
        value: (p: Product) => Object.hasOwn(p.specs, key)
          ? displaySpec(p, key, p.specs[key], language).value || "—" : "—"
      };
    })
  ];

  return (
    <>
      <h1>{compare ? t("مقایسهٔ محصولات", "Product comparison") : t("علاقه‌مندی‌های شما", "Your wishlist")}</h1>
      {!items.length ? (
        <div className="panel">
          <p>{compare
            ? t("با آیکون مقایسه روی کارت کالاها می‌توانید حداکثر چهار کالا انتخاب کنید.",
              "Use the comparison icon on product cards to select up to four items.")
            : t("برای ذخیرهٔ کالا، آیکون قلب روی کارت آن را بزنید.", "Save a product using its heart icon.")}</p>
          <Link className="text-link" to="/shop">
            {t("رفتن به فروشگاه", "Explore the shop")} <Arrow size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : !compare ? (
        <div className="grid">{items.map(p => <Card key={p.id} p={p} />)}</div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead><tr>
              <th scope="col">{t("ویژگی", "Compare")}</th>
              {items.map(p => {
                const { name } = productText(p, language);
                return (
                  <th scope="col" key={p.id}>
                    {p.images[0] && <img className="mini" src={photo(p.images[0])} alt="" />}
                    <Link to={`/p/${encodeURIComponent(p.id)}`}><bdi>{name}</bdi></Link>
                    <button type="button" aria-label={t(`حذف ${name} از مقایسه`, `Remove ${name} from comparison`)}
                      onClick={() => toggle("compare", p.id)}>{t("حذف", "Remove")}</button>
                  </th>
                );
              })}
            </tr></thead>
            <tbody>
              {fields.map(field => {
                const values = items.map(field.value);
                return (
                  <tr key={field.key} className={new Set(values).size > 1 ? "difference" : ""}>
                    <th scope="row">{field.label}</th>
                    {values.map((value, i) => <td key={items[i].id}><bdi>{value}</bdi></td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function Missing() {
  const { t } = useCopy();
  return (
    <section className="panel">
      <small>{t("۴۰۴ / نووا", "404 / NOVA")}</small>
      <h1>{t("این صفحه پیدا نشد.", "That page isn’t in the collection.")}</h1>
      <Link className="btn primary" to="/shop">{t("بازگشت به فروشگاه", "Return to the shop")}</Link>
    </section>
  );
}
