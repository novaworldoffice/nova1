import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMarket, totals } from "./store";
import { usePreferences } from "./preferences";
import { photo, productText, promoLabel, type Order } from "./types";
import { Missing } from "./Storefront";

function usePurchaseCopy() {
  const { language, money, number } = usePreferences();
  const fa = language === "fa";

  return {
    language,
    money,
    number,
    dir: fa ? ("rtl" as const) : ("ltr" as const),
    t: (persian: string, english: string) => (fa ? persian : english)
  };
}

type Translate = ReturnType<typeof usePurchaseCopy>["t"];

function orderStatusLabel(status: string, t: Translate) {
  switch (status) {
    case "Confirmed": return t("تأیید شده", "Confirmed");
    case "Pending": return t("در انتظار تأیید", "Pending");
    case "Processing": return t("در حال پردازش", "Processing");
    case "Shipped": return t("ارسال شده", "Shipped");
    case "Delivered": return t("تحویل داده شده", "Delivered");
    case "Completed": return t("تکمیل شده", "Completed");
    case "Cancelled":
    case "Canceled": return t("لغو شده", status);
    case "Refunded": return t("بازپرداخت شده", "Refunded");
    default: return status;
  }
}

function orderDeliveryLabel(method: string, t: Translate) {
  switch (method) {
    case "Standard": return t("ارسال عادی", "Standard delivery");
    case "Express": return t("ارسال سریع", "Express delivery");
    case "Digital": return t("تحویل دیجیتال", "Digital delivery");
    default: return method;
  }
}

function Summary({ express = false }: { express?: boolean }) {
  const { s } = useMarket();
  const { language, dir, t, money } = usePurchaseCopy();
  const amounts = totals(s, express);

  const rows = [
    { key: "subtotal", label: t("جمع کالاها", "Subtotal"), amount: amounts.subtotal },
    { key: "discount", label: t("تخفیف", "Discount"), amount: -amounts.discount },
    { key: "shipping", label: t("هزینهٔ ارسال", "Shipping"), amount: amounts.shipping },
    { key: "total", label: t("مبلغ نهایی", "Total"), amount: amounts.total }
  ];

  return (
    <section className="panel summary" lang={language} dir={dir}>
      <small className="kicker">{t("نووا / رسید", "NOVA / RECEIPT")}</small>
      <h2>{t("خلاصهٔ سفارش", "Order summary")}</h2>

      {rows.map(({ key, label, amount }) => (
        <div className="fact" key={key}>
          <span>{label}</span>
          <b><bdi>{amount < 0 ? "−" : ""}{money(Math.abs(amount))}</bdi></b>
        </div>
      ))}

      <small>
        {t(
          "مبالغ آزمایشی و به تومان هستند. هیچ مبلغی از شما دریافت نمی‌شود.",
          "Demo amounts in Toman. No charge will be made."
        )}
      </small>
    </section>
  );
}

