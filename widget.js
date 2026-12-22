// Avera Aire · widget para Scriptable (inicio y pantalla bloqueada)
const BASE = "__URL__";
const COL = ["#34c759", "#ffcc00", "#ff9500", "#ff3b30", "#af52de", "#8e3b46"];
const CAT = ["Buena", "Moderada", "Mala para sensibles", "Mala", "Muy mala", "Peligrosa"];
const AIR = ["bueno", "regular", "malo para sensibles", "malo", "muy malo", "peligroso"];
const LIM = [9, 35.4, 55.4, 125.4, 225.4];
const lvl = (pm) => { const k = LIM.findIndex((x) => pm <= x); return k < 0 ? 5 : k; };
const fam = config.widgetFamily || "medium";

const qp = (typeof args !== "undefined" && args.queryParameters) || {};
if (qp.do === "turbo") {
  let msg = "No hay conexión con el purificador.";
  try { const r = new Request(BASE + "&do=turbo"); r.timeoutInterval = 20; msg = await r.loadString(); } catch (e) { /* sin red */ }
  const al = new Alert(); al.title = "Turbo"; al.message = msg; al.addAction("Listo"); await al.present();
}

let d = null;
try {
  const r = new Request(BASE + "&do=json");
  r.timeoutInterval = 15;
  d = await r.loadJSON();
  if (!d || !d.ok) d = null;
} catch (e) { d = null; }
const fm = FileManager.local();
const cache = fm.joinPath(fm.documentsDirectory(), "avera-widget.json");
if (d) fm.writeString(cache, JSON.stringify(d));
else if (fm.fileExists(cache)) { try { d = JSON.parse(fm.readString(cache)); d.old = true; } catch (e) { d = null; } }

const pm = d && typeof d.pm === "number" && d.pm > 0 ? d.pm : null; // 0 = acaba de prenderse y todavía no mide
const k = pm == null ? -1 : lvl(pm);
const ac = new Color(k < 0 ? "#8e8e93" : COL[k]);
const ink = new Color("#000000"), gray = new Color("#8e8e93"), track = new Color("#e9e9ee");
const hm = (t) => { const x = new Date(t * 1000); return x.getHours() + ":" + String(x.getMinutes()).padStart(2, "0"); };
function stateTxt() {
  if (!d) return "Sin conexión";
  if (!d.online) return "Sin señal";
  if (!d.on) return "Apagado";
  if (d.boost) return "Turbo hasta " + hm(d.boost);
  if (d.mode === "sleep") return "Sueño";
  if (d.mode === "auto") return "Auto · vel. " + d.speed;
  return "Velocidad " + d.speed;
}
function ring(size, frac, lw, color) {
  const c = new DrawContext();
  c.size = new Size(size, size); c.opaque = false; c.respectScreenScale = true;
  const arc = (a0, a1, col) => {
    const p = new Path(), r = size / 2 - lw / 2, m = size / 2, pts = [];
    const n = Math.max(2, Math.round((a1 - a0) / 3));
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; pts.push(new Point(m + r * Math.cos(a), m + r * Math.sin(a))); }
    p.addLines(pts); c.addPath(p); c.setStrokeColor(col); c.setLineWidth(lw); c.strokePath();
  };
  arc(135, 405, track);
  if (frac > 0) arc(135, 135 + 270 * Math.min(1, frac), color);
  return c.getImage();
}
function bars(wd, ht) {
  const c = new DrawContext();
  c.size = new Size(wd, ht); c.opaque = false; c.respectScreenScale = true;
  const h = (d && d.h24) || [], n = 24, bw = wd / n;
  const mx = Math.max(20, ...h.map((x) => x[1])) * 1.08;
  for (let i = 0; i < n; i++) {
    // cada barra es una hora del reloj; las horas apagadas quedan vacías en su lugar
    const e = Math.floor(Date.now() / 3600e3) * 3600 - (n - 1 - i) * 3600;
    const p = h.find((x) => x[0] === e && x[1] > 0);
    const v = p ? p[1] : null;
    const bh = v == null ? 3 : Math.max(3, v / mx * ht);
    const path = new Path();
    path.addRoundedRect(new Rect(i * bw + 1, ht - bh, Math.max(1, bw - 2), bh), 1.5, 1.5);
    c.addPath(path); c.setFillColor(v == null ? track : new Color(COL[lvl(v)])); c.fillPath();
  }
  return c.getImage();
}
function txt(st, s, font, color, lines) { const t = st.addText(s); t.font = font; t.textColor = color; if (lines) t.lineLimit = lines; return t; }
function gauge(st, size) {
  const g = st.addStack();
  g.size = new Size(size, size);
  g.backgroundImage = ring(size, pm == null ? 0 : Math.max(0.04, pm / 60), Math.round(size / 10), ac);
  g.layoutVertically(); g.centerAlignContent();
  g.addSpacer();
  const r1 = g.addStack(); r1.addSpacer(); txt(r1, pm == null ? "--" : String(Math.round(pm)), Font.semiboldRoundedSystemFont(Math.round(size * 0.34)), ink); r1.addSpacer();
  const r2 = g.addStack(); r2.addSpacer(); txt(r2, "PM2.5", Font.mediumSystemFont(Math.round(size * 0.12)), gray); r2.addSpacer();
  g.addSpacer();
}

