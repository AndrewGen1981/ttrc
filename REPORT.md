# Tacoma Truck Repair Center — перенесення на Node.js + EJS

Згенеровано з дампа живого сайту (45 + 28 сторінок). Нижче: що в архіві, що змінено, що **потребує вашого рішення**, і відповіді на питання з `info.txt`.

## 1. Що в архіві

```
views/
  partials/head.ejs         # єдиний <head>: title, description, robots, canonical, OG/Twitter, іконки, JSON-LD
  partials/tracking.ejs     # gtag (GA4 / Ads) + Meta Pixel, вмикається значеннями з configs
  partials/header.ejs       # <header> + <nav aria-label="Primary"> з data/nav.json
  partials/breadcrumbs.ejs  # <nav aria-label="Breadcrumb"><ol> (+ BreadcrumbList у JSON-LD)
  partials/footer.ejs
  pages/*.ejs               # 52 сторінки (51 + індекс блогу), кожна з блоком `const page = {...}` зверху
lib/tools.js                # tools.picture() / getSrcset() — ваш підхід + sizes, width/height, lazy/eager
data/nav.json, data/posts.json
configs.example.js          # locals.configs: phone, email, address{street,city,state,zip}, siteUrl, social, ids
redirects.json              # 301 для порожніх сторінок
media-manifest.json         # старий src -> новий шлях /media/<page>/<name>/<width>.<avif|webp>
```

Телефон, email і адреса скрізь замінені на `<%= phone %>`, `<%= email %>`, `<%= address.street %>` … Для посилань — `tel:<%= tel(phone) %>` / `mailto:<%= email %>`. Я припустив, що `configs.address` — **об'єкт** `{ street, city, state, zip }` (потрібно для JSON-LD). Якщо у вас рядок, скажіть — перероблю.

Ліцензійні дані (Unified Business ID, номери ліцензії) **не потрапили** ні в шаблони, ні в розмітку. У JSON-LD є лише `legalName`, адреса, телефон, email, години.

## 2. Що змінено

**Семантика**
- `div`-суп → `header`, `nav` (з `aria-label`), `main#main`, `article` (пости блогу), `section` з `aria-labelledby`, `address`, `footer`, `time[datetime]`, `dl` для цін, `ol/ul` для списків; skip-link.
- Рівно один `<h1>` на сторінці, без стрибків рівнів. «Фальшиві» заголовки (`<p style="font-size:14pt…"><strong>`) стали справжніми `h2`. Додано `h1` там, де його не було: 9 сторінок.
- Усі inline-стилі, `align`, `<center>`, `<font>`, `<span>` прибрані; мікророзмітка `itemprop` замінена на JSON-LD.
- Форми: `label` ↔ `input`, `required`, `autocomplete`, `type="tel"`, `<button type="submit">`, `role="status"` для повідомлень. `action` лишив як у старому сайті (`/feed`, `/appointment`) — під Resend ви їх змінюєте самі.
- Телефон у тексті, який був `<a>` без `href`, тепер клікабельний `tel:`.
- Пункт меню `Truck_Wash` → «Truck & Trailer Wash». Підменю — кнопки `aria-expanded`, не лише hover.

**SEO / технічне**
- Для кожної сторінки: унікальні `title` (≤ ~65 символів) і `description` (≤ ~160), self-referencing `canonical`, `og:*`, `twitter:*`, `robots` з `max-image-preview:large`.
- `viewport` без `maximum-scale=1, user-scalable=no` (блокував масштабування — проблема доступності й мобільного UX).
- JSON-LD (`@graph`): `AutoRepair` (NAP, години, `areaServed`, `sameAs`) → `WebSite` → `WebPage`/`AboutPage`/`ContactPage`/`CollectionPage` → `BreadcrumbList`; `Service` для сторінок послуг; `BlogPosting` для постів (з датами з `/blog`).
- Прибрано: `X-UA-Compatible`, `HandheldFriendly`, `<link rel="alternate" href="http://m.alphafleetservice.com/">`, старий `UA-64104091-35` (Universal Analytics припинив обробку даних у 2023 — потрібен GA4), посилання на мертвий Google+.
- reCAPTCHA вантажиться лише на сторінках із формою (`page.recaptcha`), а не скрізь.
- Іконки: `type` тепер відповідає реальному файлу (у вашому шаблоні `image/x-icon` стояв на `.jpg/.png`).
- Усі зовнішні лінки `rel="noopener noreferrer"`; посилання на `alphafleetservice.com/...` перероблені на внутрішні.

