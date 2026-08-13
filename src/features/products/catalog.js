export const RETIRED_PRODUCT_IDS = new Set(["P007"]);
export const OTHER_PRODUCT_IMAGE_URL = "/product-images/other/seafood.jpg";
export const HERO_SLIDES = [
  { src: "/login-images/pork-selection.webp", alt: "รวมชิ้นส่วนหมูสดคัดคุณภาพ", position: "center" },
  { src: "/login-images/pork-shabu.webp", alt: "หมูสไลซ์สำหรับชาบูและปิ้งย่าง", position: "center" },
  { src: "/login-images/pork-loin-cuts.webp", alt: "สันในและชิ้นส่วนหมูไม่ติดมัน", position: "center" },
  { src: "/login-images/pork-processed.webp", alt: "สินค้าแปรรูปจากเนื้อหมู", position: "center" },
  { src: "/login-images/pork-bones-skin.webp", alt: "กระดูก หนัง และขาหมูสด", position: "center" },
  { src: "/login-images/pork-offal.webp", alt: "เครื่องในหมูสดคัดคุณภาพ", position: "center" },
];

export const priceCategories = [
  { id: "primary", label: "ชิ้นส่วนหลัก", imageKey: "loin", image: "/category-images/primary.jpg", description: "เนื้อหลัก ยอดขายประจำ", items: ["เล้ง", "ซี่โครง", "ซี่โครงอ่อน", "สันนอก", "สันใน", "สันคอ", "สามชั้น", "สะโพกชายสัน", "คอหมู"] },
  { id: "bone-skin", label: "ขา/กระดูก/หนัง", imageKey: "leg", image: "/category-images/bone-skin.jpg", description: "ขา หนัง มัน กระดูก", items: ["กระดูกอ่อน/แก้ว", "มัน", "ขาเลาะ", "ขาหน้า", "ขาหลัง", "คากิ", "คาจัก", "หนังสด", "หนังเผา", "น้ำมันแห"] },
  { id: "cut-minced", label: "บด/หั่น", imageKey: "minced", image: "/category-images/cut-minced.jpg", description: "บด หั่น และแต่งชิ้น", items: ["บดหยาบ", "บดละเอียด", "หั่นหน้า", "หั่นสะโพก", "บะแซะ"] },
  { id: "trim", label: "ลูก/เศษแต่ง", imageKey: "belly", image: "/category-images/trim.jpg", description: "ลูกสินค้าและเศษแต่ง", items: ["ลูกๆสามชั้น", "ลูกๆเนื้อขา", "ลูกสันใน"] },
  { id: "offal", label: "เครื่องใน", imageKey: "ribs", image: "/category-images/offal.jpg", description: "เครื่องในสดและลวก", items: ["ไส้อ่อน", "ตับ", "แก้ม", "ลิ้น", "หัวใจ", "กะเพาะสด", "กะเพาะลวก", "เซี่ยงจี๊", "หัวไส้"] },
  { id: "processed", label: "แปรรูป", imageKey: "minced", image: "/category-images/processed.jpg", description: "พร้อมปรุงและแปรรูป", items: ["หมูหมัก", "หมูเด้ง", "ลูกชิ้น", "กุนเชียง"] },
  { id: "shabu-grill", label: "ชาบู/ปิ้งย่าง", imageKey: "neck", image: "/category-images/shabu-grill.jpg", description: "ถาด ชาบู ปิ้งย่าง", items: ["สันคอชาบูถาดใหญ่", "สามชั้นชาบูถาดใหญ่", "สันนอกชาบูถาดใหญ่", "สามชั้นปิ้งย่าง", "สันคอปิ้งย่าง", "สันคอชาบูถาดเล็ก", "สามชั้นชาบูถาดเล็ก"] },
  { id: "addon", label: "ของเสริม", imageKey: "belly", image: "/category-images/addon.jpg", description: "สินค้าเสริมในออเดอร์", items: ["นารูโตะ", "เบค่อน", "เต้าหู้ชีส"] },
  { id: "other", label: "อื่นๆ", imageKey: "other", image: OTHER_PRODUCT_IMAGE_URL, description: "สินค้าเพิ่มเติมและรายการพิเศษ", items: [] },
];

