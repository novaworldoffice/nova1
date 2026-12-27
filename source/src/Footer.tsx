import { useId, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { usePreferences } from "./preferences";
import { useMarket } from "./store";

type FooterLink = {
  to: string;
  fa: string;
  en: string;
};

const defaultLinks: FooterLink[] = [
  { to: "/shop", fa: "فروشگاه", en: "Shop" },
  { to: "/brands", fa: "برندها", en: "Brands" },
  { to: "/deals", fa: "پیشنهادهای ویژه", en: "Special offers" },
  { to: "/account", fa: "حساب کاربری و سفارش‌ها", en: "Account and orders" },
  { to: "/info/about", fa: "دربارهٔ نووا", en: "About NOVA" },
  { to: "/info/help", fa: "مرکز راهنما", en: "Help center" },
  { to: "/info/faq", fa: "پرسش‌های متداول", en: "FAQ" },
  { to: "/info/shipping", fa: "شرایط ارسال", en: "Shipping" },
  { to: "/info/returns", fa: "مرجوعی و بازپرداخت", en: "Returns & refunds" },
  { to: "/blog", fa: "مجلهٔ نووا", en: "Journal" },
  { to: "/info/contact", fa: "تماس با ما", en: "Contact" },
  { to: "/admin", fa: "پنل مدیریت نووا", en: "NOVA Admin" }
];

export default function Footer({
  links = defaultLinks
}: {
  links?: readonly FooterLink[];
}) {
  const { language } = usePreferences();
  const { s, change } = useMarket();
  const emailId = useId();
  const fa = language === "fa";
  const t = (persian: string, english: string) => fa ? persian : english;

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    change(current => ({ ...current, subscribed: true }));
  }

  function backToTop() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const firstLink = document.querySelector<HTMLElement>("header .wordmark");
    firstLink?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  }

  return (
    <footer className="nova-footer">
      <div className="wrap">
        <div className="nova-footer-grid">
          <section>
            <h2>{t("دربارهٔ نووا", "About NOVA")}</h2>
            <p>
              {t(
                "نووا یک فروشگاه آزمایشی است. می‌توانید کالاها را مقایسه کنید و خرید را امتحان کنید؛ پرداخت یا ارسال واقعی انجام نمی‌شود.",
                "NOVA is a demo store. Compare products and try checkout; no payment is taken and no items are shipped."
              )}
            </p>
          </section>

          <nav aria-label={t("لینک‌های پایین صفحه", "Footer navigation")}>
            <h2>{t("دسترسی سریع", "Quick links")}</h2>
            <div className="nova-footer-links">
              {links.map(link => (
                <Link key={link.to} to={link.to}>
                  {fa ? link.fa : link.en}
                </Link>
              ))}
            </div>
          </nav>

          <section className="nova-newsletter">
            <h2>{t("خبرنامهٔ نووا", "NOVA Dispatch")}</h2>

            <div role="status">
              {s.subscribed && (
                <>
                  <p>
                    {t(
                      "عضویت آزمایشی شما در این مرورگر ثبت شد.",
                      "Your demo subscription is saved in this browser."
                    )}
                  </p>
                  <button type="button" onClick={() =>
                    change(current => ({ ...current, subscribed: false }))}>
                    {t("لغو عضویت آزمایشی", "Unsubscribe from demo")}
                  </button>
                </>
              )}
            </div>

            {!s.subscribed && (
              <form onSubmit={subscribe}>
                <p>
                  {t(
                    "برای امتحان فرم، یک ایمیل نمونه وارد کنید. ایمیلی ارسال نمی‌شود.",
                    "Try the form with a sample address. No email will be sent."
                  )}
                </p>
                <label htmlFor={emailId}>{t("ایمیل نمونه", "Sample email")}</label>
                <input
                  id={emailId}
                  name="email"
                  type="email"
                  dir="ltr"
                  autoComplete="off"
                  placeholder="name@example.com"
                  required
                />
                <button type="submit">
                  {t("عضویت آزمایشی", "Try subscribing")}
                </button>
              </form>
            )}
          </section>
        </div>

        <div className="nova-footer-bottom">
          <small>{t("نووا · فروشگاه آزمایشی", "NOVA · Demo storefront")}</small>
          <button type="button" onClick={backToTop}>
            {t("بازگشت به بالای صفحه", "Back to top")} <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