**Не додавав навмисно:** `FAQPage` (Google з серпня 2023 показує його лише авторитетним урядовим/медичним сайтам), `HowTo` (виведений), `aggregateRating`/`Review` (немає даних; сторінка `/reviews` віддає 500), `geo` (координати зі старої карти не підтверджені), `JobPosting` (нема дат публікації/завершення).

## 3. Потребує вашого рішення (знахідки в контенті)

1. **6 URL із sitemap віддають HTTP 500** на живому сайті: `/reviews`, `/truck--trailer-wash`, `/rvs-motor-home-repairs-and-service`, `/truck-wash-tacoma`, `/helpful-links`, `/cool-photos`. Їхній вміст я не мав. Не відтворюйте їх «як є»: або відновіть контент з адмінки, або 301 (`/truck--trailer-wash` та `/truck-wash-tacoma` логічно ведуть на `/truck-trailer-wash`, але перевірте).
2. **Sitemap неповний:** у ньому не було 28 живих URL (9 акцій, 10 свіжих постів, 8 пунктів меню, `/map`). У новому проєкті генеруйте `sitemap.xml` з маршрутів і `data/posts.json` (з `lastmod`).
3. **Усі 9 акцій прострочені** (дати 2017–2018, або `01-01-1970` — порожнє поле дати). Блок «Expires» я не виводжу, а детальні сторінки акцій позначив `noindex` (`page.noindex`), поки ви їх не оновите. Тексти двох акцій обрізані ще в оригіналі («Free all arou…», «Brake adgasment &»).
4. **Застарілі ціни:** `/shop-repair` ($129/год) і `/road-service-prices` ($125/год) мають напис «effective January 1, 2018». Ціни на мийку — теж без дати. Перевірте.
5. **Назва компанії.** У тексті 13 сторінок (15 згадок) було «Alpha Fleet Service(s)». З `info.txt` — це юрособа, а публічна назва (DBA) — Tacoma Truck Repair Center, тому в тілі сторінок я замінив на DBA, а `legalName` залишив лише в JSON-LD і футері. Якщо вам потрібен інший підхід — скажіть.
6. **Адреса.** Ліцензована адреса — Milton, WA 98354, а сайт скрізь пише «Tacoma». У тексті є і «located in Milton», і «located in Tacoma» (`/now-hiring`). Для локального SEO NAP має збігатися з Google Business Profile — оберіть одне формулювання міста для адреси; «Tacoma» лишається як зона обслуговування.
7. **Блог.** Дамп із sitemap містив 10 *старих* шаблонних постів («Car repair in Seattle» тощо, майже однакові, без дат) — я їх **не** включив; взяв 10 найновіших із `/blog` (червень–грудень 2023). У всіх 10 свіжих постах зображення **підвантажуються з чужих сайтів** (assets.website-files.com, cdn.shopify.com, cottrill.ca, extramiletx.com, i0.wp.com, img.fleetmaintenance.com, ustruck.com, www.fueloyal.com, www.pensketruckrental.com, www.tafensw.edu.au). Це hotlinking (і питання прав), тож у `media-manifest.json` вони позначені `external: true` — їх треба замінити своїми. Також перевірте оригінальність текстів: частина виглядає як узята з інших сайтів, а дубльований/неунікальний контент шкодить ранжуванню.
8. **4 порожні сторінки** (лише заголовок): `/24-hour-emergency-service-in-dfw-metroplex-area`, `/fleet-maintenance-and-repair-at-your-location`, `/very-well-qualified-automotive-service-technicians`, `/seriously-committed-to-diesel-engine-trucks`. Не створював для них шаблони, у `redirects.json` — 301 на `/why-choose-us` (туди ж ведуть пункти меню). Окрім того, мітки меню не збігаються зі змістом: `/autos-light-trucks` підписана «Fleet Preventive Maintenance», а заголовок — про авто; `/heavy-duty-towing` — «Towing».
9. **Зображення без alt:** 19 шт. (список у `media-manifest.json`, поле `alt` порожнє). Для картинок у `tools.picture(..., { alt: "" })` треба вписати опис.
10. **Карта на `/contact`:** старий embed із pin «Alpha Fleet Services»; перегенеруйте з Google Business Profile.
11. **Текст** місцями переспамлений ключовими словами («truck repair Tacoma» у кожному реченні головної). Виправлено лише очевидні помилки (Perterbuilt, equiptment, techniciansof, servicesin, vehile, convinient, guarentee, adjusment, подвійні `««»»`, літерал `&nbsp`). Переписувати копірайт варто окремо.
12. `h1` головної змінено на «Diesel Truck & Trailer Repair in Tacoma, WA» (було «Tacoma WA Truck Repair Center»).

