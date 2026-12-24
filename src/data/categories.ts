/**
 * Categories of the shop, grouped by room (the top level = a room of the budget search).
 * Read by convex/catalogImport.ts:taxonomy (creates what is missing, never overwrites Admin edits).
 * Texts stay factual: what the category holds and how to choose, no promises.
 */
export type CategorySeed = {
  slug: string;
  parent?: string;
  icon?: string;
  fr: string;
  ar: string;
  introFr: string;
  introAr: string;
};

export const CATEGORIES: CategorySeed[] = [
  { slug: "cuisine", icon: "chef-hat", fr: "Cuisine", ar: "المطبخ", introFr: "Réfrigérateurs, congélateurs, fours, plaques, micro-ondes et lave-vaisselle : tout ce qui équipe une cuisine.", introAr: "ثلاجات، مجمدات، أفران، مواقد، ميكروويف وغسالات صحون: كل ما يجهز المطبخ." },
  { slug: "refrigerateurs", parent: "cuisine", icon: "refrigerator", fr: "Réfrigérateurs", ar: "الثلاجات", introFr: "Du mini-bar au combiné familial. Regardez la capacité en litres et la place dont vous disposez.", introAr: "من الثلاجة الصغيرة إلى الثلاجة العائلية. انظر إلى السعة باللتر والمكان المتوفر." },
  { slug: "congelateurs", parent: "cuisine", icon: "snowflake", fr: "Congélateurs", ar: "المجمدات", introFr: "Congélateurs coffre pour faire des réserves.", introAr: "مجمدات أفقية لتخزين الطعام." },
  { slug: "fours", parent: "cuisine", icon: "cooking-pot", fr: "Fours", ar: "الأفران", introFr: "Fours électriques posables et encastrables, classés par capacité.", introAr: "أفران كهربائية عادية ومدمجة حسب السعة." },
  { slug: "plaques-de-cuisson", parent: "cuisine", icon: "flame", fr: "Plaques et réchauds", ar: "المواقد والبوطاجات", introFr: "Réchauds à gaz, plaques encastrables et plaques électriques.", introAr: "بوطاجات غاز، مواقد مدمجة ومواقد كهربائية." },
  { slug: "micro-ondes", parent: "cuisine", icon: "microwave", fr: "Micro-ondes", ar: "الميكروويف", introFr: "Pour réchauffer et décongeler vite.", introAr: "للتسخين وإذابة الثلج بسرعة." },
  { slug: "lave-vaisselle", parent: "cuisine", icon: "utensils", fr: "Lave-vaisselle", ar: "غسالات الصحون", introFr: "Du compact 6 couverts au grand 13 couverts.", introAr: "من 6 أطباق إلى 13 طبقاً." },
  { slug: "fontaines-a-eau", parent: "cuisine", icon: "droplet", fr: "Fontaines à eau", ar: "موزعات الماء", introFr: "Distributeurs d'eau chaude, normale et froide.", introAr: "موزعات ماء ساخن وعادي وبارد." },

  { slug: "linge", icon: "washing-machine", fr: "Linge et ménage", ar: "الغسيل والتنظيف", introFr: "Machines à laver, fers à repasser et aspirateurs.", introAr: "آلات الغسيل، المكاوي والمكانس الكهربائية." },
  { slug: "machines-a-laver", parent: "linge", icon: "washing-machine", fr: "Machines à laver", ar: "آلات الغسيل", introFr: "Semi-automatiques et automatiques, classées par kilos.", introAr: "نصف أوتوماتيكية وأوتوماتيكية حسب عدد الكيلوغرامات." },
  { slug: "aspirateurs", parent: "linge", icon: "wind", fr: "Aspirateurs", ar: "المكانس الكهربائية", introFr: "Aspirateurs balai avec ou sans fil.", introAr: "مكانس عمودية بسلك أو بدونه." },
  { slug: "fers-a-repasser", parent: "linge", icon: "shirt", fr: "Fers à repasser", ar: "المكاوي", introFr: "Fers à repasser pour le linge de la maison.", introAr: "مكاوي لملابس البيت." },

  { slug: "salon-tv", icon: "tv", fr: "Salon et TV", ar: "الصالون والتلفاز", introFr: "Téléviseurs du 32 au 50 pouces.", introAr: "تلفزيونات من 32 إلى 50 بوصة." },
  { slug: "televiseurs", parent: "salon-tv", icon: "tv", fr: "Téléviseurs", ar: "التلفزيونات", introFr: "Smart TV classées par taille d'écran.", introAr: "تلفزيونات ذكية حسب حجم الشاشة." },

  { slug: "climatisation-chauffage", icon: "thermometer", fr: "Climatisation et chauffage", ar: "التكييف والتدفئة", introFr: "Climatiseurs, ventilateurs, chauffages et chauffe-eau.", introAr: "مكيفات، مراوح، مدافئ وسخانات ماء." },
  { slug: "climatiseurs", parent: "climatisation-chauffage", icon: "air-vent", fr: "Climatiseurs", ar: "المكيفات", introFr: "Splits muraux et climatiseurs mobiles, classés par BTU.", introAr: "مكيفات حائطية ومتنقلة حسب قوة BTU." },
  { slug: "ventilateurs", parent: "climatisation-chauffage", icon: "fan", fr: "Ventilateurs et rafraîchisseurs", ar: "المراوح والمبردات", introFr: "Ventilateurs sur pied, muraux et rafraîchisseurs d'air.", introAr: "مراوح أرضية وحائطية ومبردات هواء." },
  { slug: "chauffages", parent: "climatisation-chauffage", icon: "heater", fr: "Chauffages", ar: "المدافئ", introFr: "Chauffages électriques, bains d'huile et chauffages à gaz.", introAr: "مدافئ كهربائية وزيتية وغازية." },
  { slug: "chauffe-eau", parent: "climatisation-chauffage", icon: "shower-head", fr: "Chauffe-eau", ar: "سخانات الماء", introFr: "Chauffe-eau à gaz et électriques.", introAr: "سخانات ماء بالغاز وكهربائية." },

  { slug: "petit-electromenager", icon: "blender", fr: "Petit électroménager", ar: "الأجهزة الصغيرة", introFr: "Blenders, pétrins, paninis, friteuses sans huile, café et plus.", introAr: "خلاطات، عجانات، آلات بانيني، قلايات بدون زيت، قهوة وغيرها." },
  { slug: "blenders-mixeurs", parent: "petit-electromenager", icon: "blender", fr: "Blenders et mixeurs", ar: "الخلاطات", introFr: "Blenders, mixeurs plongeants, batteurs et hachoirs.", introAr: "خلاطات، مضارب وفرامات." },
  { slug: "petrins-robots", parent: "petit-electromenager", icon: "cake-slice", fr: "Pétrins et robots", ar: "العجانات", introFr: "Pétrins et robots pâtissiers, machines à pâtes.", introAr: "عجانات وآلات عجين." },
  { slug: "moulins", parent: "petit-electromenager", icon: "wheat", fr: "Moulins à épices et café", ar: "مطاحن التوابل والقهوة", introFr: "Moulins à grains, à épices et à café.", introAr: "مطاحن الحبوب والتوابل والقهوة." },
  { slug: "paninis-grills", parent: "petit-electromenager", icon: "sandwich", fr: "Paninis et grills", ar: "آلات البانيني والشواء", introFr: "Paninis, grills et planchas.", introAr: "آلات بانيني وشوايات." },
  { slug: "friteuses-sans-huile", parent: "petit-electromenager", icon: "flame-kindling", fr: "Friteuses sans huile", ar: "القلايات بدون زيت", introFr: "Air fryers classés par capacité.", introAr: "قلايات هوائية حسب السعة." },
  { slug: "cafe-jus", parent: "petit-electromenager", icon: "coffee", fr: "Café et jus", ar: "القهوة والعصير", introFr: "Cafetières, machines espresso et presse-agrumes.", introAr: "آلات القهوة وعصارات الحوامض." },
  { slug: "cocottes-poeles", parent: "petit-electromenager", icon: "soup", fr: "Cocottes et poêles", ar: "الطناجر والمقالي", introFr: "Cocottes minute et poêles.", introAr: "طناجر الضغط والمقالي." },
  { slug: "petits-appareils", parent: "petit-electromenager", icon: "plug", fr: "Autres petits appareils", ar: "أجهزة صغيرة أخرى", introFr: "Antimoustiques, glacières et autres petits appareils.", introAr: "طاردات الحشرات، صناديق التبريد وأجهزة صغيرة أخرى." },
];