const productImageByName = {
  "seafood": OTHER_PRODUCT_IMAGE_URL,
  "ซีฟู้ด": "/product-images/other/seafood.jpg",
  "อะไหล่": "/product-images/primary/spare-parts.webp",
  "เล้ง": "/product-images/primary/pork-bones.webp",
  "ซี่โครง": "/product-images/primary/ribs.webp",
  "ซี่โครงอ่อน": "/product-images/primary/soft-ribs.webp",
  "สันนอก": "/product-images/primary/loin.webp",
  "สันใน": "/product-images/primary/tenderloin.webp",
  "สันคอ": "/product-images/primary/neck.webp",
  "สามชั้น": "/product-images/primary/belly.webp",
  "สะโพกชายสัน": "/product-images/primary/leg-loin.webp",
  "คอหมู": "/product-images/primary/pork-collar.webp",
  "กระดูกอ่อน/แก้ว": "/product-images/bone-skin/soft-cartilage.webp",
  "มัน": "/product-images/bone-skin/pork-fat.webp",
  "ขาเลาะ": "/product-images/bone-skin/boneless-leg.webp",
  "ขาหน้า": "/product-images/bone-skin/front-leg.webp",
  "ขาหลัง": "/product-images/bone-skin/hind-leg.webp",
  "คากิ": "/product-images/bone-skin/trotters.webp",
  "คาจัก": "/product-images/bone-skin/hock.webp",
  "หนังสด": "/product-images/bone-skin/fresh-skin.webp",
  "หนังเผา": "/product-images/bone-skin/roasted-skin.webp",
  "น้ำมันแห": "/product-images/bone-skin/caul-fat.webp",
  "บดหยาบ": "/product-images/cut-minced/coarse-minced.webp",
  "บดละเอียด": "/product-images/cut-minced/fine-minced.webp",
  "หั่นหน้า": "/product-images/cut-minced/front-sliced.webp",
  "หั่นสะโพก": "/product-images/cut-minced/leg-sliced.webp",
  "บะแซะ": "/product-images/cut-minced/basae.webp",
  "ลูกๆสามชั้น": "/product-images/trim/belly-cubes.webp",
  "ลูกๆเนื้อขา": "/product-images/trim/leg-cubes.webp",
  "ลูกสันใน": "/product-images/trim/tenderloin-cuts.webp",
  "ไส้อ่อน": "/product-images/offal/small-intestine.webp",
  "ตับ": "/product-images/offal/liver.webp",
  "แก้ม": "/product-images/offal/cheek.webp",
  "ลิ้น": "/product-images/offal/tongue.webp",
  "หัวใจ": "/product-images/offal/heart.webp",
  "กะเพาะสด": "/product-images/offal/fresh-stomach.webp",
  "กะเพาะลวก": "/product-images/offal/boiled-stomach.webp",
  "เซี่ยงจี๊": "/product-images/offal/kidney.webp",
  "หัวไส้": "/product-images/offal/intestine-head.webp",
  "หมูหมัก": "/product-images/processed/marinated-pork.webp",
  "หมูเด้ง": "/product-images/processed/pork-paste.webp",
  "ลูกชิ้น": "/product-images/processed/meatballs.webp",
  "กุนเชียง": "/product-images/processed/chinese-sausage.webp",
  "สันคอชาบูถาดใหญ่": "/product-images/shabu-grill/neck-shabu-large.webp",
  "สามชั้นชาบูถาดใหญ่": "/product-images/shabu-grill/belly-shabu-large.webp",
  "สันนอกชาบูถาดใหญ่": "/product-images/shabu-grill/loin-shabu-large.webp",
  "สามชั้นปิ้งย่าง": "/product-images/shabu-grill/belly-grill.webp",
  "สันคอปิ้งย่าง": "/product-images/shabu-grill/neck-grill.webp",
  "สันคอชาบูถาดเล็ก": "/product-images/shabu-grill/neck-shabu-small.webp",
  "สามชั้นชาบูถาดเล็ก": "/product-images/shabu-grill/belly-shabu-small.webp",
  "นารูโตะ": "/product-images/addon/naruto.webp",
  "เบค่อน": "/product-images/addon/bacon.webp",
  "เต้าหู้ชีส": "/product-images/addon/cheese-tofu.webp",
};

