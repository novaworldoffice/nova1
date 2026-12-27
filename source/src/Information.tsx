import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleHelp
} from "lucide-react";
import { useMarket } from "./store";
import { Missing } from "./Storefront";
import { shopLink } from "./ui";
import { usePreferences } from "./preferences";
import { informationFa } from "./information.fa";

type InfoSection = {
  heading: string;
  text: string;
};

type InfoPage = {
  title: string;
  eyebrow: string;
  intro: string;
  sections: InfoSection[];
};

const pages: Record<string, InfoPage> = {
  about: {
    title: "About NOVA",
    eyebrow: "THE STUDIO",
    intro: "A New Way to Shop.",
    sections: [
      {
        heading: "A marketplace with a point of view",
        text: "NOVA brings technology, gaming, personal style and everyday objects into one catalog. Start with a collection, compare the details that matter, and carry the same selection through to checkout."
      },
      {
        heading: "One connected shopping journey",
        text: "Product options, bag quantities, discounts and order receipts share one data model. When an order is placed, its prices are recorded so that later catalog changes do not rewrite the receipt."
      },
      {
        heading: "A working portfolio project",
        text: "This is an interactive demonstration, not an operating retailer. Inventory, customer profiles and orders are local to the browser you are using."
      }
    ]
  },

  contact: {
    title: "Contact",
    eyebrow: "PROJECT INQUIRIES",
    intro: "Interested in a storefront like this one?",
    sections: [
      {
        heading: "Contact the project owner",
        text: "Use the Ponisha, Upwork or portfolio profile that linked you here. Include the platform you want to sell on, the approximate number of products and the checkout methods you need."
      },
      {
        heading: "Report a demo issue",
        text: "Include the page address, browser, device size and the steps that reproduce the issue. Use a screenshot with invented customer information rather than personal details."
      }
    ]
  },

  help: {
    title: "Help center",
    eyebrow: "SHOPPING SUPPORT",
    intro: "Find the next step in your shopping journey.",
    sections: [
      {
        heading: "Finding an item",
        text: "Search by product name, brand, collection or description. In the shop, combine price, rating, product option and availability filters."
      },
      {
        heading: "Managing your bag",
        text: "Open the bag to change quantities, remove an item or save it for later. Apply NOVA10 to see the merchandise discount before choosing a shipping method."
      },
      {
        heading: "Following an order",
        text: "Open Account → Orders and select a receipt. To test tracking, change the order status in NOVA Admin and return to the same receipt."
      }
    ]
  },

  shipping: {
    title: "Shipping policy",
    eyebrow: "DELIVERY NOTES",
    intro: "See how delivery affects the final total.",
    sections: [
      {
        heading: "Standard delivery",
        text: "For a bag containing physical products, standard delivery costs 490,000 Toman below 20,000,000 Toman after discounts. At 20,000,000 Toman or more after discounts, standard delivery is free."
      },
      {
        heading: "Express delivery",
        text: "Express delivery costs 890,000 Toman for a physical or mixed bag. The checkout summary updates when you select the shipping method."
      },
      {
        heading: "Digital products",
        text: "A digital-only bag has no shipping charge. No game key, download license or physical parcel is issued by this portfolio project."
      }
    ]
  },

  returns: {
    title: "Returns & refunds",
    eyebrow: "ORDER SUPPORT",
    intro: "Understand the refund state in the demonstration.",
    sections: [
      {
        heading: "Change an order to refunded",
        text: "Open NOVA Admin → Orders, locate the order number and choose Refunded. The receipt shows the new status and the order is excluded from demo revenue."
      },
      {
        heading: "What a refund does not do",
        text: "There is no financial transfer. Marking an order as refunded does not automatically restock the item. Inventory can be managed separately in the product editor."
      }
    ]
  },

  warranty: {
    title: "Warranty information",
    eyebrow: "PRODUCT SUPPORT",
    intro: "Catalog information is provided for the demonstration.",
    sections: [
      {
        heading: "No commercial warranty",
        text: "The products are examples for a portfolio storefront. NOVA does not issue warranty registration, purchase protection or manufacturer coverage."
      },
      {
        heading: "Before a real purchase",
        text: "For an actual transaction, verify the exact model, seller, return window and manufacturer warranty with the retailer supplying the item."
      }
    ]
  },

  privacy: {
    title: "Privacy policy",
    eyebrow: "YOUR DATA",
    intro: "Your browser is the workspace for this demo.",
    sections: [
      {
        heading: "What is saved",
        text: "The app stores bag items, saved products, recent searches, recently viewed products, demo profiles, sample addresses, orders and admin changes in local storage."
      },
      {
        heading: "Use invented details",
        text: "Demo profiles do not authenticate a person. Anyone using the same browser profile can inspect or change the local records. Do not enter real addresses, passwords or payment information."
      },
      {
        heading: "External services",
        text: "The published catalog normally serves its prepared photos from the site itself. Images added by an administrator using an external URL are requested from that image host. The site host may also maintain its own access logs."
      },
      {
        heading: "Resetting the demo",
        text: "Clearing this site's browser storage removes the saved demonstration state. On your next visit, the sample catalog and sample orders are restored."
      }
    ]
  },

  terms: {
    title: "Terms & conditions",
    eyebrow: "DEMO TERMS",
    intro: "NOVA is an interactive portfolio demonstration.",
    sections: [
      {
        heading: "No contract of sale",
        text: "Prices, availability, ratings and discounts are sample data. Completing checkout creates a browser-local receipt, not a payment obligation, commercial order or delivery request."
      },
      {
        heading: "Public administration workspace",
        text: "NOVA Admin is intentionally available to portfolio visitors. Product edits and order updates affect only the current browser's demo state."
      },
      {
        heading: "Product names and imagery",
        text: "Third-party product names and imagery identify catalog examples. Their inclusion does not imply endorsement, partnership or an offer to sell."
      }
    ]
  }
};

