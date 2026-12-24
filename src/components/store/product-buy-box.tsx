"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { QuantityStepper } from "@/components/store/cart-sheet";
import { usePrice } from "@/components/store/price";
import { waHref as waLink } from "@/components/store/contact-links";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { useCart, type CartLine } from "@/hooks/use-cart";
import { useI18n, useLocalePath } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";

type Props = { product: Omit<CartLine, "quantity">; whatsapp: string; url: string };

export function ProductBuyBox({ product, whatsapp, url }: Props) {
  const { t } = useI18n();
  const price = usePrice();
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const lp = useLocalePath();
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const outOfStock = product.maxQuantity <= 0;

  function buyNow() {
    add(product, qty);
    setOpen(false);
    router.push(lp("/commande"));
  }

  const waHref = (q: number) =>
    waLink(
      whatsapp,
      outOfStock ? fmt(t.product.whatsappQuestion, { name: product.name, url }) : fmt(t.product.whatsappOrderText, { name: product.name, qty: q, total: price(product.price * q), url }),
    );
  const wa = waHref(qty);

  return (
    <>
      <div className="space-y-2.5">
        {!outOfStock ? (
          <>
            <div className="flex items-center gap-2.5">
              <QuantityStepper value={qty} max={product.maxQuantity} onChange={setQty} />
              <AddToCartButton product={product} quantity={qty} className="flex-1" />
            </div>
            <Button type="button" onClick={buyNow} variant="outline" className="h-12 w-full rounded-full border-2 border-ink bg-white text-base font-semibold hover:bg-pale">
              {t.product.buyNow}
            </Button>
          </>
        ) : (
          <div className="flex items-center gap-2.5">
            <AddToCartButton product={product} className="flex-1" />
          </div>
        )}
        {wa ? (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full text-base font-semibold text-success-strong hover:bg-pale">
            <WhatsAppIcon className="size-5" /> {outOfStock ? t.product.askWhatsapp : t.product.orderWhatsapp}
          </a>
        ) : null}
      </div>

      {/* Sticky purchase bar on mobile (the floating WhatsApp bubble hides while it is present). */}
      {!outOfStock ? (
        <div className="has-sticky-cta fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted-foreground">{product.name}</p>
              <p className="price text-lg font-bold">{price(product.price)}</p>
            </div>
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={t.product.orderWhatsapp} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-success-strong text-white">
                <WhatsAppIcon className="size-5" />
              </a>
            ) : null}
            <AddToCartButton product={product} quantity={qty} className="h-12 shrink-0 px-5" />
          </div>
        </div>
      ) : null}
    </>
  );
}
