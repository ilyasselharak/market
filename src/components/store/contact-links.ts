/** wa.me link, or null while no WhatsApp number is set in Admin → Paramètres (the button is then hidden). */
export const waHref = (number: string | null | undefined, text?: string) =>
  number ? `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}` : null;

export const telHref = (phone: string | null | undefined) => (phone ? `tel:${phone.replace(/\s/g, "")}` : null);