export function Cart() {
  const { s, change, quantity, notify } = useMarket();
  const { language, money, number, dir, t } = usePurchaseCopy();
  const [code, setCode] = useState(s.coupon);
  const title = t("سبد خرید شما", "Your shopping bag");

  if (!s.cart.length) {
    return (
      <>
        <h1 lang={language} dir={dir}>{title}</h1>
        <section className="panel" lang={language} dir={dir}>
          <h2>{t("سبد خرید شما خالی است.", "Your bag is empty.")}</h2>
          <Link className="btn primary" to="/shop">
            {t("رفتن به فروشگاه", "Find your first item")}{" "}
            <span aria-hidden="true">{t("←", "→")}</span>
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <h1 lang={language} dir={dir}>{title}</h1>

      <div className="split" lang={language} dir={dir}>
        <section aria-label={t("کالاهای سبد خرید", "Bag items")}>
          {s.cart.map(line => {
            const product = s.products.find(p => p.id === line.id);
            if (!product) {
              return (
                <article className="bagline" key={JSON.stringify([line.id, line.variant])}>
                  <div>
                    <p>{t("این کالا دیگر در فروشگاه نیست.", "This product is no longer in the store.")}</p>
                    <button type="button" onClick={() => quantity(line, 0)}>
                      {t("حذف از سبد خرید", "Remove from bag")}
                    </button>
                  </div>
                </article>
              );
            }

            const view = productText(product, language);
            const variant = line.variant ? view.option(line.variant) : "";

            return (
              <article className="bagline" key={JSON.stringify([line.id, line.variant])}>
                {product.images[0] && (
                  <img className="mini" src={photo(product.images[0])} alt="" />
                )}

                <div>
                  <Link to={`/p/${product.id}`}>
                    <b><bdi>{view.name}</bdi></b>
                  </Link>

                  <p>
                    {variant && <><bdi>{variant}</bdi>{" · "}</>}
                    <bdi>{money(product.price)}</bdi>
                  </p>

                  <div className="row">
                    <button
                      type="button"
                      aria-label={t(
                        `کم کردن تعداد ${view.name}`,
                        `Decrease quantity of ${view.name}`
                      )}
                      onClick={() => quantity(line, line.qty - 1)}
                    >
                      −
                    </button>

                    <span>{number(line.qty)}</span>

                    <button
                      type="button"
                      aria-label={t(
                        `زیاد کردن تعداد ${view.name}`,
                        `Increase quantity of ${view.name}`
                      )}
                      onClick={() => quantity(line, line.qty + 1)}
                    >
                      +
                    </button>

                    <button
                      type="button"
                      aria-label={t(
                        `حذف ${view.name} از سبد خرید`,
                        `Remove ${view.name} from bag`
                      )}
                      onClick={() => quantity(line, 0)}
                    >
                      {t("حذف", "Remove")}
                    </button>

                    <button type="button" onClick={() => {
                      change(current => ({
                        ...current,
                        wish: [...new Set([...current.wish, product.id])],
                        cart: current.cart.filter(item =>
                          item.id !== line.id || item.variant !== line.variant
                        )
                      }));
                      notify(t("کالا به علاقه‌مندی‌ها منتقل شد.", "Saved to your wishlist."));
                    }}>
                      {t("ذخیره برای بعد", "Save for later")}
                    </button>
                  </div>
                </div>

                <strong><bdi>{money(product.price * line.qty)}</bdi></strong>
              </article>
            );
          })}

          <form className="panel" onSubmit={event => {
            event.preventDefault();
            const nextCode = code.trim().toUpperCase();

            if (nextCode && nextCode !== "NOVA10") {
              notify(s.coupon
                ? t(
                    "کد تخفیف معتبر نیست؛ تخفیف قبلی همچنان اعمال شده است.",
                    "Unknown code. Your previous offer is still applied."
                  )
                : t(
                    "کد تخفیف معتبر نیست. کد NOVA10 را امتحان کنید.",
                    "Unknown code. Try NOVA10."
                  ));
              return;
            }

            change(current => ({ ...current, coupon: nextCode }));
            setCode(nextCode);
            notify(nextCode
              ? t("کد تخفیف اعمال شد.", "Offer applied.")
              : t("کد تخفیف حذف شد.", "Offer removed.")
            );
          }}>
            <label>
              {t("کد تخفیف", "Promotion code")}
              <input
                dir="ltr"
                value={code}
                placeholder="NOVA10"
                onChange={event => setCode(event.target.value)}
              />
            </label>

            <button type="submit">{t("اعمال کد", "Apply code")}</button>

            {s.coupon && (
              <button type="button" onClick={() => {
                setCode("");
                change(current => ({ ...current, coupon: "" }));
                notify(t("کد تخفیف حذف شد.", "Offer removed."));
              }}>
                {t("حذف کد", "Remove code")}
              </button>
            )}
          </form>
        </section>

        <aside>
          <Summary />
          <Link className="btn primary wide" to="/checkout">
            {t("ادامه به مرحلهٔ ثبت سفارش", "Continue to checkout")}
          </Link>
        </aside>
      </div>
    </>
  );
}

export function Checkout() {
  const { s, change, notify } = useMarket();
  const { language, dir, t, number, money } = usePurchaseCopy();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState<string | null>(null);
  const [method, setMethod] = useState<"Standard" | "Express">("Standard");
  const [accepted, setAccepted] = useState(false);

  const name = nameInput ?? (s.active || t("خریدار آزمایشی", "Demo Shopper"));
  const address = addressInput ??
    (s.profiles.find(profile => profile.alias === s.active)?.address ||
      t("شهر نمونه، خیابان نمونه، پلاک ۴۲", "42 Sample Street, Demo City"));

  const steps = [
    { id: "customer", label: t("مشخصات خریدار", "Customer") },
    { id: "address", label: t("نشانی", "Address") },
    { id: "delivery", label: t("ارسال", "Delivery") },
    { id: "payment", label: t("پرداخت", "Payment") },
    { id: "review", label: t("بازبینی سفارش", "Review") }
  ];

  if (!s.cart.length) return <Cart />;

  const digital = s.cart.length > 0 && s.cart.every(line => {
    const product = s.products.find(item => item.id === line.id);
    return product !== undefined &&
      (product.digital ?? product.category === "Gaming");
  });
  const delivery = digital ? "Digital" : method;
  const express = delivery === "Express";
  const amounts = totals(s, express);
  const validName = name.trim().length >= 2 && name.trim().length <= 40;
  const validAddress = address.trim().length >= 8 && address.trim().length <= 180;

  function placeOrder() {
    if (!validName || !validAddress || !accepted) {
      notify(t(
        "پیش از ثبت سفارش، اطلاعات را کامل کنید و تأیید کنید که خرید آزمایشی است.",
        "Complete the checkout information before confirming."
      ));
      return;
    }

    const alias = name.trim();
    const shippingAddress = address.trim();
    const orderedQuantities = new Map<string, number>();
    const items: Order["items"] = [];

    for (const line of s.cart) {
      const product = s.products.find(p => p.id === line.id);

      if (!product || !product.variants.includes(line.variant)) {
        notify(t(
          "یکی از کالاها یا گزینه‌های آن دیگر موجود نیست. سبد خرید را به‌روز کنید.",
          "An item or option is no longer available. Update your bag."
        ));
        return;
      }

      const combinedQty = (orderedQuantities.get(product.id) ?? 0) + line.qty;

      if (!Number.isInteger(line.qty) || line.qty < 1 || combinedQty > product.stock) {
        const productName = productText(product, language).name;
        notify(t(
          `موجودی «${productName}» کافی نیست. تعداد را در سبد خرید اصلاح کنید.`,
          `Not enough stock for ${productName}. Update your bag.`
        ));
        return;
      }

      orderedQuantities.set(product.id, combinedQty);
      items.push({
        productId: product.id,
        name: product.name,
        variant: line.variant,
        qty: line.qty,
        price: product.price
      });
    }

    const order: Order = {
      id: `NV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      date: new Date().toISOString(),
      alias,
      address: shippingAddress,
      status: "Confirmed",
      method: delivery,
      ...amounts,
      items
    };

    change(current => ({
      ...current,
      active: alias,
      cart: [],
      coupon: "",
      orders: [order, ...current.orders],
      profiles: [
        ...current.profiles.filter(profile => profile.alias !== alias),
        { alias, address: shippingAddress }
      ],
      products: current.products.map(product => {
        const bought = orderedQuantities.get(product.id);
        return bought === undefined
          ? product
          : { ...product, stock: product.stock - bought };
      })
    }));

    navigate(`/order/${order.id}`, { replace: true });
  }

  return (
    <div lang={language} dir={dir}>
      <p className="crumb">
        <Link to="/cart">{t("سبد خرید", "Bag")}</Link>
        {" / "}{t("ثبت سفارش", "Checkout")}
      </p>

      <h1>{t("ثبت سفارش", "Checkout")}</h1>
      <p className="notice">
        {t(
          "این خرید آزمایشی است. فقط اطلاعات ساختگی وارد کنید؛ شمارهٔ کارت از شما خواسته نمی‌شود.",
          "Portfolio simulation. Use invented details only. No card number is requested."
        )}
      </p>

      <ol className="steps" aria-label={t("مراحل ثبت سفارش", "Checkout progress")}>
        {steps.map(({ id, label }, index) => (
          <li
            key={id}
            className={index === step ? "current" : undefined}
            aria-current={index === step ? "step" : undefined}
          >
            {number(index + 1)}. {label}
          </li>
        ))}
      </ol>

      <div className="split">
        <form className="panel" noValidate onSubmit={event => {
          event.preventDefault();

          if (step === 0 && !validName) {
            notify(t(
              "یک نام آزمایشی بین ۲ تا ۴۰ نویسه وارد کنید.",
              "Enter a demo name between 2 and 40 characters."
            ));
            return;
          }

          if (step === 1 && !validAddress) {
            notify(t(
              "یک نشانی ساختگی بین ۸ تا ۱۸۰ نویسه وارد کنید.",
              "Enter a fictional address between 8 and 180 characters."
            ));
            return;
          }

          if (step === 3 && !accepted) {
            notify(t(
              "تأیید کنید که می‌دانید این خرید واقعی نیست.",
              "Confirm that you understand this is not a real purchase."
            ));
            return;
          }

          if (step < steps.length - 1) setStep(step + 1);
          else placeOrder();
        }}>
          <small className="kicker">
            {t(
              `مرحلهٔ ${number(step + 1)} از ${number(steps.length)}`,
              `STEP ${number(step + 1)} / ${number(steps.length)}`
            )}
          </small>
          <h2>{steps[step].label}</h2>

          {step === 0 && (
            <label>
              {t("نام آزمایشی خریدار", "Demo customer name")}
              <input
                dir="auto"
                required
                minLength={2}
                maxLength={40}
                value={name}
                onChange={event => setNameInput(event.target.value)}
              />
            </label>
          )}

          {step === 1 && (
            <label>
              {t("نشانی ساختگی برای ارسال", "Fictional shipping address")}
              <textarea
                dir="auto"
                required
                minLength={8}
                maxLength={180}
                value={address}
                onChange={event => setAddressInput(event.target.value)}
              />
            </label>
          )}

          {step === 2 && (digital ? (
            <p>
              {t(
                "تحویل دیجیتال آزمایشی رایگان است و کلید دسترسی صادر نمی‌شود.",
                "Digital demo delivery is free. No access key is issued."
              )}
            </p>
          ) : (
            <>
              <label>
                {t("روش ارسال", "Delivery method")}
                <select
                  value={method}
                  onChange={event =>
                    setMethod(event.target.value === "Express" ? "Express" : "Standard")
                  }
                >
                  <option value="Standard">{orderDeliveryLabel("Standard", t)}</option>
                  <option value="Express">{orderDeliveryLabel("Express", t)}</option>
                </select>
              </label>
              <p>
                {t(
                  `ارسال عادی: ${number(3)} تا ${number(5)} روز (آزمایشی). هزینهٔ ارسال سریع:`,
                  `Standard: ${number(3)}–${number(5)} demo days. Express:`
                )}{" "}
                <bdi>{money(890000)}</bdi>
              </p>
            </>
          ))}

          {step === 3 && (
            <>
              <p>
                {t("روش پرداخت:", "Payment method:")}{" "}
                <b>{t("پرداخت شبیه‌سازی‌شده", "Simulated payment")}</b>
              </p>
              <label className="check">
                <input
                  type="checkbox"
                  required
                  checked={accepted}
                  onChange={event => setAccepted(event.target.checked)}
                />
                {t("می‌دانم که این خرید واقعی نیست.", "I understand this is not a real purchase.")}
              </label>
            </>
          )}

          {step === 4 && (
            <>
              <p>
                <b><bdi>{name.trim()}</bdi></b><br />
                <bdi>{address.trim()}</bdi><br />
                {orderDeliveryLabel(delivery, t)}{" · "}
                {t("پرداخت شبیه‌سازی‌شده", "Simulated payment")}
              </p>

              {s.cart.map(line => {
                const product = s.products.find(p => p.id === line.id);
                if (!product) return null;
                const view = productText(product, language);

                return (
                  <p key={JSON.stringify([line.id, line.variant])}>
                    <bdi>{view.name}</bdi>
                    {line.variant && <>{" · "}<bdi>{view.option(line.variant)}</bdi></>}
                    {" × "}<bdi>{number(line.qty)}</bdi>
                  </p>
                );
              })}
            </>
          )}

          <div className="row">
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)}>
                {t("بازگشت", "Back")}
              </button>
            )}
            <button type="submit" className="primary">
              {step === steps.length - 1
                ? t("ثبت سفارش آزمایشی", "Place demo order")
                : t("ادامه", "Continue")}
            </button>
          </div>
        </form>

        <Summary express={express} />
      </div>
    </div>
  );
}

export function Receipt() {
  const { id } = useParams();
  const { s } = useMarket();
  const { language, dir, t, number, money } = usePurchaseCopy();
  const order = s.orders.find(item => item.id === id);

  if (!order) return <Missing />;

  const date = new Date(order.date);
  const formattedDate = Number.isNaN(date.getTime())
    ? order.date
    : date.toLocaleDateString(language === "fa" ? "fa-IR" : "en-US");

  return (
    <section className="panel receipt" lang={language} dir={dir}>
      <small className="kicker">{t("نووا / سفارش آزمایشی", "NOVA / DEMO ORDER")}</small>
      <h1>{t("سفارش", "Order")} <bdi dir="ltr">{order.id}</bdi></h1>
      <span className="pill">{orderStatusLabel(order.status, t)}</span>

      <p><bdi>{order.alias}</bdi>{" · "}<bdi>{formattedDate}</bdi></p>
      <p>{orderDeliveryLabel(order.method, t)}{" · "}<bdi>{order.address}</bdi></p>

      {order.items.map((line, index) => {
        const product = (line.productId
          ? s.products.find(p => p.id === line.productId)
          : undefined) ?? s.products.find(p =>
          p.name === line.name && (!line.variant || p.variants.includes(line.variant))
        );
        const view = product ? productText(product, language) : undefined;
        const option = line.variant ? view?.option(line.variant) ?? line.variant : "";

        return (
          <div className="fact" key={index}>
            <span>
              <bdi>{view?.name ?? line.name}</bdi><br />
              <small>
                {option
                  ? <><bdi>{option}</bdi>{" × "}<bdi>{number(line.qty)}</bdi></>
                  : <>{t("تعداد:", "Quantity:")} {number(line.qty)}</>}
              </small>
            </span>
            <b><bdi>{money(line.qty * line.price)}</bdi></b>
          </div>
        );
      })}

      <p>
        {t("تخفیف:", "Discount:")} <bdi>{money(order.discount)}</bdi>
        {" · "}
        {t("هزینهٔ ارسال:", "Shipping:")} <bdi>{money(order.shipping)}</bdi>
      </p>
      <h2>{t("مبلغ نهایی", "Total")} <bdi>{money(order.total)}</bdi></h2>
      <p>
        {t(
          "هیچ مبلغی دریافت نشده است. وضعیت سفارش در همین مرورگر و به‌صورت آزمایشی مدیریت می‌شود.",
          "No payment was collected. Status reflects this browser’s demo admin."
        )}
      </p>

      <Link className="btn primary" to="/account">
        {t("مشاهدهٔ حساب کاربری", "View account")}
      </Link>
    </section>
  );
}

const accountTabs = [
  "Overview", "Orders", "Address", "Recent", "Notifications", "Settings"
] as const;

type AccountTab = (typeof accountTabs)[number];

export function Account() {
  const { s, change, notify } = useMarket();
  const { language, dir, t, number, money } = usePurchaseCopy();
  const [nickname, setNickname] = useState("");
  const [tab, setTab] = useState<AccountTab>("Overview");

  const tabLabels: Record<AccountTab, string> = {
    Overview: t("نمای کلی", "Overview"),
    Orders: t("سفارش‌ها", "Orders"),
    Address: t("نشانی", "Address"),
    Recent: t("بازدیدهای اخیر", "Recent"),
    Notifications: t("اعلان‌ها", "Notifications"),
    Settings: t("تنظیمات", "Settings")
  };

  const profile = s.profiles.find(item => item.alias === s.active);
  const orders = s.orders.filter(order => order.alias === s.active);
  const recent = s.recent.flatMap(id => s.products.filter(product => product.id === id));
  const latest = orders[0];
  const arrow = <span aria-hidden="true">{t("←", "→")}</span>;

  function openProfile(value: string) {
    const alias = value.trim();
    if (alias.length < 2 || alias.length > 40) {
      notify(t(
        "نام مستعار باید بین ۲ تا ۴۰ نویسه باشد.",
        "Enter a demo nickname between 2 and 40 characters."
      ));
      return;
    }

    change(current => ({
      ...current,
      active: alias,
      profiles: current.profiles.some(item => item.alias === alias)
        ? current.profiles
        : [...current.profiles, { alias, address: "" }]
    }));

    setNickname("");
    setTab("Overview");
  }

  if (!profile) {
    return (
      <section className="panel narrow" lang={language} dir={dir}>
        <small className="kicker">
          {t("پروفایل آزمایشی در این مرورگر", "LOCAL DEMO PROFILE")}
        </small>
        <h1>{t("حساب کاربری شما", "Your account")}</h1>
        <p>
          {t(
            "یک پروفایل نمونه انتخاب کنید یا نام مستعار بسازید. این بخش فقط برای جابه‌جایی بین پروفایل‌های آزمایشی است، نه ورود امن. رمز عبور وارد نکنید.",
            "Choose a sample profile or create a nickname. This is a profile switcher, not secure sign-in. Do not enter a password."
          )}
        </p>

        <form noValidate onSubmit={event => {
          event.preventDefault();
          openProfile(nickname);
        }}>
          <label>
            {t("نام مستعار آزمایشی", "Demo nickname")}
            <input
              dir="auto"
              required
              maxLength={40}
              value={nickname}
              onChange={event => setNickname(event.target.value)}
            />
          </label>
          <button className="primary" type="submit">
            {t("باز کردن پروفایل آزمایشی", "Open demo profile")}
          </button>
        </form>

        <div className="chips">
          {s.profiles.map(item => (
            <button key={item.alias} type="button" onClick={() => openProfile(item.alias)}>
              <bdi>{item.alias}</bdi>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <>
      <h1 lang={language} dir={dir}>
        {t("سلام،", "Hello,")} <bdi>{profile.alias}</bdi>
      </h1>

      <div className="listing" lang={language} dir={dir}>
        <aside className="panel sidenav" aria-label={t("بخش‌های حساب کاربری", "Account sections")}>
          {accountTabs.map(item => (
            <button
              key={item}
              type="button"
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
            >
              {tabLabels[item]}
            </button>
          ))}
          <Link to="/wishlist">{t("علاقه‌مندی‌ها", "Wishlist")} {arrow}</Link>
        </aside>

        <section className="panel">
          <h2>{tabLabels[tab]}</h2>

          {tab === "Overview" && (
            <>
              <p>
                {t(
                  `${number(orders.length)} سفارش آزمایشی`,
                  `${number(orders.length)} demo ${orders.length === 1 ? "order" : "orders"}`
                )}
                {" · "}
                {t(
                  `${number(s.wish.length)} کالای ذخیره‌شده`,
                  `${number(s.wish.length)} saved ${s.wish.length === 1 ? "product" : "products"}`
                )}
              </p>
              <p>{t("پروفایل:", "Profile:")} <bdi>{profile.alias}</bdi></p>
              {latest ? (
                <p>
                  {t("آخرین سفارش:", "Latest order:")}{" "}
                  <Link to={`/order/${latest.id}`}>
                    <bdi dir="ltr">{latest.id}</bdi> {arrow}
                  </Link>
                </p>
              ) : (
                <p>{t("هنوز سفارشی ثبت نکرده‌اید.", "No purchases yet.")}</p>
              )}
            </>
          )}

          {tab === "Orders" && (
            orders.length ? orders.map(order => (
              <div className="fact" key={order.id}>
                <Link to={`/order/${order.id}`}><bdi dir="ltr">{order.id}</bdi> {arrow}</Link>
                <span>{orderStatusLabel(order.status, t)}{" · "}<bdi>{money(order.total)}</bdi></span>
              </div>
            )) : <p>{t("هنوز سفارشی برای این پروفایل ثبت نشده است.", "No orders for this profile yet.")}</p>
          )}

          {tab === "Address" && (
            <form key={profile.alias} noValidate onSubmit={event => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const address = String(data.get("address") ?? "").trim();

              if (address.length < 8 || address.length > 180) {
                notify(t(
                  "نشانی ساختگی باید بین ۸ تا ۱۸۰ نویسه باشد.",
                  "Enter a fictional address between 8 and 180 characters."
                ));
                return;
              }

              change(current => ({
                ...current,
                profiles: current.profiles.map(item =>
                  item.alias === profile.alias ? { ...item, address } : item
                )
              }));
              notify(t("نشانی آزمایشی ذخیره شد.", "Demo address saved."));
            }}>
              <label>
                {t("نشانی ساختگی", "Fictional address")}
                <textarea
                  name="address"
                  dir="auto"
                  required
                  maxLength={180}
                  defaultValue={profile.address}
                />
              </label>
              <button type="submit">{t("ذخیرهٔ نشانی", "Save address")}</button>
            </form>
          )}

          {tab === "Recent" && (
            recent.length ? recent.map(product => (
              <p key={product.id}>
                <Link to={`/p/${product.id}`}>
                  <bdi>{productText(product, language).name}</bdi> {arrow}
                </Link>
              </p>
            )) : <p>{t("اخیراً کالایی را مشاهده نکرده‌اید.", "No recent product views.")}</p>
          )}

          {tab === "Notifications" && (
            <>
              <p dir="auto">{promoLabel(s.promo, language)}</p>
              {orders.slice(0, 4).map(order => (
                <p key={order.id}>
                  <Link to={`/order/${order.id}`}><bdi dir="ltr">{order.id}</bdi></Link>
                  {" · "}{orderStatusLabel(order.status, t)}
                </p>
              ))}
            </>
          )}

          {tab === "Settings" && (
            <>
              <p>
                {t(
                  "پروفایل‌ها در همین مرورگر ذخیره می‌شوند. رمز عبور یا پایگاه دادهٔ آنلاین وجود ندارد.",
                  "Profiles are stored in this browser. There is no password or remote account database."
                )}
              </p>
              <button type="button" onClick={() => {
                change(current => ({ ...current, active: "" }));
                setTab("Overview");
              }}>
                {t("تغییر پروفایل", "Switch profile")}
              </button>
            </>
          )}
        </section>
      </div>
    </>
  );
}
