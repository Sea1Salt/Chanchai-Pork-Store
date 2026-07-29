# Pork POS Codex Handoff

อัปเดตล่าสุด: 5 กรกฎาคม 2026

เอกสารนี้ใช้เป็นจุดเริ่มต้นสำหรับ Codex Thread ใหม่ เพื่อทำงานต่อในโปรเจกต์เดิมโดยไม่ต้องอ่านประวัติแชตทั้งหมด

## เริ่มงานใน Thread ใหม่

1. เปิด workspace:
   `C:\Users\achir\OneDrive\เอกสาร\New project\pork-pos-frontend`
2. ให้ Codex อ่านไฟล์นี้ก่อนแก้โค้ด
3. ห้าม push Git จนกว่าผู้ใช้จะสั่งโดยตรง
4. ระวัง worktree อาจมีงานของผู้ใช้อยู่ ห้ามย้อนการแก้ไขที่ไม่เกี่ยวข้อง

ข้อความเริ่มต้นที่แนะนำ:

> อ่าน `docs/CODEX_HANDOFF.md` ก่อน แล้วทำงานต่อในโปรเจกต์ Pork POS นี้ ห้าม push Git จนกว่าฉันจะสั่ง

## ข้อมูลโปรเจกต์

- ชื่อระบบ: ร้านหมูชาญชัย / Porkky Store POS
- Frontend: React 18 + Vite 6 + Tailwind CSS
- Icons: Lucide React
- PDF/Print: jsPDF + html2canvas
- Database/API: Google Sheets + Google Apps Script Web App
- Production URL: `https://pork-pos-frontend.vercel.app`
- Local URL ที่ใช้ล่าสุด: `http://127.0.0.1:5175/`
- Git remote ที่ผู้ใช้ให้ไว้: `https://github.com/Sea1Salt/pork-pos-frontend.git`
- สีหลัก: `#96342F`

## คำสั่ง

```powershell
cd "C:\Users\achir\OneDrive\เอกสาร\New project\pork-pos-frontend"
npm run dev -- --port 5175
npm run build
```

ถ้า port 5175 ถูกใช้อยู่ ให้ตรวจสอบ server เดิมก่อนเปิดตัวใหม่

## โครงสร้างสำคัญ

```text
pork-pos-frontend/
|-- src/
|   |-- App.jsx
|   |-- components/ui/
|   |-- services/googleSheetsApi.js
|-- apps-script/
|   |-- Code.gs
|-- public/
|   |-- category-images/
|   |-- product-images/
|   |   |-- primary/
|   |   |-- bone-skin/
|   |   |-- cut-minced/
|   |   |-- trim/
|   |   |-- offal/
|   |   |-- processed/
|   |   |-- shabu-grill/
|   |   `-- addon/
|-- docs/
|   |-- google-sheets-setup.md
|   |-- pork-pos-system-valuation.html
|   `-- CODEX_HANDOFF.md
`-- package.json
```

`src/App.jsx` มีประมาณ 4,210 บรรทัดและยังรวมหลายหน้าไว้ในไฟล์เดียว การแก้ครั้งถัดไปควรค้นหาจุดที่เกี่ยวข้องก่อน และหลีกเลี่ยง refactor ใหญ่พร้อมงาน UI เล็ก

## หน้าหลักของระบบ

- โปรไฟล์ผู้ขายและ PIN
- ขายใหม่ / เลือกโปรไฟล์ลูกค้า
- เลือกสินค้าตาม 8 หมวด
- เพิ่มสินค้าเข้า Order Summary
- กรอกยอดรวม ราคา/กก. และน้ำหนัก โดยระบบคำนวณช่องที่เหลือ
- Checkout เลือกวันที่ สถานะชำระเงิน สถานะจัดส่ง หมายเหตุ
- ติดตามบิลแบบปฏิทินรายวัน
- ดูบิล พิมพ์ซ้ำ และดาวน์โหลด PDF
- ตั้งราคาหมูประจำสัปดาห์
- Dashboard กราฟรายวัน รายเดือน และรายปี

## Google Sheets

Frontend เรียก API ผ่าน:

`src/services/googleSheetsApi.js`

Environment variables:

```text
GOOGLE_SCRIPT_URL
GOOGLE_SCRIPT_TOKEN
SESSION_SECRET
ALLOWED_ORIGINS
```

ห้ามใส่ค่าจริงของ token ลง Git และห้ามใช้ prefix `VITE_` กับ secret

Apps Script ล่าสุดอยู่ที่:

`apps-script/Code.gs`

Spreadsheet ID ปัจจุบันถูกกำหนดใน `Code.gs`

### Sheet schemas

```text
Sellers
id, name, role, todayOrders, pin, pinHash, pinSalt, active