const faqs = [
  {
    q: "Can I place a real order?",
    a: "No. Checkout is explicitly simulated. You can complete every step without entering a card number or sending money."
  },
  {
    q: "Why did shipping change after applying a coupon?",
    a: "The free standard shipping threshold is calculated after merchandise discounts. A physical order can fall below 20,000,000 Toman after NOVA10 is applied."
  },
  {
    q: "Can I compare products from different brands?",
    a: "Yes. Use the comparison icon on product cards, then open Compare. Select up to four products. Differences are highlighted in the comparison table."
  },
  {
    q: "Will my bag appear on another device?",
    a: "No. This version uses browser-local persistence, not a shared customer database. A different browser starts with a separate demo."
  },
  {
    q: "How do I test the admin side?",
    a: "Open NOVA Admin from the footer. Create or edit a product, visit the shop, and inspect the result. Orders placed through checkout also appear in the local admin workspace."
  },
  {
    q: "Does signing into a demo profile require a password?",
    a: "No. Select an existing sample profile or create a nickname. This is a profile switcher, not secure authentication."
  }
];

const articles = [
  {
    id: "compare-before-buying",
    category: "Buying guides",
    title: "Compare the constraint, not just the price",
    summary: "A practical way to compare products when the specifications look similar.",
    readTime: "2 min read",
    sections: [
      {
        heading: "Start with the requirement you cannot change",
        text: "A low price is only useful if the item fits its purpose. For a device, start with platform compatibility. For clothing, start with the sizes actually available. For a home accessory, consider the space it will occupy."
      },
      {
        heading: "Put the candidates side by side",
        text: "Choose the comparison icon on two product cards, then open Compare. Read the highlighted rows first: these are the fields where your selections differ."
      },
      {
        heading: "Use price as the final filter",
        text: "Once two items satisfy your non-negotiable requirements, compare the current price and total cost at checkout. A cheaper item is not automatically the cheaper delivered order."
      }
    ]
  },
  {
    id: "build-a-better-bag",
    category: "Studio notes",
    title: "What changes the total in your bag?",
    summary: "Merchandise, discounts and delivery are three separate decisions.",
    readTime: "2 min read",
    sections: [
      {
        heading: "Read the subtotal first",
        text: "The subtotal is the sum of current unit prices multiplied by their quantities. A crossed-out previous price is not another discount applied at checkout."
      },
      {
        heading: "Apply the offer before checking delivery",
        text: "NOVA10 takes ten percent off merchandise. For example, an 18,000,000 Toman physical bag becomes 16,200,000 Toman before delivery. With standard delivery, the final amount is 16,690,000 Toman."
      },
      {
        heading: "Keep the receipt",
        text: "When you place a demo order, NOVA records the item names, selected options, quantities and unit prices. Each receipt remains an independent record even if the catalog changes later."
      }
    ]
  },
  {
    id: "digital-or-physical",
    category: "Buying guides",
    title: "Digital and physical items in one bag",
    summary: "How to read delivery options when you mix collections.",
    readTime: "1 min read",
    sections: [
      {
        heading: "Digital-only orders",
        text: "A games-only bag has no shipping charge. The demonstration records the digital option, but it does not issue a license or download key."
      },
      {
        heading: "Mixed orders",
        text: "If you add a physical item alongside a digital item, the bag becomes eligible for physical shipping methods. Compare standard and express before confirming the order."
      }
    ]
  }
];

