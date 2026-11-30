// Site bir alt klasörde yayınlanabilir (ör. GitHub Pages: /misk/). Kodda varlık yolları kökten ('/konsept/..') yazılı;
// bu yardımcı onları yayın tabanına çevirir. three.js yükleyicileri için de genel olarak uygulanır (main.jsx).
const TABAN = import.meta.env.BASE_URL || '/'
export const yol = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith(TABAN) ? TABAN + p.slice(1) : p)