Customers
id, name, address, note, active, customPrices, savedProducts

Products
id, name, price, imageKey, active

Orders
orderId, clientRequestId, time, sellerId, seller, customerId, customerName, phone, total,
paymentStatus, deliveryStatus, orderStatus,
deliveryAddress, note, createdAt, updatedAt

OrderItems
orderId, productId, name, amount, weight, price
```

ไม่มี `PriceHistory` แล้ว และโค้ด migration จะลบ sheet เก่าที่ไม่ใช้

### API actions

```text
getInitialData
createOrder
updateOrder
updateOrderStatus
upsertCustomer
upsertSeller
deleteCustomer
deleteSeller
updateProductPrice
migrateDatabase
setupDatabase
```

`updateOrder` ใช้ `LockService.getScriptLock()` เพื่อป้องกันการแก้บิลชนกัน และแทนที่ OrderItems ของบิลอย่างเป็นชุดเดียว

ข้อควรระวัง:

- `setupDatabase()` ล้างข้อมูลในทุก sheet แล้วสร้างใหม่ ห้ามรันกับข้อมูลจริงโดยไม่ยืนยัน
- ถ้าปรับ schema ให้ใช้ `migrateDatabase()` และ deploy Apps Script เป็นเวอร์ชันใหม่
- Google Apps Script Web App ต้องตั้งสิทธิ์ให้ frontend เรียกได้
- Vercel ต้องตั้ง env ทั้ง Production และ Preview แล้ว Redeploy

## หมวดสินค้าและรูป

มีสินค้า 51 รายการ รูปจริง 51 รูป และภาพหมวด 8 รูป

การจับคู่ชื่อสินค้ากับรูปอยู่ใน `productImageByName` ภายใน `src/App.jsx`

### 1. ชิ้นส่วนหลัก (`primary`) - 10

- อะไหล่
- เล้ง
- ซี่โครง
- ซี่โครงอ่อน
- สันนอก
- สันใน
- สันคอ
- สามชั้น
- สะโพกชายสัน
- คอหมู

### 2. ขา/กระดูก/หนัง (`bone-skin`) - 10

- กระดูกอ่อน/แก้ว
- มัน
- ขาเลาะ
- ขาหน้า
- ขาหลัง
- คากิ
- คาจัก
- หนังสด
- หนังเผา
- น้ำมันแห

### 3. บด/หั่น (`cut-minced`) - 5

- บดหยาบ
- บดละเอียด
- หั่นหน้า
- หั่นสะโพก
- บะแซะ

### 4. ลูก/เศษแต่ง (`trim`) - 3

- ลูกๆสามชั้น
- ลูกๆเนื้อขา
- ลูกสันใน

### 5. เครื่องใน (`offal`) - 9

- ไส้อ่อน
- ตับ
- แก้ม
- ลิ้น
- หัวใจ
- กะเพาะสด
- กะเพาะลวก
- เซี่ยงจี๊
- หัวไส้

### 6. แปรรูป (`processed`) - 4

- หมูหมัก
- หมูเด้ง
- ลูกชิ้น
- กุนเชียง

### 7. ชาบู/ปิ้งย่าง (`shabu-grill`) - 7

- สันคอชาบูถาดใหญ่
- สามชั้นชาบูถาดใหญ่
- สันนอกชาบูถาดใหญ่
- สามชั้นปิ้งย่าง
- สันคอปิ้งย่าง
- สันคอชาบูถาดเล็ก
- สามชั้นชาบูถาดเล็ก

### 8. ของเสริม (`addon`) - 3

- นารูโตะ
- เบค่อน
- เต้าหู้ชีส

รูปสินค้าเก็บเป็น WebP ขนาดประมาณ 640x640 และแสดงผ่าน component `ProductImage`

## งานล่าสุด

### หน้าตั้งราคา

- การ์ดสินค้าเป็น list card ขนาดเล็ก
- รูปอยู่ด้านซ้าย ความกว้าง responsive:
  - mobile `w-20`
  - small `w-24`
  - large `w-28`
- รูปใช้ `self-stretch` ให้เต็มขอบบนและล่างของการ์ด
- ด้านขวายังคงชื่อ ราคาปัจจุบัน input ราคาใหม่ และปุ่ม Save
- เพิ่ม Search bar เหนือหมวดสินค้า
- Search ค้นหาชื่อสินค้าจากครบทั้ง 8 หมวดในช่องเดียว
- ระหว่างค้นหาแสดงชื่อหมวด จำนวนผลลัพธ์ ปุ่มล้าง และ empty state
- ผลค้นหายังแก้ราคาและบันทึกรายสินค้าได้
- ล้างคำค้นหาแล้วกลับไปยังหน้าหมวดหรือหมวดที่เปิดอยู่เดิม

ไฟล์ที่แก้ล่าสุด:

`src/App.jsx`

Build ล่าสุด:

```text
npm run build
PASS
```

Local server ล่าสุดตอบ HTTP 200 ที่ port 5175

## พฤติกรรมสำคัญ

- โปรไฟล์ "ลูกค้าทั่วไป" ลบไม่ได้ ใช้ราคากลาง และไม่ควรมีรายการสินค้าค้าง
- โปรไฟล์ลูกค้าปกติบันทึกราคาสินค้าเฉพาะคนและรายการประจำได้
- ชื่อโปรไฟล์ลูกค้าห้ามซ้ำ
- Order Summary ปัดทศนิยมยอดเงินลง และต้องบันทึกค่าที่ใช้จริงลงบิล
- Order ID รูปแบบ `ORD-YYYYMMDD-NNN` และเลขรันเริ่มใหม่ทุกวัน
- หน้า Checkout เลือกวันที่บิลได้
- การพิมพ์และ PDF ต้องใช้รูปแบบใบเสร็จเดียวกัน ขนาด A4 แนวตั้ง
- การแก้บิลเก่าต้องบันทึกกลับ Google Sheets รวม Orders และ OrderItems

## แนวทาง UI

- ผู้ใช้หลักใช้ iPhone และ iPad
- Component ต้องกระชับ ไม่ใช้ card ใหญ่เกินไป
- รูปสินค้าอยู่ซ้าย รายละเอียดอยู่ขวา
- สีหลักทั้งหมดใช้ `#96342F`
- หลีกเลี่ยงข้อความอธิบาย UI ที่ไม่จำเป็น
- Header ต้องเล็กและอยู่บรรทัดเดียวเมื่อพื้นที่พอ
- ตรวจไม่ให้ input หลุด focus หรือ "เด้ง" ขณะพิมพ์
- อย่าสร้าง component ภายใน render ถ้าทำให้ React remount input

