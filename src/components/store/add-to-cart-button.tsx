"use client";

import { ShoppingBag, Check, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart, type CartLine } from "@/hooks/use-cart";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";

type Props = {
  product: Omit<CartLine, "quantity">;
  quantity?: number;
  variant?: "icon" | "full";
  className?: string;
};

export function AddToCartButton({ product, quantity = 1, variant = "full", className }: Props) {
  const { t } = useI18n();
  const add = useCart((s) => s.add);
  const [added, setAdded] = useState(false);
  const outOfStock = product.maxQuantity <= 0;

  function onClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    add(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  if (variant === "icon") {
    return (
      <Button
        type="button"
        size="icon-lg"
        onClick={onClick}
        disabled={outOfStock}
        aria-label={outOfStock ? t.common.outOfStock : fmt(t.product.addNamed, { name: product.name })}
        className={cn("size-11 rounded-full bg-white text-foreground shadow-none transition-colors hover:bg-primary hover:text-primary-foreground", className)}
      >
        {added ? <Check className="size-5" /> : <Plus className="size-5" />}
      </Button>
    );
  }

  return (
    <Button type="button" onClick={onClick} disabled={outOfStock} className={cn("h-12 rounded-full bg-primary text-base font-semibold text-primary-foreground hover:bg-brand-strong disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100", className)}>
      {added ? <Check /> : <ShoppingBag />}
      {outOfStock ? t.common.outOfStock : added ? t.product.added : t.product.addToCart}
    </Button>
  );
}
