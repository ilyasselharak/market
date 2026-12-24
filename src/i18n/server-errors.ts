import type { Locale } from "./config";

/** The shop's server answers in French. These are the messages a shopper can meet, in Arabic. */
const AR: Record<string, string> = {
  "Aucune commande trouvée avec ces informations.": "لم نجد أي طلب بهذه المعلومات. تحققوا من رقم الطلب ورقم الهاتف.",
  "Trop de tentatives. Réessayez plus tard.": "محاولات كثيرة. حاولوا مرة أخرى لاحقاً.",
  "Trop de tentatives. Réessayez dans quelques minutes.": "محاولات كثيرة. حاولوا مرة أخرى بعد بضع دقائق.",
  "Trop de commandes en ce moment. Réessayez dans quelques minutes.": "هناك طلبات كثيرة حالياً. حاولوا مرة أخرى بعد بضع دقائق.",
  "Trop de commandes avec ce numéro. Réessayez dans quelques minutes.": "طلبات كثيرة بهذا الرقم. حاولوا مرة أخرى بعد بضع دقائق.",
  "Veuillez corriger les champs indiqués.": "يرجى تصحيح المعلومات المدخلة.",
  "Votre panier est vide": "سلتكم فارغة",
  "Nom invalide.": "الاسم غير صالح.",
  "Adresse invalide.": "العنوان غير صالح.",
  "Texte trop long.": "النص طويل جداً.",
  "Numéro de téléphone marocain invalide.": "رقم الهاتف المغربي غير صالح.",
  "Certains produits de votre panier ne sont plus disponibles. Actualisez votre panier.": "بعض منتجات سلتكم لم تعد متوفرة. حدّثوا السلة.",
  "Nous ne livrons pas encore cette ville. Contactez-nous sur WhatsApp.": "لا نوصل إلى هذه المدينة بعد. تواصلوا معنا.",
  "Le paiement à la livraison n'est pas disponible pour cette ville. Contactez-nous sur WhatsApp.": "الدفع عند الاستلام غير متاح في هذه المدينة. تواصلوا معنا.",
};

export function serverError(message: string, locale: Locale): string {
  if (locale !== "ar") return message;
  const stock = message.match(/^Stock insuffisant pour « (.+) »\.$/);
  if (stock) return `الكمية المطلوبة غير متوفرة: ${stock[1]}`;
  return AR[message] ?? "حدث خطأ غير متوقع. حاولوا مرة أخرى.";
}
