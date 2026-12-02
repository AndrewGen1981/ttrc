# Favicon set

Файли відповідають точно цій розмітці (постав у корінь `Public/`, поруч з `server.js`):

```html
<link rel="icon" type="image/x-icon" sizes="128x128" href="/_favico128.jpg" media="(prefers-color-scheme: light)">
<link rel="icon" type="image/x-icon" sizes="128x128" href="/_favico128.png" media="(prefers-color-scheme: dark)">

<link rel="icon" href="/_favico192.jpg" sizes="192x192">

<link rel="apple-touch-icon" href="/_favico180.jpg">
<meta name="msapplication-TileImage" content="/_favico270.jpg">
```

| Файл                | Розмір  | Формат | Призначення                                   |
|---------------------|---------|--------|-----------------------------------------------|
| `_favico128.jpg`    | 128×128 | JPG    | favicon, світла тема                          |
| `_favico128.png`    | 128×128 | PNG    | favicon, темна тема                           |
| `_favico192.jpg`    | 192×192 | JPG    | favicon (загальний, без media query)          |
| `_favico180.jpg`    | 180×180 | JPG    | apple-touch-icon (iOS home screen)            |
| `_favico270.jpg`    | 270×270 | JPG    | Windows tile (msapplication-TileImage)        |

Дизайн: нейтральний абстрактний мотив "ядро + маршрутизація" (шестикутник з вузлами
навколо центральної точки) — світла версія на м'якому сірувато-білому фоні,
темна — на глибокому темно-синьому. Без сторонніх лого/copyright, підходить
як generic-заглушка для будь-якого проєкту на базі цього starter kit.

В `source/` — вихідні PNG 1024×1024 з прозорим кутами (rounded square),
з яких можна перегенерувати інші розміри чи кольори за потреби.