export function getProductImageUrl(name = "", categoryId = "") {
  return productImageByName[String(name)]
    || (String(categoryId) === "other" ? OTHER_PRODUCT_IMAGE_URL : "");
}

const legacyProductIds = {
  "สามชั้น": "P001",
  "สันคอ": "P002",
  "บดหยาบ": "P003",
  "ซี่โครง": "P004",
  "สันนอก": "P005",
  "สะโพกชายสัน": "P006",
  "อะไหล่": "P007",
};
const legacyProductPrices = {
  "สามชั้น": 180,
  "สันคอ": 165,
  "บดหยาบ": 150,
  "ซี่โครง": 140,
  "สันนอก": 155,
  "สะโพกชายสัน": 145,
};

export function getProductImageKey(name = "", categoryId = "", fallback = "belly") {
  const productName = String(name);
  const category = String(categoryId);
  const matchRules = [
    { key: "sausage", words: ["กุนเชียง"] },
    { key: "bacon", words: ["เบค่อน"] },
    { key: "tofu", words: ["เต้าหู้"] },
    { key: "naruto", words: ["นารูโตะ"] },
    { key: "meatball", words: ["ลูกชิ้น"] },
    { key: "processed", words: ["หมูเด้ง"] },
    { key: "marinated", words: ["หมูหมัก"] },
    { key: "shabu", words: ["ชาบู"] },
    { key: "grill", words: ["ปิ้งย่าง"] },
    { key: "belly", words: ["สามชั้น"] },
    { key: "ribs", words: ["ซี่โครง"] },
    { key: "bone", words: ["เล้ง", "กระดูก", "อะไหล่"] },
    { key: "leg", words: ["ขา", "คากิ", "คาจัก"] },
    { key: "skin", words: ["หนัง"] },
    { key: "fat", words: ["มัน"] },
    { key: "minced", words: ["บด"] },
    { key: "cuts", words: ["หั่น", "บะแซะ"] },
    { key: "liver", words: ["ตับ", "เซี่ยงจี๊"] },
    { key: "intestine", words: ["ไส้"] },
    { key: "stomach", words: ["กะเพาะ"] },
    { key: "offal", words: ["แก้ม", "ลิ้น", "หัวใจ"] },
    { key: "neck", words: ["สันคอ", "คอหมู"] },
    { key: "tenderloin", words: ["สันใน"] },
    { key: "leg", words: ["สะโพก"] },
    { key: "loin", words: ["สันนอก"] },
  ];
  const matched = matchRules.find((rule) => rule.words.some((word) => productName.includes(word)));
  if (matched) return matched.key;

  const categoryFallbacks = {
    primary: "loin",
    "bone-skin": "bone",
    "cut-minced": "cuts",
    trim: "cuts",
    offal: "offal",
    processed: "processed",
    "shabu-grill": "shabu",
    addon: "processed",
  };
  return categoryFallbacks[category] || fallback || "belly";
}

export const defaultProducts = (() => {
  const usedIds = new Set(Object.values(legacyProductIds));
  let nextNumber = 1;
  const nextId = () => {
    while (usedIds.has(`P${String(nextNumber).padStart(3, "0")}`)) nextNumber += 1;
    const id = `P${String(nextNumber).padStart(3, "0")}`;
    usedIds.add(id);
    nextNumber += 1;
    return id;
  };

  return priceCategories.flatMap((category) =>
    category.items.map((name) => ({
      id: legacyProductIds[name] || nextId(),
      name,
      price: legacyProductPrices[name] || 0,
      imageKey: getProductImageKey(name, category.id, category.imageKey),
      imageUrl: getProductImageUrl(name, category.id),
      category: category.id,
    }))
  );
})();