## 4. Відповіді на питання з info.txt

**SPA чи окремі сторінки?** Окремі сторінки з серверним рендером (те, що ви й плануєте з EJS). Для сайту на ~50 сторінок, де головна мета — органіка й швидкість, SPA нічого не додає: кожен URL має віддавати готовий HTML зі своїми `title`/`canonical`/JSON-LD, без залежності від JS (кращі LCP/INP, простіше індексування). Плавні переходи між сторінками можна додати CSS-ом (`@view-transition`), без SPA.

Рекомендована організація:
- `partials` (head/header/footer/breadcrumbs) + `data/*.json` (меню, пости) — вже в архіві; один шаблон на тип сторінки. **Пости блогу краще рендерити одним `blog-post.ejs`** з `data/posts` (Markdown/JSON), а не 10+ окремими файлами — я згенерував окремі файли лише щоб зберегти поточний контент.
- Маршрути: `app.get(path, (req, res) => res.render(view, { configs, nav, tools, ... }))`; `sitemap.xml` і `robots.txt` — зі списку маршрутів; окремі 404 і 500 сторінки; 301 з `redirects.json`; одна політика слешів і `www`/`http` → https на рівні сервера.
- **Не змінюйте URL-адреси** існуючих сторінок (це збереже позиції); меню можна спростити, не чіпаючи слагів: Services (хаб) · 24/7 Roadside & Towing · Rates & Specials · About (staff, community, hours) · Blog · Contact, плюс помітна кнопка Call / Request appointment.
- Сторінка-хаб «What We Service» → картки послуг; «Why Choose Us» — одна сторінка, а не 6 (4 з них порожні).

**Медіа.** Ваш `<picture>` із `avif → webp → img` — правильна схема. Що поліпшити (реалізовано в `lib/tools.js`):
- додати `sizes` (без нього браузер вважає 100vw і бере завелике зображення);
- додати `width`/`height` (проти CLS; значення можна записати в `media-manifest`/`sharp` при конвертації);
- `fetchpriority="high"` — лише на одному LCP-зображенні сторінки, решта — `loading="lazy" decoding="async"`;
- ширину 2560 лишати тільки для full-width hero; для контентних картинок достатньо 640–1280/1920;
- `String(w).replace(/\D/g, "")` у вашому `getSrcset` зайве, `w` уже число.

**`<head>`.** Ваша структура ок; що виправлено у `head.ejs`: `og:url`/`canonical` тепер на кожній сторінці свої (а не головна); `og:image` — абсолютний URL, 1200×630 (300×187 замало для превʼю); додано `og:image:alt`, `og:locale`, `robots`; reCAPTCHA лише на формах; `title`/`description` задаються в `page`, а не const-ами в самому `<head>`. Мінімум, який треба створити: `/og/default-1200x630.jpg`, `/favicon.ico`, `/icon.svg`, `/apple-touch-icon.png`, `/site.webmanifest`, `/img/logo.svg`.

