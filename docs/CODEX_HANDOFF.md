# Pork POS Codex Handoff

อัปเดตล่าสุด: 13 ตุลาคม 2026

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
- Database/API: .NET API + SQL Server (โปรเจกต์ `../pork-pos-backend`)
- Production URL: `https://pork-pos-frontend.vercel.app`
- Local URL เริ่มต้น: `http://127.0.0.1:5173/`
- Git remote ที่ผู้ใช้ให้ไว้: `https://github.com/Sea1Salt/pork-pos-frontend.git`
- สีหลัก: `#96342F`

## คำสั่ง

```powershell
cd "C:\Users\achir\OneDrive\เอกสาร\New project\pork-pos-frontend"
npm.cmd run dev:local
npm.cmd run dev:remote
npm.cmd run verify
```

`dev:local` ใช้ .NET ที่ `http://127.0.0.1:5081` และ `dev:remote` ใช้
`https://pork-store-api.nextgensea.com` โดยตรวจ HTTPS จริงก่อนเริ่ม (`dev:test`
เป็น alias เดิม) หากจะสลับโหมด
ให้หยุด frontend process เดิมก่อน โปรดอ่าน `docs/dotnet-backend-setup.md`

## โครงสร้างสำคัญ

```text
pork-pos-frontend/
|-- src/
|   |-- App.jsx
|   |-- components/ui/
|   |-- services/posApi.js
|-- api/
|   |-- auth.js, pos.js
|-- server/
|   |-- dotnet-proxy.js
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
|   |-- dotnet-backend-setup.md
|   |-- pork-pos-system-valuation.html
|   `-- CODEX_HANDOFF.md
`-- package.json
```

ก่อนแก้โค้ดให้ค้นหาหน้า/โมดูลที่เกี่ยวข้อง และหลีกเลี่ยง refactor ใหญ่พร้อมงาน UI เล็ก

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

## .NET API และ SQL Server

หน้าเว็บเรียก `src/services/posApi.js` ผ่าน URL ภายในเว็บเดียวกันเท่านั้น:
`/api/auth` และ `/api/pos`. ทั้ง local adapter และ Vercel functions
ส่งต่อไปยัง .NET API ที่กำหนดด้วย `PORK_POS_DOTNET_API_URL` ฝั่งเซิร์ฟเวอร์.
ไม่มีการสำรองไปยังฐานข้อมูลอื่น.

.NET จัดการ PIN, session cookie, สิทธิ์, validation, concurrency และ SQL Server.
ห้ามใส่ connection string, PIN pepper หรือ session signing key ใน frontend
หรือ env ของ Vercel frontend. `pork-store-api.nextgensea.com` เป็นปลายทาง remote.
ก่อน deploy ต้องตรวจ URL .NET และ role/action ให้ตรงกับ `contracts/actions.json`.

ข้อมูล migration เดิมอยู่ใน Git history และสำเนาก่อนย้ายระบบ ไม่ใช่ขั้นตอน
deploy ของ frontend ปัจจุบัน.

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
- การแก้บิลเก่าต้องบันทึกกลับ SQL Server ผ่าน .NET โดยรักษารายการสินค้าในอดีต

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
- PIN ผู้ขายและ session cookie ต้องได้รับการตรวจจาก .NET ทุกครั้ง
- .NET ต้องตรวจสิทธิ์ตาม action ฝั่ง server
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