const faqsFa = [
  {
    q: "می‌توانم سفارش واقعی ثبت کنم؟",
    a: "نه. ثبت سفارش کاملاً شبیه‌سازی شده است. می‌توانید همهٔ مراحل را بدون وارد کردن شمارهٔ کارت یا پرداخت پول کامل کنید."
  },
  {
    q: "چرا با اعمال کد تخفیف، هزینهٔ ارسال عوض شد؟",
    a: "ارسال عادی رایگان بر اساس مبلغ پس از تخفیف محاسبه می‌شود. ممکن است سفارش فیزیکی پس از اعمال NOVA10 به کمتر از ۲۰ میلیون تومان برسد."
  },
  {
    q: "می‌توانم کالاهای برندهای مختلف را مقایسه کنم؟",
    a: "بله. از آیکون مقایسه روی کارت کالاها استفاده کنید و بعد صفحهٔ مقایسه را باز کنید. حداکثر چهار کالا انتخاب می‌شود و تفاوت‌ها در جدول مشخص می‌شوند."
  },
  {
    q: "سبد خریدم در دستگاه دیگری هم دیده می‌شود؟",
    a: "نه. این نسخه داده‌ها را فقط در همین مرورگر نگه می‌دارد و پایگاه دادهٔ مشترک مشتری ندارد. مرورگر دیگر، فروشگاه آزمایشی جداگانه‌ای شروع می‌کند."
  },
  {
    q: "پنل مدیریت را چطور امتحان کنم؟",
    a: "از پایین صفحه «پنل مدیریت نووا» را باز کنید. کالا بسازید یا ویرایش کنید، به فروشگاه بروید و نتیجه را ببینید. سفارش‌های ثبت‌شده هم در همان پنل دیده می‌شوند."
  },
  {
    q: "برای پروفایل آزمایشی رمز عبور لازم است؟",
    a: "نه. یک پروفایل نمونه انتخاب کنید یا نام مستعار بسازید. این بخش فقط جابه‌جایی بین پروفایل‌هاست، نه ورود امن."
  }
];

const articlesFa: Record<string, {
  category: string; title: string; summary: string; readTime: string;
  sections: InfoSection[];
}> = {
  "compare-before-buying": {
    category: "راهنمای خرید",
    title: "محدودیت را مقایسه کنید، نه فقط قیمت را",
    summary: "روشی کاربردی برای مقایسهٔ کالاهایی که مشخصاتشان شبیه هم است.",
    readTime: "۲ دقیقه مطالعه",
    sections: [
      {
        heading: "از نیازی شروع کنید که قابل تغییر نیست",
        text: "قیمت پایین فقط وقتی مفید است که کالا برای هدفش مناسب باشد. برای دستگاه، از سازگاری با پلتفرم شروع کنید؛ برای لباس، از سایزهای موجود؛ و برای لوازم خانه، فضایی را که اشغال می‌کند در نظر بگیرید."
      },
      {
        heading: "گزینه‌ها را کنار هم بگذارید",
        text: "آیکون مقایسهٔ دو کارت کالا را بزنید و صفحهٔ مقایسه را باز کنید. اول ردیف‌های مشخص‌شده را بخوانید؛ همان جاهایی‌اند که انتخاب‌های شما با هم فرق دارند."
      },
      {
        heading: "قیمت را فیلتر آخر بگذارید",
        text: "وقتی هر دو کالا نیازهای قطعی شما را برآورده کردند، قیمت فعلی و مبلغ نهایی هنگام ثبت سفارش را مقایسه کنید. کالای ارزان‌تر همیشه سفارش ارزان‌تری نمی‌سازد."
      }
    ]
  },
  "build-a-better-bag": {
    category: "یادداشت‌های استودیو",
    title: "چه چیزی مبلغ سبد خرید را تغییر می‌دهد؟",
    summary: "مبلغ کالاها، تخفیف و ارسال، سه تصمیم جدا از هم‌اند.",
    readTime: "۲ دقیقه مطالعه",
    sections: [
      {
        heading: "اول جمع کالاها را بخوانید",
        text: "جمع کالاها حاصل ضرب قیمت فعلی هر کالا در تعداد آن است. قیمت قبلی خط‌خورده، تخفیف دیگری هنگام ثبت سفارش نیست."
      },
      {
        heading: "پیش از بررسی ارسال، تخفیف را اعمال کنید",
        text: "کد NOVA10 ده درصد از مبلغ کالاها کم می‌کند. مثلاً سبد فیزیکی ۱۸ میلیون تومانی پیش از ارسال ۱۶٫۲ میلیون تومان می‌شود و با ارسال عادی، مبلغ نهایی ۱۶٫۶۹ میلیون تومان خواهد بود."
      },
      {
        heading: "رسید را نگه دارید",
        text: "هنگام ثبت سفارش آزمایشی، نام کالا، گزینهٔ انتخابی، تعداد و قیمت واحد ثبت می‌شود. هر رسید حتی اگر کاتالوگ بعداً تغییر کند، سند مستقلی می‌ماند."
      }
    ]
  },
  "digital-or-physical": {
    category: "راهنمای خرید",
    title: "کالای دیجیتال و فیزیکی در یک سبد",
    summary: "وقتی دسته‌بندی‌ها را ترکیب می‌کنید، گزینه‌های ارسال را چطور بخوانید.",
    readTime: "۱ دقیقه مطالعه",
    sections: [
      {
        heading: "سفارش فقط دیجیتال",
        text: "سبدی که فقط بازی دارد هزینهٔ ارسال ندارد. فروشگاه آزمایشی گزینهٔ دیجیتال را ثبت می‌کند، اما مجوز یا کد دانلود صادر نمی‌کند."
      },
      {
        heading: "سفارش ترکیبی",
        text: "اگر کنار کالای دیجیتال، کالای فیزیکی هم اضافه کنید، سبد مشمول روش‌های ارسال فیزیکی می‌شود. پیش از تأیید، ارسال عادی و سریع را مقایسه کنید."
      }
    ]
  }
};