## 5. Що я НЕ перевіряв

- Реальний `ejs`: пакета не було офлайн, тож перевірив власним мінімальним рендерером (усі 52 сторінки рендеряться, JSON-LD валідний JSON, один `h1`, немає стрибків заголовків). Зробіть `npm i ejs` і прогляньте руками — особливо `header.ejs` (рекурсія меню в template literal).
- CSS, JS меню/форм, Resend, відправлення reCAPTCHA-токена — не входили.
- Валідація в Google Rich Results Test / Search Console. Після запуску: подайте новий sitemap, перевірте покриття, Core Web Vitals (LCP, INP, CLS) і що 301 працюють.
- Зображення не конвертовані (мережі немає): `media-manifest.json` — карта «старий файл → нова папка»; ширини `640/960/1280/1920` в avif/webp треба згенерувати.

## 6. Чернетки `title` / `description`

Ключові сторінки я писав вручну, решту — з першого абзацу контенту; всі варто прочитати очима. Довжина — у межах, де Google зазвичай не обрізає.

| Шлях | Title | Description |
|---|---|---|
| `/` | Truck & Trailer Repair in Tacoma, WA | Tacoma Truck Repair Center | Full-service diesel truck and trailer repair in Milton/Tacoma, WA since 2008. ASE certified technicians, DPF/DEF service, reefer repair and 24-hour roadside assistance. |
| `/about` | About Us | Tacoma Truck Repair Center | Tacoma Truck Repair Center is a full-service diesel truck and trailer repair shop in Milton, WA. Meet the company behind the service. |
| `/why-choose-us` | Why Choose Us | Tacoma Truck Repair Center | Why fleets and owner-operators choose Tacoma Truck Repair Center: 24/7 service, ASE certified technicians, all truck brands and an 18-month, 18,000-mile warranty. |
| `/company-profile` | Company Profile | Tacoma Truck Repair Center | Tacoma Truck Repair Center is a well-established heavy-duty diesel truck and trailer repair company located in Milton, WA. |
| `/meet-our-staff` | Meet Our Staff | Tacoma Truck Repair Center | Meet the managers and diesel technicians of Tacoma Truck Repair Center. |
| `/our-community` | Our Community | Tacoma Truck Repair Center | Tacoma Truck Repair Center serves the Greater Seattle Area from Milton, WA. Follow us on Facebook and Instagram. |
| `/dpf-cleaning-prices` | DPF Cleaning Prices in Tacoma | TTRC | DPF cleaning in two stages: air-knife cleaning and thermal cleaning (baking) at Tacoma Truck Repair Center. |
| `/shop-repair` | Shop Labor Rate & Services | TTRC | Standard shop labor rate and the truck and trailer services offered by the certified technicians at Tacoma Truck Repair Center. |
| `/road-service-prices` | Road Service & Tow Truck Rates | TTRC | Road service and tow truck rates from Tacoma Truck Repair Center, including after-hours, weekend and holiday rates. |
| `/what-we-service` | Truck & Trailer Services in Tacoma, WA | TTRC | Truck and trailer repair and maintenance in Tacoma and Milton, WA: engines, transmissions, DPF/DEF, reefers, welding and more. |
| `/medium-heavy-duty-trucks` | Heavy-Duty Truck Repair in Tacoma, WA | TTRC | Heavy-duty, commercial and semi truck repair in Tacoma, WA by ASE certified technicians. Maintenance, engine and transmission service. |
| `/autos-light-trucks` | Fleet Preventive Maintenance | Tacoma Truck Repair Center | All fleets need to maintain their vehicles and equipment in order to provide safe, efficient and reliable performance, as well as have their vehicles… |
| `/carrier-refrigeration-service` | Carrier Refrigeration Service & Repair in Tacoma | TTRC | Carrier refrigeration unit service and repair for trucks and trailers in Tacoma, WA. |
| `/thermo-king-refrigeration-service-tacoma` | Thermo King Refrigeration Repair in Tacoma | TTRC | Thermo King refrigeration unit service and repair for refrigerated trucks and trailers in Tacoma, WA. |
| `/refrigerated-trailer-and-reefer-repair-tacoma` | Refrigerated Trailer & Reefer Repair in Tacoma | TTRC | Service and repair of refrigerated trailers, reefer units and their refrigeration and heating systems in Tacoma, WA. |
| `/def-system-service-and-repair-tacoma` | DEF System Service & Repair in Tacoma | TTRC | DEF system service and repair for diesel trucks in Tacoma, WA, plus diesel exhaust filter cleaning. |
| `/dpf-filter-service-and-repair-in-tacoma` | DPF Filter Service & Cleaning in Tacoma | TTRC | Diesel particulate filter (DPF) service in Tacoma, WA: regeneration, cleaning and repair for heavy-duty trucks. |
| `/aluminium-welding-trucks-tacoma` | Aluminum & Steel Truck Welding in Tacoma | TTRC | Aluminum and steel welding for trucks in Tacoma, WA at better prices and with faster turnaround than dealerships. |
| `/trailer-service-and-repair` | Trailer Repair & Service in Tacoma, WA | TTRC | Quality trailer repair and service in Tacoma, WA from the certified technicians at Tacoma Truck Repair Center. |
| `/24-hour-truck-service` | 24-Hour Truck Roadside Assistance in Tacoma | TTRC | 24-hour truck roadside assistance in Tacoma and Seattle: tires, coolant leaks, brakes, belts and more. Call for a fast response. |
| `/heavy-duty-towing` | Heavy-Duty Towing in Tacoma, WA | TTRC | Heavy-duty towing in Tacoma, WA from Tacoma Truck Repair Center, serving the community since 2008. |
| `/specials` | Truck Repair Specials & Coupons | Tacoma Truck Repair Center | Coupons and discounts on oil changes, brakes, filters, batteries and inspections for trucks at Tacoma Truck Repair Center. |
| `/now-hiring` | Heavy-Duty Repair Shop Manager Job | TTRC | Tacoma Truck Repair Center is hiring a manager for its heavy-duty truck repair shop in Tacoma, WA. |
| `/why-work-here` | Heavy-Duty Diesel Mechanic Job in Tacoma | TTRC | Family-owned heavy-duty diesel truck and trailer repair shop is hiring an experienced semi-truck mechanic in Tacoma, WA. |
| `/employment` | Careers & Employment | Tacoma Truck Repair Center | Job openings at Tacoma Truck Repair Center, an Equal Opportunity Employer. |
| `/our-hours` | Business Hours | Tacoma Truck Repair Center | Shop hours Monday–Friday, 8 a.m.–6 p.m. After-hours roadside assistance is available 24 hours, Monday–Sunday. |
| `/appointment` | Book a Service Appointment | Tacoma Truck Repair Center | Request a service appointment for your truck or trailer. Send the form and our service advisor will confirm a time. |
| `/contact` | Contact & Directions | Tacoma Truck Repair Center | Call, email or visit Tacoma Truck Repair Center at 7402 Pacific Hwy E, Milton, WA. Shop hours Monday–Friday 8 a.m.–6 p.m., 24-hour roadside assistance. |
| `/blog/healthy-habits-on-the-road-tips-for-truck-driver-wellness` | Healthy Habits on the Road: Tips for Truck Driver Wellness | Life on the open road brings with it a unique set of challenges, and for truck drivers, maintaining personal wellness can often take a backseat to long… |
| `/blog/the-role-of-professional-truck-repair-shops` | The Role of Professional Truck Repair Shops | TTRC | When you're on the road, whether you're an owner-operator or part of a fleet, the last thing you want is to encounter mechanical issues with your truck. |
| `/blog/transmission-and-clutch-care-tips-for-your-truck` | Transmission and Clutch Care Tips for Your Truck | TTRC | Your truck's transmission and clutch are essential components that play a crucial role in your vehicle's performance. |
| `/blog/ensuring-your-truck-is-ready-for-the-road-vital-inspections-for-all-truckers` | Ensuring Your Truck is Ready for the Road: Vital Inspections for All Truckers | When you're out on the highway, your semi-truck isn't just a mode of transport; it's your livelihood. |
| `/blog/truck-repair-welding-techniques-and-applications` | Truck Repair Welding Techniques and Applications | TTRC | In the world of truck maintenance, welding is an essential art form that involves much more than merely putting two pieces of metal together. |
| `/blog/diy-vs-professional-oil-changes-weighing-the-pros-and-cons-for-truck-owners` | DIY vs. Professional Oil Changes: Weighing the Pros and Cons for Truck Owners | Regular oil changes are essential for maintaining the performance and longevity of your truck's engine. |
| `/blog/common-problems-with-trailer-repair-and-how-to-fix-them` | Common Problems with Trailer Repair and How to Fix Them | TTRC | Trailers are necessary for moving goods, machinery, and cargo, but just like any other vehicle, they may become worn out and need upkeep and repairs. |
| `/blog/managing-truck-engine-overheating` | Managing Truck Engine Overheating | Tacoma Truck Repair Center | Overheating in truck engines is a frequent issue that can result in expensive repairs and unanticipated downtime. |
| `/blog/seasonal-changes-and-your-truck-important-maintenance-advice` | Seasonal Changes and Your Truck: Important Maintenance Advice | Truck owners and drivers must modify their maintenance schedules when the seasons change to keep their vehicles in top working order. |
| `/blog/truck-upgrades-and-accessories-improving-performance-and-comfort` | Truck Upgrades and Accessories: Improving Performance and Comfort | Trucks are adaptable workhorses that can handle a range of duties and situations. |
| `/specials/air-filter-replacement` | Air Filter Replacement Special | Tacoma Truck Repair Center | $15 off an air filter purchase plus free engine/cabin air filter replacement at Tacoma Truck Repair Center. |
| `/specials/brake-shoes-replacement` | Brake Shoes Replacement Special | Tacoma Truck Repair Center | Brake Shoes Replacement special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/holiday-oil-change-discount` | Holiday Oil Change Discount Special | TTRC | Holiday Oil Change Discount special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/free-computer-scan-of-your-truck` | Free computer scan of your truck! Special | TTRC | Free computer scan of your truck! special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/4-volvo-batteries--free-installation-` | 4 VOLVO batteries + free Installation Special | TTRC | 4 VOLVO batteries + free Installation special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/antifreeze-replacement` | Antifreeze replacement Special | Tacoma Truck Repair Center | Antifreeze replacement special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/dot-inspection` | D.O.T. Inspection Special | Tacoma Truck Repair Center | D.O.T. Inspection special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/oil-change` | Oil Change Special | Tacoma Truck Repair Center | Oil Change special offer for trucks at Tacoma Truck Repair Center. |
| `/specials/clutch-adjusment` | Clutch adjustment Special | Tacoma Truck Repair Center | Clutch adjustment special offer for trucks at Tacoma Truck Repair Center. |
| `/rates` | Truck Repair Rates | Tacoma Truck Repair Center | Shop labor, road service and DPF cleaning rates at Tacoma Truck Repair Center. |
| `/truck-trailer-wash` | Truck & Trailer Wash in Tacoma, WA | Tacoma Truck Repair Center | Truck, trailer and bus wash plus cab detailing in Tacoma, WA. Prices from $80, service at your location available. |
| `/very-easy-and-convenient-for-autos-and-trucks` | 24/7/365 Truck Service | Tacoma Truck Repair Center | From scheduled maintenance to engine and transmission overhauls, Tacoma Truck Repair Center services all makes and models of diesel trucks and trailers. |
| `/18-month-18000-mile-warranty` | 18-Month, 18,000-Mile Warranty | Tacoma Truck Repair Center | Full-service heavy-duty diesel truck and trailer repair in Milton, WA since 2008, serving the Greater Seattle area. |
