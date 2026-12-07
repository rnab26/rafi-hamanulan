// Contrôle d'affichage sur téléphone, dans CHAQUE langue (règle de Raphaël du 25 nov. 2026 : une traduction plus longue
// ne doit rien faire déborder ni chevaucher). Pages publiques de public/ (hébreu, -fr, -en) sur 360x740 (étroit) et 384x700 (court).
// Lancer : node _build/check_layout.js   (Playwright ou playwright-core ; sur le PC : CHROME_PATH = Edge). Code 1 si problème.
// Vérifie : pas de défilement horizontal, en-tête sans chevauchement (logo / langues / téléphone / menu), titre h1 entièrement
// visible sous l'en-tête, barre du bas sans débordement, sélecteur de langue présent. Google (gtag) est bloqué : aucune fausse visite.
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const fs = require('fs'), path = require('path');
const PUB = path.join(__dirname, '..', 'public');
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const files = fs.readdirSync(PUB).filter(f => f.endsWith('.html') && !f.startsWith('404') && (!only || only.test(f)));
(async () => {
  const b = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const problems = [];
  for (const [w, h] of [[360, 740], [384, 700]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.route(/googletagmanager|google-analytics|doubleclick|ntfy\.sh/, r => r.abort());
    const p = await ctx.newPage();
    for (const f of files) {
      await p.goto('file:///' + path.join(PUB, f).split(path.sep).join('/'));
      const r = await p.evaluate(() => {
        const out = [], box = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
        if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`défilement horizontal (${document.documentElement.scrollWidth}px)`);
        const parts = ['.hd .logo', '.hd .lngs', '.hd .pill', '.hd .nav summary'].map(s => [s, box(s)]).filter(x => x[1]);
        for (let i = 0; i < parts.length; i++) {
          const [s, a] = parts[i];
          if (a.left < -1 || a.right > innerWidth + 1) out.push(`${s} sort de l'écran`);
          for (let j = i + 1; j < parts.length; j++) { const [s2, c] = parts[j];
            if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom && c.top < a.bottom) out.push(`chevauchement ${s} / ${s2}`); }
        }
        const hd = box('.hd'), h1 = box('h1');
        if (hd && hd.height > 64) out.push(`en-tête trop haut (${Math.round(hd.height)}px, texte sur 2 lignes ?)`);
        if (h1 && h1.right > innerWidth + 1) out.push('titre h1 coupé à droite');
        if (h1 && hd && h1.top < hd.bottom - 1 && h1.top > 0) out.push('titre h1 sous l\'en-tête');
        document.querySelectorAll('.bar .btn, .hero .cta .btn').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push(`bouton trop étroit : « ${e.textContent.trim()} »`); });
        if (!document.querySelector('.lngs a') || !document.querySelector('.flang')) out.push('sélecteur de langue absent');
        return out;
      });
      r.forEach(x => problems.push(`${f} @${w}x${h} : ${x}`));
    }
    await ctx.close();
  }
  await b.close();
  if (problems.length) { console.log('PROBLÈMES D\'AFFICHAGE :'); problems.forEach(x => console.log(' -', x)); process.exit(1); }
  console.log(`OK – ${files.length} pages × 2 tailles d'écran, sans débordement ni chevauchement`);
})();