## ข้อควรระวังด้านความปลอดภัย

ประเด็นเหล่านี้เคยถูกวิเคราะห์แล้วแต่ยังไม่ควรถือว่าแก้ครบ:

- Vite env ที่ขึ้นต้น `VITE_` มองเห็นได้ใน browser bundle
- PIN ผู้ขายและ app token ไม่ควรเป็นระบบยืนยันตัวตนระดับ production
- Apps Script ควรตรวจสิทธิ์ตาม action ฝั่ง server
- Order ID ที่สร้างฝั่ง client อาจชนกันเมื่อใช้งานหลายเครื่องพร้อมกัน
- การลบจริงควรพิจารณา soft delete และ audit trail
- ควรเพิ่ม validation ฝั่ง server สำหรับยอด ราคา น้ำหนัก และสถานะ
- UI ควรแสดง sync error และ retry ให้ชัดเจน

## วิธีทำงานให้เร็วขึ้น

- งาน UI เล็ก: อ่านเฉพาะช่วงโค้ดที่เกี่ยวข้องและตรวจ syntax/build เมื่อจบชุดงาน
- อย่ารัน full build ซ้ำหลังการแก้ทุกบรรทัด
- รวมการแก้ที่เกี่ยวข้องแล้วรัน `npm run build` ครั้งเดียว
- ถ้าจะ refactor ให้แยก `App.jsx` ทีละหน้า เช่น Prices, Sales, Checkout, Tracking และ Dashboard
- โปรเจกต์อยู่ใน OneDrive จึงอาจมี I/O ช้ากว่าโฟลเดอร์ local ปกติ
- การย้ายออกจาก OneDrive เป็นงานแยก ต้องยืนยันกับผู้ใช้ก่อน

## Git

- ห้าม push ทุกครั้งโดยอัตโนมัติ
- Push เฉพาะเมื่อผู้ใช้สั่งว่า "push", "เอาขึ้น git" หรือคำสั่งชัดเจนเท่านั้น
- Git CLI อาจไม่อยู่ใน PATH ของ environment ให้ค้นหา executable ก่อนใช้งาน
- ห้าม reset หรือย้อนงานที่ผู้ใช้แก้ไว้