const w = new ListWidget();
w.refreshAfterDate = new Date(Date.now() + 10 * 60e3);

if (fam === "accessoryCircular") {
  w.addAccessoryWidgetBackground = true;
  const a = w.addStack(); a.addSpacer(); txt(a, pm == null ? "--" : String(Math.round(pm)), Font.semiboldRoundedSystemFont(22), Color.white()); a.addSpacer();
  const b = w.addStack(); b.addSpacer(); txt(b, "PM2.5", Font.mediumSystemFont(9), Color.white()); b.addSpacer();
} else if (fam === "accessoryRectangular") {
  txt(w, pm == null ? "Aire sin lectura" : "Aire " + AIR[k], Font.semiboldSystemFont(14), Color.white(), 1);
  txt(w, "PM2.5 " + (pm == null ? "--" : Math.round(pm)) + (d && d.out != null ? " · afuera " + d.out : ""), Font.systemFont(13), Color.white(), 1);
  txt(w, stateTxt(), Font.systemFont(13), Color.white(), 1);
} else if (fam === "accessoryInline") {
  txt(w, pm == null ? "Aire sin lectura" : "Aire " + AIR[k] + " · " + Math.round(pm), Font.systemFont(13), Color.white(), 1);
} else {
  w.backgroundColor = Color.white();
  w.setPadding(14, 14, 14, 14);
  const top = w.addStack(); top.centerAlignContent();
  txt(top, d ? d.room : "Avera", Font.semiboldSystemFont(14), ink, 1);
  top.addSpacer();
  txt(top, "●", Font.systemFont(9), d && d.online && d.on ? new Color("#34c759") : gray);
  w.addSpacer(8);
  if (fam === "small") {
    const row = w.addStack(); row.centerAlignContent();
    gauge(row, 66);
    row.addSpacer(10);
    const col = row.addStack(); col.layoutVertically();
    txt(col, pm == null ? "Sin lectura" : CAT[k], Font.semiboldSystemFont(14), k < 0 ? gray : ink, 3);
    w.addSpacer();
    txt(w, stateTxt(), Font.systemFont(12), gray, 1);
    txt(w, (d && d.out != null ? "Afuera " + d.out : "Avera Aire") + (d && d.old ? " · sin actualizar" : ""), Font.systemFont(12), gray, 1);
  } else {
    const row = w.addStack();
    const left = row.addStack(); left.layoutVertically();
    gauge(left, 84);
    left.addSpacer(6);
    txt(left, pm == null ? "Sin lectura" : CAT[k], Font.semiboldSystemFont(13), k < 0 ? gray : ink, 1);
    row.addSpacer(14);
    const right = row.addStack(); right.layoutVertically();
    txt(right, "Últimas 24 h", Font.mediumSystemFont(12), gray);
    right.addSpacer(4);
    right.addImage(bars(170, 44));
    right.addSpacer(8);
    const info = [stateTxt()];
    if (d && d.out != null) info.push("afuera " + d.out);
    if (d && typeof d.filter === "number") info.push("filtro " + d.filter + "%");
    txt(right, info.join(" · "), Font.systemFont(12), gray, 2);
    right.addSpacer(8);
    if (d && d.online) {
      const tb = right.addStack();
      tb.backgroundColor = d.boost ? new Color("#ff9500") : new Color("#007aff");
      tb.cornerRadius = 12; tb.setPadding(5, 12, 5, 12);
      tb.url = "scriptable:///run/" + encodeURIComponent(Script.name()) + "?do=turbo";
      txt(tb, d.boost ? "Turbo activo" : "Turbo 30 min", Font.semiboldSystemFont(13), Color.white());
    }
  }
}

Script.setWidget(w);
if (!config.runsInWidget) { if (fam === "small") await w.presentSmall(); else await w.presentMedium(); }
Script.complete();
