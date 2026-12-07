// Versions française et anglaise des illustrations des guides (7 déc. 2026) : même dessin, légende traduite.
// Sortie : public/img/ill-<guide>-fr.webp et -en.webp (800x600). Lancer : node _build/ill/render_lang.js
// Playwright ou playwright-core (sur le PC : CHROME_PATH = Edge). Encodage WebP par le navigateur (pas besoin de PIL).
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const fs = require('fs'), path = require('path');
const CAPTIONS = {   // texte hébreu exact -> [français, anglais]
  'אחרי פריצה לדירה': ['Après un cambriolage', 'After a break-in'],
  'מפתח שבור במנעול': ['Clé cassée dans la serrure', 'Key broken in the lock'],
  'ישן': ['Ancien', 'Old'], 'חדש': ['Neuf', 'New'], 'החלפת צילינדר': ['Changer le cylindre', 'Cylinder replacement'],
  'טראח!': ['Clac !', 'Slam!'], 'המפתח נשאר בפנים': ['Les clés sont dedans', 'Keys left inside'],
  'ננעלתם מחוץ לבית': ['Bloqué dehors', 'Locked out'],
  'שכחתם את קוד הכספת': ['Code du coffre oublié', 'Forgot the safe code'],
  'המפתח לא מסתובב': ['La clé ne tourne pas', 'The key won’t turn'],
};
(async () => {
  const dir = __dirname, out = path.join(dir, '../../public/img');
  const font = fs.readFileSync(path.join(dir, '../../public/fonts/rubik-latin.woff2')).toString('base64');
  const b = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
    for (const [i, lang] of [[0, 'fr'], [1, 'en']]) {
      let svg = fs.readFileSync(path.join(dir, f), 'utf8').replace(/ direction="rtl"/g, '');
      svg = svg.replace(/>([^<]+)<\/text>/g, (m, txt) => {
        const k = txt.trim(); if (!/[֐-׿]/.test(k)) return m;
        if (!CAPTIONS[k]) throw new Error(`légende sans traduction dans ${f} : ${k}`);
        return '>' + CAPTIONS[k][i] + '</text>';
      });
      await p.setContent(`<style>@font-face{font-family:Rubik;font-weight:400 900;src:url(data:font/woff2;base64,${font})}body{margin:0}</style>${svg}`);
      await p.evaluate(() => document.fonts.ready);
      // légende plus longue qu'en hébreu : on réduit la taille pour qu'elle tienne dans le bandeau (520 px de texte au plus)
      await p.evaluate(() => document.querySelectorAll('text[font-size="46"]').forEach(t => {
        let fs = 46; while (t.getComputedTextLength() > 520 && fs > 26) { fs -= 2; t.setAttribute('font-size', fs); } }));
      const png = (await p.screenshot({ type: 'png' })).toString('base64');
      const webp = await p.evaluate(async (d) => { const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode();
        const c = document.createElement('canvas'); c.width = 800; c.height = 600; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', 0.88); }, png);
      const dest = path.join(out, `ill-${f.replace('.svg', '')}-${lang}.webp`);
      fs.writeFileSync(dest, Buffer.from(webp.split(',')[1], 'base64'));
      console.log(path.basename(dest));
    }
  }
  await b.close();
})();