function useInfoCopy() {
  const { language, number } = usePreferences();
  const fa = language === "fa";
  return {
    fa,
    number,
    t: (persian: string, english: string) => fa ? persian : english,
    Arrow: fa ? ArrowLeft : ArrowRight,
    Chevron: fa ? ChevronLeft : ChevronRight
  };
}

function Crumb({ current }: { current: string }) {
  const { t, Chevron } = useInfoCopy();
  return (
    <nav className="crumb row" aria-label={t("مسیر صفحه", "Breadcrumb")}>
      <Link to="/">{t("خانه", "Home")}</Link>
      <Chevron size={13} aria-hidden="true" />
      <span aria-current="page">{current}</span>
    </nav>
  );
}

export function Information() {
  const { slug = "" } = useParams();
  const { fa, t, Arrow } = useInfoCopy();

  if (slug === "faq") {
    const items = fa ? faqsFa : faqs;
    return (
      <>
        <Crumb current={t("پرسش‌های متداول", "Frequently asked questions")} />
        <section className="reading">
          <small className="kicker">{t("میز راهنما", "HELP DESK")}</small>
          <h1>{t("پرسش‌های متداول", "Frequently asked questions")}</h1>
          <p className="lead">{t("راهنمای کوتاهی برای فروشگاه آزمایشی نووا.", "A short guide to the NOVA shopping demo.")}</p>

          <div className="panel">
            {items.map(item => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          <Link className="btn" to="/info/help">
            <CircleHelp size={16} /> {t("باز کردن مرکز راهنما", "Open help center")}
          </Link>
        </section>
      </>
    );
  }

  const page = fa
    ? (informationFa as Record<string, InfoPage>)[slug] ?? pages[slug]
    : pages[slug];
  if (!page) return <Missing />;

  return (
    <>
      <Crumb current={page.title} />
      <article className="reading">
        <small className="kicker">{page.eyebrow}</small>
        <h1>{page.title}</h1>
        <p className="lead">{page.intro}</p>

        {page.sections.map(section => (
          <section className="copy-section" key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.text}</p>
          </section>
        ))}

        <div className="row">
          <Link className="btn" to="/info/faq">
            {t("پرسش‌های متداول", "Frequently asked questions")}
          </Link>
          <Link className="btn" to="/shop">
            {t("مشاهدهٔ فروشگاه", "Browse the shop")} <Arrow size={15} />
          </Link>
        </div>
      </article>
    </>
  );
}

export function Brands() {
  const { s } = useMarket();
  const { t, number, Arrow } = useInfoCopy();
  const [query, setQuery] = useState("");

  const all = [...new Set(s.products.map(p => p.brand))]
    .sort((a, b) => a.localeCompare(b));

  const brands = all.filter(brand =>
    brand.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <Crumb current={t("فهرست برندها", "Brand directory")} />
      <small className="kicker">{t("فهرست برندها", "THE DIRECTORY")}</small>
      <h1>{t("خرید بر اساس برند", "Shop by brand")}</h1>
      <p className="lead">{t("سازندگان کالاهای کاتالوگ فعلی نووا را ببینید.", "Explore the makers in the current NOVA catalog.")}</p>

      <label className="brand-search">
        {t("پیدا کردن برند", "Find a brand")}
        <input
          type="search"
          dir="auto"
          value={query}
          placeholder={t("نام برند را وارد کنید", "Enter a brand name")}
          onChange={e => setQuery(e.target.value)}
        />
      </label>

      <div className="directory-grid">
        {brands.map(brand => {
          const items = s.products.filter(p => p.brand === brand);
          return (
            <Link
              className="panel directory-card"
              key={brand}
              to={shopLink("brand", brand)}
            >
              <span className="initial">{brand.slice(0, 1).toUpperCase()}</span>
              <div>
                <h2><bdi>{brand}</bdi></h2>
                <small>
                  {number(items.length)} {t("کالا", items.length === 1 ? "product" : "products")}
                </small>
              </div>
              <Arrow size={17} />
            </Link>
          );
        })}
      </div>

      {!brands.length && (
        <div className="panel">
          <h2>{t("برندی پیدا نشد", "No matching brands")}</h2>
          <button onClick={() => setQuery("")}>{t("پاک‌کردن جست‌وجو", "Clear search")}</button>
        </div>
      )}
    </>
  );
}

export function Blog() {
  const { fa, t, number, Arrow } = useInfoCopy();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const localized = articles.map(article => ({
    ...article,
    ...(fa ? articlesFa[article.id] : undefined)
  }));
  const categories = [...new Set(articles.map(a => a.category))];
  const visible = localized.filter((_, i) => !category || articles[i].category === category);

  return (
    <>
      <Crumb current={t("مجلهٔ نووا", "Journal")} />
      <small className="kicker">{t("مجلهٔ نووا", "THE NOVA JOURNAL")}</small>
      <h1>{t("یادداشت‌هایی برای خرید بهتر.", "Notes on better shopping.")}</h1>
      <p className="lead">{t("راهنمای خرید و یادداشت‌های کاربردی از استودیوی آزمایشی.", "Buying guides and practical notes from the demo studio.")}</p>

      <div className="chips">
        <button aria-pressed={!category} onClick={() => setParams({})}>{t("همهٔ مقاله‌ها", "All articles")}</button>
        {categories.map(c => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => setParams({ category: c })}
          >
            {fa ? articlesFa[articles.find(a => a.category === c)!.id].category : c}
          </button>
        ))}
      </div>

      <div className="directory-grid">
        {visible.map(a => (
          <article className="panel journal-card" key={a.id}>
            <div className="journal-number">
              {number(articles.findIndex(item => item.id === a.id) + 1)} / {t("یادداشت", "FIELD NOTES")}
            </div>
            <small>{a.category} · {a.readTime}</small>
            <h2><Link to={`/blog/${a.id}`}>{a.title}</Link></h2>
            <p>{a.summary}</p>
            <Link className="text-link" to={`/blog/${a.id}`}>
              {t("خواندن مقاله", "Read article")} <Arrow size={15} />
            </Link>
          </article>
        ))}
      </div>

      {!visible.length && (
        <div className="panel">
          {t("در این دسته مقاله‌ای نیست.", "No articles in this category.")}{" "}
          <button onClick={() => setParams({})}>{t("نمایش همهٔ مقاله‌ها", "Show all articles")}</button>
        </div>
      )}
    </>
  );
}

export function Article() {
  const { id } = useParams();
  const { fa, t } = useInfoCopy();
  const base = articles.find(a => a.id === id);
  if (!base) return <Missing />;
  const article = { ...base, ...(fa ? articlesFa[base.id] : undefined) };

  return (
    <article className="reading">
      <nav className="crumb row" aria-label={t("مسیر صفحه", "Breadcrumb")}>
        <Link to="/">{t("خانه", "Home")}</Link> / <Link to="/blog">{t("مجلهٔ نووا", "Journal")}</Link> / {t("مقاله", "Article")}
      </nav>
      <small className="kicker">{article.category} / {article.readTime}</small>
      <h1>{article.title}</h1>
      <p className="lead">{article.summary}</p>

      {article.sections.map(section => (
        <section className="copy-section" key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.text}</p>
        </section>
      ))}

      <Link className="btn" to="/blog">
        <BookOpen size={16} /> {t("بازگشت به مجله", "Back to journal")}
      </Link>
    </article>
  );
}
