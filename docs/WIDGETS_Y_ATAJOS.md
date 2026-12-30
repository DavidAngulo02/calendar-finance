# Widgets y accesos rápidos (iOS y Android)

Como **Calendar Finance** es una PWA Zero-Knowledge (todo cifrado en el dispositivo), existen 3 formas de tener accesos rápidos y widgets sin exponer tus datos en servidores:

## 1. Atajos integrados de la PWA (disponibles hoy)
Mantén presionado el ícono de **Calendar Finance** en tu pantalla de inicio (Android/Chrome) o úsalos desde la app **Atajos (iOS)**:

- **Registro rápido (texto / voz / ticket):** `https://calendar-finance-liart.vercel.app/?action=quick-add`
- **Nuevo pago / gasto:** `https://calendar-finance-liart.vercel.app/?action=new-expense`
- **Nuevo ingreso:** `https://calendar-finance-liart.vercel.app/?action=new-income`
- **Ver estadísticas:** `https://calendar-finance-liart.vercel.app/?tab=stats`

## 2. Resumen para Widget / Scriptable (iOS) o KWGT (Android)
En **Bóveda → Recordatorios, widgets y respaldos → Copiar JSON de widget**, la app genera en tu dispositivo un resumen compacto en JSON (`monthTotal`, `monthIncome`, `monthRemaining`, `nextDueTitle`, `nextDueDate`, `savingsGoalsCount`). Puedes pegarlo en **Scriptable** (iOS) o importarlo en **KWGT** (Android) para mostrar tu próximo pago en pantalla de bloqueo.

### Ejemplo rápido en Scriptable (iOS)
```js
// Lee el JSON copiado desde Calendar Finance o guardado en iCloud Drive
const fm = FileManager.iCloud();
const path = fm.joinPath(fm.documentsDirectory(), "calendar-finance-widget.json");
const data = fm.fileExists(path) ? JSON.parse(fm.readString(path)) : {
  monthRemaining: 0, currency: "MXN", nextDueTitle: "Sin pendientes", nextDueDate: ""
};
const w = new ListWidget();
w.backgroundColor = new Color("#08090C");
const title = w.addText("Calendar Finance");
title.textColor = new Color("#10B981");
title.font = Font.boldSystemFont(11);
const amt = w.addText(`$${Number(data.monthRemaining).toFixed(0)} ${data.currency}`);
amt.textColor = Color.white();
amt.font = Font.boldSystemFont(22);
w.addText(`Próximo: ${data.nextDueTitle}`).textColor = new Color("#A1A1AA");
w.url = "https://calendar-finance-liart.vercel.app/?action=quick-add";
Script.setWidget(w);
Script.complete();
```

## 3. Widgets nativos (WidgetKit / Android Glance) con Capacitor
iOS y Android no permiten que una PWA pura renderice widgets nativos en pantalla de bloqueo sin contenedor nativo. Si más adelante quieres publicar una app en tu teléfono con Xcode o Android Studio:

1. Instala `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios` y `@capacitor/android`.
2. Apunta `webDir` a `dist` (`npm run build && npx cap sync`).
3. Usa el snapshot local generado por `WidgetSnapshotService.build()` para escribirlo en **App Group (`UserDefaults`)** en iOS o **SharedPreferences** en Android y refrescar tu extensión WidgetKit / Glance.
