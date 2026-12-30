(() => {
  const arrel = document.documentElement, $ = (s, d = document) => [...d.querySelectorAll(s)]
  const quiet = arrel.classList.contains("quiet"), calma = matchMedia("(prefers-reduced-motion: reduce)")

  // Sons: tons curts fets al moment, sense fitxers. El navegador no en deixa sentir cap fins al primer clic o tecla:
  // el motor es prepara en carregar i s'engega amb el primer gest, on sigui de la pàgina.
  let mut = false, ctx, canal, granets; try { mut = localStorage.getItem("so-2") === "no" } catch {} // «so-2»: el 28-12-2026 en Pol va demanar el so activat de sèrie i els que l'havien tret tornen a començar
  const to = (de, a, dur, vol = .1, tipus = "sine", quan = 0) => {
    const t = ctx.currentTime + quan, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = tipus; o.frequency.setValueAtTime(de, t); if (a !== de) o.frequency.exponentialRampToValueAtTime(a, t + dur)
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.004, dur / 5)); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(g).connect(canal || ctx.destination); o.start(t); o.stop(t + dur + .02)
  }
  // el mateix, amb soroll en lloc d'un to: clics, cops i aire. «puja» és el temps que triga a arribar al volum
  const aire = (dur, vol, tipus, de, a, q = 1, quan = 0, puja = .002) => {
    if (!granets) { granets = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = granets.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
    const t = ctx.currentTime + quan, o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    o.buffer = granets; f.type = tipus; f.Q.value = q; f.frequency.setValueAtTime(de, t); if (a !== de) f.frequency.exponentialRampToValueAtTime(a, t + dur)
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + puja); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(f).connect(g).connect(canal || ctx.destination); o.start(t, Math.random() * .5); o.stop(t + dur + .02)
  }
  // veu(ona, inici, durada, freqüència, volum, opcions): el mateix amb filtres i tremolors, per als sons amb més cos. Freqüència i volum: un número o punts [segons, valor]
  const soroll = () => { if (!granets) { granets = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = granets.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 } const s = ctx.createBufferSource(); s.buffer = granets; s.loop = true; return s }
  const punts = (p, x, t, corba) => { if (!Array.isArray(x)) return p.setValueAtTime(x, t); x.forEach(([s, v], i) => !i || corba === "salts" ? p.setValueAtTime(v, t + s) : corba === "exp" ? p.exponentialRampToValueAtTime(v, t + s) : p.linearRampToValueAtTime(v, t + s)) }
  const veu = (ona, quan, dura, f, vol, { filtres = [], am, fm, salts } = {}) => {
    const t = ctx.currentTime + quan, fi = t + dura, o = ona === "soroll" ? soroll() : ctx.createOscillator(), g = ctx.createGain()
    g.gain.value = 0
    if (ona !== "soroll") { o.type = ona; punts(o.frequency, f, t, salts ? "salts" : "exp") }
    punts(g.gain, Array.isArray(vol) ? vol : [[0, 0], [.002, vol], [dura, 0]], t)
    let n = o; for (const [tipus, on, q = 1] of filtres) { const x = ctx.createBiquadFilter(); x.type = tipus; x.Q.value = q; punts(x.frequency, on, t, salts === "filtre" ? "salts" : "exp"); n = n.connect(x) }
    const lfo = (hz, fondo, desti, ona = "sine") => { const m = ctx.createOscillator(), k = ctx.createGain(); m.type = ona; m.frequency.value = hz; k.gain.value = fondo; m.connect(k).connect(desti); m.start(t); m.stop(fi) }
    if (fm && o.frequency) lfo(fm[0], fm[1], o.frequency, fm[2]); if (am) { const a = ctx.createGain(); a.gain.value = 1 - am[1] / 2; lfo(am[0], am[1] / 2, a.gain, am[2]); n = n.connect(a) }
    n.connect(g).connect(canal || ctx.destination); o.start(t); o.stop(fi + .01)
  }
  const clic = (t, v, hz = 5000, d = .004) => veu("soroll", t, d, 0, v, { filtres: [["highpass", hz, .7]] })
  // una peça dura que pica: parcials que no quadren, com el metall i el plàstic de debò
  const cop = (t, v, base, d, P = [1, 2.32, 3.85, 5.1]) => P.forEach((p, i) => veu("sine", t, d / (1 + i * .55), base * p, v / (1 + i * .8)))
  // el brunzit d'un transformador: molts harmònics i un tremolor a la freqüència de la xarxa
  const brunzit = (t, d, v, V) => { const x = V || [[0, 0], [.003, v], [d - .004, v], [d, 0]]; veu("sawtooth", t, d, 120, x, { filtres: [["highpass", 260, .7], ["peaking", 2400, 1], ["lowpass", 5200, .7]], am: [120, .5] }); veu("square", t, d, 240.6, x.map(([a, b]) => [a, b * .35]), { filtres: [["bandpass", 1500, .8]] }) }
  const vidre = (t, v) => { for (const [f, k] of [[3950, 1], [6240, .5], [8900, .25]]) veu("sine", t, .07, f, v * k) }
  const rnd = (a, z) => a + Math.random() * (z - a)
  // Una màquina que pensa: un to digital seguit i tallat, un «glitch» que cau, i un raig de bips molt ràpids
  const pensa = ({ to = 1, entra = .3, fi = 2 }) => {
    const seguit = (t, d, v) => [[0, 0], [.002, v], [d - .003, v], [d, 0]], pip = (t, d, f, v) => veu("sine", t, d, f * to, seguit(t, d, v))
    if (entra) {
      for (const [a, b] of [[0, .18], [.195, .27], [.285, .33]]) for (const [f, v] of [[960, .07], [1190, .03], [2380, .015], [4551, .06], [5230, .025], [7891, .2], [11231, .08]]) if (b < .3 || f > 960) pip(a, b - a, f, v)
      const g = entra + .03
      veu("sine", g, .14, [[0, 4500 * to], [.06, 3300 * to], [.14, 420 * to]], [[0, 0], [.004, .09], [.1, .05], [.14, 0]]); veu("sine", g, .11, [[0, 2560 * to], [.05, 2000 * to], [.11, 700 * to]], [[0, 0], [.004, .1], [.11, 0]])
      veu("triangle", g + .06, .13, [[0, 9500 * to], [.07, 11800 * to], [.13, 2600 * to]], [[0, 0], [.01, .05], [.1, .05], [.13, 0]])
      for (let i = 0; i < 9; i++) veu("soroll", g + .08 + i * .017, .006, 0, .3, { filtres: [["bandpass", rnd(1500, 7000) * to, 1.2]] })
    }
    const c = entra ? entra + .22 : 0, N = [5851, 7477, 8278, 8936, 9442, 10579, 11641, 12433, 13121], PARELLA = { 5851: 7477, 7477: 12433, 8278: 10579, 8936: 11231, 9442: 7344 }
    for (let t = c, i = 0; t < fi - .03; t += .025, i++) { // les dades: una nota cada 25 mil·lèsimes, i cada dues torna a la de base
      const f = i % 2 ? N[Math.floor(rnd(0, N.length))] : 7477, v = .06 * Math.min(1, (fi - t) / .25)
      pip(t, .019, f, v); if (PARELLA[f]) pip(t, .019, PARELLA[f], v * .7)
      if (rnd(0, 1) < .55) veu("soroll", t, .003, 0, .14 * Math.min(1, (fi - t) / .25), { filtres: [["bandpass", rnd(2200, 6000) * to, 1]] })
    }
    const m = c + .36; for (let i = 0; i < 8; i++) pip(m + i * .049, .024, 2040, i === 1 || i === 4 ? .075 : .05)
    pip(m + .035, .06, 4689, .1); pip(m + .29, .055, 4689, .03)
    for (const [t, d, f] of [[c + .2, .09, 250], [c + .3, .13, 185], [c + .45, .16, 250]]) veu("sine", t, d, f * Math.max(to, .8), [[0, 0], [.03, .07], [d, 0]])
    veu("sine", c + .06, .5, 1370 * to, [[0, 0], [.03, .02], [.3, .025], [.5, 0]], { am: [40, .8, "square"] })
  }
  const peca = (d, sr) => { const b = ctx.createBuffer(1, d.length, sr), o = ctx.createBufferSource(); b.copyToChannel(d, 0); o.buffer = b; o.connect(canal || ctx.destination); o.start() }
  // Un cop de material de debò, calculat mostra a mostra: una empenta molt curta fa vibrar dotzenes de modes desordenats que moren de seguida, amb un parell de rebots petits i una mica d'habitació. Cap nota neta.
  // cops: [segons, força, mida]; greu i agut: entre quines freqüències vibra; mor: quant duren (s); pes: el cop sord de sota
  const material = (cops, { greu = 420, agut = 5200, mor = .012, pes = .5, sec = 1, rebots = 3 } = {}) => {
    const sr = 48000, L = Math.ceil((cops.at(-1)[0] + .16) * sr), d = new Float32Array(L), M = Array.from({ length: 26 }, (_, i) => [greu * (agut / greu) ** ((i + rnd(.1, .9)) / 26), rnd(.35, 1)])
    const modes = (n0, llista, v, k, tau, atac) => { for (const [f, a] of llista) {
      const w = 2 * Math.PI * f / k * rnd(.988, 1.012) / sr, t = tau * Math.min(1.25, Math.sqrt(greu * 2.2 / f)) * rnd(.7, 1.3), r = Math.exp(-1 / (t * sr)), c = 2 * r * Math.cos(w), g = v * a * rnd(.35, 1) * (Math.random() < .5 ? -1 : 1), N = Math.min(L - n0, Math.ceil(t * 7 * sr))
      let y1 = 0, y2 = -g * Math.sin(w); for (let n = 0; n < N; n++) { const y = c * y1 - r * r * y2; y2 = y1; y1 = y; d[n0 + n] += y * (n < atac ? n / atac : 1) } } }
    for (const [s, v, k = 1] of cops) for (let q = 0; q <= rebots; q++) {
      const n0 = Math.round((s + (q ? rnd(.004, .012) * q : 0)) * sr), x = q ? v * rnd(.08, .28) : v, N = Math.round(.006 * sr); let b = 0
      modes(n0, M, x * .13, k, mor, 8); if (!q && pes) modes(n0, [[165, 1], [238, .8], [311, .6]], x * .1 * pes, k, .009, 40)
      for (let n = 0; n < N && n0 + n < L; n++) { b += (rnd(-1, 1) - b) * Math.min(1, agut / 9000); d[n0 + n] += b * x * .42 * sec * Math.exp(-n / (.0011 * sr)) * Math.min(1, n / 6) }
    }
    const e = new Float32Array(L); let b = 0 // l'habitació: uns quants ecos molt fluixos i apagats
    for (const [s, g] of [[.0071, .11], [.0113, -.09], [.0167, .075], [.0239, -.06], [.0331, .045], [.0457, -.032], [.0613, .02]]) for (let n = Math.round(s * sr); n < L; n++) e[n] += d[n - Math.round(s * sr)] * g
    for (let n = 0; n < L; n++) { b += (e[n] - b) * .3; d[n] += b }
    peca(d, sr)
  }
  // Una carraca, com la del vídeo que va triar en Pol (mesurada i refeta de zero, sense cap gravació): gira molt de pressa, frena i acaba amb tocs de metall solts i brillants
  // passos: [quan cau cada toc, moment: 0 de pressa, fins a 1 frenant, d'1 a 2 tocs solts]
  const passos = (a, b, c) => { const o = []; for (let t = 0; t < a + b + c;) { const f = t < a ? 0 : t < a + b ? (t - a) / b : 1 + (t - a - b) / c; o.push([t, f]); t += f < 1 ? .0155 + .0175 * f : .039 + .016 * (f - 1) } return o }
  const DENTS = passos(0, 0, .6) // en Pol va triar només el final: els tocs solts
  const carraca = (P) => {
    const sr = 48000, L = Math.ceil((P.at(-1)[0] + .14) * sr), d = new Float32Array(L), X = [new Float32Array(L), new Float32Array(L)], roda = Float32Array.from({ length: 1600 }, () => rnd(-1, 1)) // la mateixa roda a cada toc, amb petites diferències
    let pany = 0
    for (const [t, f] of P) { const m = f < 1 ? 0 : 1, solt = m ? rnd(.5, 1.5) : rnd(.45, .8) + .15 * f, n0 = Math.round((t + (t && rnd(-1, 1) * (m ? .006 : .0016 + .002 * f))) * sr), t1 = rnd(.0008, .0014) * sr, t2 = (m ? .007 : .0055) * sr
      const clar = m ? 1 : Math.max(0, f - .45) * .9, toca = (n0, v) => { for (let n = 0; n < 1600 && n0 + n < L; n++) { const y = v * (.5 * roda[n] + .65 * rnd(-1, 1)) * (.86 * Math.exp(-n / t1) + .14 * Math.exp(-n / t2)) * Math.min(1, (n + 1) / 5); X[0][n0 + n] += y * (1 - clar); X[1][n0 + n] += y * clar } } // el metall es va aclarint a mesura que frena
      toca(n0, solt); if (Math.random() < (m ? .45 : .3)) toca(n0 + Math.round(rnd(.003, m ? .013 : .007) * sr), solt * rnd(.25, .55))
      if (m && !pany) pany = n0 }
    // la caixa: cada bus té les seves ressonàncies [freqüència, força, durada]
    const caixa = [[[265, .22, .006], [520, .12, .004], [1010, .2, .002], [1900, .14, .0015], [5500, .3, .0008]], [[2850, .07, .002], [4150, .07, .002], [5650, .1, .002], [8300, .08, .002], [11050, .34, .004], [13400, .16, .003]]]
    X.forEach((x, m) => { for (const [f0, a, dur] of caixa[m]) { const w = 2 * Math.PI * f0 * rnd(.99, 1.01) / sr, k = Math.exp(-1 / (dur * sr)), p = 2 * k * Math.cos(w), g = a * .3 * Math.sin(w); let y1 = 0, y2 = 0; for (let n = 0; n < L; n++) { const y = x[n] * g + p * y1 - k * k * y2; y2 = y1; y1 = y; d[n] += y } }
      let l = 0, u = 0; for (let n = 0; n < L; n++) { l += (x[n] - l) * (m ? .42 : .3); if (m) d[n] += (x[n] - l) * .62 + l * .1; else { u += (l - u) * .02; d[n] += (l - u) * .3 + (x[n] - u) * .58 } } })
    if (pany) for (const [f, a, dur] of [[190, .5, .02], [325, .4, .014], [540, .25, .009]]) for (let n = 0; n < .1 * sr && pany + n < L; n++) d[pany + n] += a * .35 * Math.sin(2 * Math.PI * f * n / sr) * Math.exp(-n / (dur * sr)) * Math.min(1, n / 60) // quan frena, la peça s'encaixa
    const e = new Float32Array(L); let b = 0, pic = 0
    for (const [s, g] of [[.0061, .14], [.0097, -.11], [.0149, .09], [.0227, -.065], [.0341, .045], [.0503, -.03]]) for (let n = Math.round(s * sr); n < L; n++) e[n] += d[n - Math.round(s * sr)] * g
    for (let n = 0; n < L; n++) { b += (e[n] - b) * .5; d[n] += b; pic = Math.max(pic, Math.abs(d[n])) }
    for (let n = 0; n < L; n++) d[n] = .8 * Math.tanh(1.5 * d[n] / pic) / Math.tanh(1.5) * Math.min(1, (L - n) / 960) // els tocs més forts s'arrodoneixen i el volum queda igual cada vegada
    peca(d, sr)
  }
  // Un tap que surt: una pujada curta i, a UP segons, el «pop»
  const UP = .28
  const tap = () => {
    material([[UP, .5]], { greu: 420, agut: 2200, mor: .005, pes: .2, sec: .7, rebots: 0 })
    veu("sine", UP, .05, [[0, 330], [.018, 520], [.05, 560]], [[0, 0], [.002, .34], [.014, .13], [.05, 0]])
  }
  const estira = (v = 1) => { for (const [k, a] of [[1, .13], [2, .035]]) veu("sine", 0, UP, [[0, 135 * k], [UP * .6, 190 * k], [UP, 345 * k]], [[0, 0], [.06, a * .2 * v], [UP * .7, a * .5 * v], [UP - .012, a * v], [UP, 0]]) }
  // Una tecla Enter de teclat mecànic, com la del vídeo que va passar en Pol (mesurada i refeta de zero, sense cap gravació): el mecanisme, molt agut, i 7 ms després el fons, més fort i amb més cos
  // ressonàncies: [freqüència, durada en ms, força en baixar, força en pujar]
  const TECLA = [[250, 6, .002, .015], [540, 6, .007, .021], [615, 6, .02, .17], [815, 6.8, .058, .1], [905, 6.5, .1, .3], [1045, 7.2, .42, .3], [1210, 6, .32, .12], [1650, 4.5, .32, .2], [2050, 4.2, .47, .15], [2430, 4, .91, .46], [2690, 3.2, .91, .46], [3010, 3, .91, .3], [3950, 2.4, 1, .84], [4230, 2.6, 1, .84], [4570, 2.8, 1, .84], [5350, 2, .6, .55], [6050, 2, .6, .4], [7600, 2, .62, .66], [10700, 1.8, .6, .72], [14200, 1.8, .73, 1]]
  const frec = (t, v, n) => Array.from({ length: n }, () => [t + rnd(.004, .034), v * rnd(.3, 1), 1]) // el plàstic que frega
  const baixa = () => [[0, .55, 0], [rnd(.0065, .0085), 1, 1], ...frec(.008, .055, 9)], puja = (t = 0, v = 1) => [[t, v, 2], [t + rnd(.005, .008), .75 * v, 2], ...frec(t + .005, .06 * v, 5)]
  const teclat = (cops, vol) => { // cops: [segons, força, 0 mecanisme · 1 fons · 2 pujada]
    const sr = 48000, L = Math.ceil((Math.max(...cops.map((x) => x[0])) + .06) * sr), d = new Float32Array(L), X = [0, 1, 2].map(() => new Float32Array(L)); let pic = 0
    for (const [s, v, q] of cops) { const o = Math.round(s * sr), k = rnd(.00035, .0005) * sr; for (let n = 0; n < 192 && o + n < L; n++) X[q][o + n] += v * rnd(-1, 1) * Math.exp(-n / k) * Math.min(1, (n + 1) / 4) }
    for (const [f, ms, b, p] of TECLA) { const w = 2 * Math.PI * f * rnd(.985, 1.015) / sr, k = Math.exp(-1000 / (ms * rnd(.85, 1.15) * sr)), c = 2 * k * Math.cos(w), a = rnd(.75, 1.25) * Math.sin(w), m = f > 3500 ? 1 : .16; let y1 = 0, y2 = 0
      for (let n = 0; n < L; n++) { const y = ((X[0][n] * m + X[1][n]) * b + X[2][n] * p) * a + c * y1 - k * k * y2; y2 = y1; y1 = y; d[n] += y } }
    for (const x of d) pic = Math.max(pic, Math.abs(x))
    for (let n = 0; n < L; n++) d[n] = vol * Math.tanh(1.5 * d[n] / pic) / Math.tanh(1.5) * Math.min(1, (L - n) / 480) // el volum queda igual cada vegada
    peca(d, sr)
  }
  // tanca un so calculat: volum igual cada vegada i final suau
  const surt = (d, sr, vol) => { let pic = 0; for (const x of d) pic = Math.max(pic, Math.abs(x)); for (let n = 0; n < d.length; n++) d[n] = vol * Math.tanh(1.4 * d[n] / pic) / Math.tanh(1.4) * Math.min(1, (d.length - n) / 480); peca(d, sr) }
  const banda = (x, f, q, sr) => { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / 2 / q, a0 = 1 + al, b = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length); for (let n = 0; n < x.length; n++) y[n] = b * (x[n] - (x[n - 2] || 0)) - a1 * (y[n - 1] || 0) - a2 * (y[n - 2] || 0); return y }
  // Un sticker de paper: en agafar-lo, l'adhesiu es desenganxa a batzegades; en deixar-lo, un cop tou de paper i el dit que l'allisa (en Pol, 29-12-2026)
  const fregat = (d, sr, de, fins, tocs, fons, puja) => { const x = new Float32Array(d.length), forma = (t) => { const p = (t - de) / (fins - de); return p <= 0 || p >= 1 ? 0 : p < puja ? p / puja : ((1 - p) / (1 - puja)) ** 1.4 }
    for (let n = Math.round(de * sr); n < fins * sr; n++) x[n] += rnd(-1, 1) * fons * forma(n / sr)
    for (let t = de; t < fins; t += rnd(...tocs)) { const n0 = Math.round(t * sr), v = forma(t) * rnd(.25, 1) ** 1.6, k = rnd(.0003, .0009) * sr; for (let n = 0; n < 200 && n0 + n < x.length; n++) x[n0 + n] += v * rnd(-1, 1) * Math.exp(-n / k) }
    for (const [f, q, g] of [[1500, 1, .5], [2900, 1.1, 1], [4700, 1.2, .8], [7600, 1.2, .35]]) { const y = banda(x, f * rnd(.93, 1.07), q, sr); for (let n = 0; n < d.length; n++) d[n] += y[n] * g } }
  const desenganxa = () => { const sr = 48000, d = new Float32Array(Math.round(.24 * sr)); fregat(d, sr, 0, rnd(.17, .21), [.0018, .0075], .1, .55); surt(d, sr, .2) }
  const enganxa = () => { const sr = 48000, d = new Float32Array(Math.round(.26 * sr)), x = new Float32Array(d.length); for (let n = 0; n < 2400; n++) x[n] = rnd(-1, 1) * Math.exp(-n / (.009 * sr)) * Math.min(1, n / 30)
    for (const [f, q, g] of [[210, .9, 2.6], [520, .8, 1.7], [1250, .8, .7], [2600, 1, .3]]) { const y = banda(x, f * rnd(.94, 1.06), q, sr); for (let n = 0; n < d.length; n++) d[n] += y[n] * g }
    const s = new Float32Array(d.length); fregat(s, sr, .045, .22, [.004, .014], .16, .3); for (let n = 0; n < d.length; n++) d[n] += s[n] * .42; surt(d, sr, .25) }
  const SONS = {
    tic: () => { const f = 1450 * (.97 + Math.random() * .06); to(f, f * .93, .022, .04) },
    fosc: () => to(784, 392, .17, .1), clar: () => to(392, 784, .17, .1),
    obre: () => { to(587, 587, .07); to(880, 880, .1, .1, "sine", .07) }, tanca: () => { to(880, 880, .07); to(587, 587, .1, .1, "sine", .07) },
    // La tecla del final: en passar-hi baixa, en clicar baixa i torna a pujar, i en sortir-ne puja
    tecla: () => teclat(baixa(), .32), fons: () => teclat([...baixa(), ...puja(.075, .36)], .6), solta: () => teclat(puja(), .17),
    desenganxa: () => desenganxa(), enganxa: () => enganxa(),
    escriu: () => teclat(baixa(), .11), // el mateix teclat que la tecla del final, molt més fluix
  }
  // El so de cada paraula de la presentació, i un de sol per a totes les icones d'IA (en Pol, 28-12-2026; les altres versions són a propostes/sons): només en passar-hi el ratolí. Els temps van amb el gest de cada dibuix (GESTOS)
  const MOTS = {
    diana: () => { // el dard surt, vola, es clava i vibra
      aire(.07, .09, "bandpass", 2400, 1100, 1.3, 0, .015); aire(.29, .1, "bandpass", 600, 2600, 1.3, .16, .24); aire(.05, .32, "lowpass", 2200, 500, .7, .45); to(200, 70, .14, .19, "sine", .45)
      for (let i = 0; i < 5; i++) to(165, 140, .03, .08 * .7 ** i, "triangle", .5 + i * .036)
    },
    marcador: () => { // l'agulla baixa i torna a pujar a petits tocs fins al verd
      for (let i = 0; i < 4; i++) to(784 / 2 ** (i / 4), 784 / 2 ** (i / 4), .03, .045, "triangle", i * .05)
      for (let i = 0; i < 10; i++) to(440 * 2 ** (i / 7), 440 * 2 ** (i / 7), .035, .06, "triangle", .24 + .46 * (i / 9) ** .85)
      to(1568, 1568, .4, .08, "sine", .74); to(3136, 3136, .22, .02, "sine", .74)
    },
    robot: () => { to(660, 990, .07, .05, "square"); to(990, 740, .07, .05, "square", .1); to(880, 1480, .11, .05, "square", .2) },
    retol: () => { for (const t of [0, .13, .21]) { vidre(t, .07); clic(t, .15); brunzit(t, .02, .06) } vidre(.36, .09); for (const [f, v] of [[120, .1], [240, .06], [360, .035], [600, .015]]) veu("sine", .36, .9, f, [[0, 0], [.03, v], [.4, v * .8], [.9, 0]], { am: [7, .25] }) }, // tub de llum: tinc, tinc, tinc i zum
    codi: () => { const E = [659, 880, 988, 1319, 1760, 1976, 2637]; for (let i = 0; i < 13; i++) { const t = i * .034; veu("square", t, .02, E[Math.random() * E.length | 0], .05, { filtres: [["lowpass", 5200]] }); clic(t, .05, 6000, .002) } veu("square", .47, .045, 1319, .05, { filtres: [["lowpass", 5000]] }); veu("square", .52, .09, 1976, .055, { filtres: [["lowpass", 5000]] }) }, // dades que corren pel terminal
    auto: (on = true) => { veu("sine", 0, .055, [[0, on ? 380 : 620], [.04, on ? 760 : 330], [.055, on ? 780 : 320]], .2); veu("soroll", 0, .003, 0, .1, { filtres: [["bandpass", 3200]] }) }, // un pop rodó
    rodes: () => carraca(DENTS), // els tocs de metall solts
    meitats: () => { estira(); tap() }, // una pujada curta i «pop»: l'endoll es connecta
    ia: () => pensa({ entra: 0, fi: 1.6 }), // un raig de dades, seguit
    icones: () => SONS.tic(), // el mateix «tic» senzill de la resta de la pàgina
  }
  const VOLUM = { retol: 0.6, codi: 1.2, auto: 0.7, rodes: 0.6, meitats: 0.7, ia: 0.7, icones: 2 }
  const toca = (n, x) => {
    // cada paraula té el seu canal: en passar a una altra o treure el so, la d'abans s'apaga suaument i no s'amunteguen
    if (canal) { canal.gain.setValueAtTime(canal.gain.value, ctx.currentTime); canal.gain.linearRampToValueAtTime(0, ctx.currentTime + .05) }
    if (n in SONS) { canal = null; return SONS[n](x) }
    canal = ctx.createGain(); canal.gain.setValueAtTime(VOLUM[n] || 1, ctx.currentTime); canal.connect(ctx.destination); MOTS[n](x)
  }
  let gest = false
  const sona = () => ctx?.state === "running", botoSo = $("[data-so]")[0]
  const pintaSo = () => {
    // de sèrie surt activat, encara que el navegador no en deixi sentir cap fins al primer clic
    if (botoSo) { botoSo.toggleAttribute("data-mut", mut); botoSo.setAttribute("aria-label", mut ? botoSo.dataset.on : botoSo.dataset.off) }
  }
  const engega = () => {
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" }); ctx.onstatechange = pintaSo }
      return sona() ? Promise.resolve() : ctx.resume()
    } catch { return Promise.reject() }
  }
  const so = (n, x) => {
    if (mut) return
    if (sona()) return toca(n, x)
    if (gest) { const t = performance.now(); engega().then(() => { if (performance.now() - t < 500) toca(n, x) }).catch(() => {}) }
  }
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(e, () => { gest = true; if (!mut && !sona()) engega().catch(() => {}) }, { capture: true, passive: true })
  if (!mut) { const prepara = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (!mut && !ctx) engega().catch(() => {}) }), 2500); document.readyState === "complete" ? prepara() : addEventListener("load", prepara, { once: true }) } // un cop oberta la web, perquè no la freni; si hi ha un gest abans, s'engega llavors
  pintaSo()
  botoSo?.addEventListener("click", () => {
    if (!mut) so("tanca"); mut = !mut; if (!mut) so("obre"); pintaSo(); try { localStorage.setItem("so-2", mut ? "no" : "si") } catch {}
  })
  let sota = null
  document.addEventListener("pointerover", (e) => {
    const el = e.pointerType === "mouse" ? e.target.closest?.(".xarxes a,.toggle>a,.toggle>button,.targ:not(.obert),.app-d,.serveis li,.dalt,.tanca,.boto,.enllac") : null
    if (el && el !== sota && !el.closest(".targ")) so("tic"); sota = el /* les targetes de la cartera no sonen: en Pol, 29-12-2026 */
  })

  // Tema clar i fosc
  const botons = $("[data-tema]").filter((b) => b.tagName === "BUTTON")
  let canviant
  const posaTema = (t, desa) => {
    if (desa) { arrel.classList.add("canviant"); clearTimeout(canviant); canviant = setTimeout(() => arrel.classList.remove("canviant"), 480) }
    arrel.dataset.tema = t
    botons.forEach((b) => { const s = b.dataset.tema === t; b.setAttribute("aria-checked", s); b.tabIndex = s ? 0 : -1 })
    document.querySelector("meta[name=theme-color]").content = t === "fosc" ? "#121113" : "#fdfcfa"
    if (desa) try { localStorage.setItem("tema", t) } catch {}
  }
  posaTema(arrel.dataset.tema)
  botons.forEach((b) => {
    b.addEventListener("click", () => { if (arrel.dataset.tema !== b.dataset.tema) so(b.dataset.tema); posaTema(b.dataset.tema, true) })
    b.addEventListener("keydown", (e) => {
      if (!/^Arrow/.test(e.key)) return
      e.preventDefault(); const o = botons.find((x) => x !== b); o.focus(); posaTema(o.dataset.tema, true)
    })
  })

  // Idioma: en canviar, la pàgina queda a la mateixa alçada i no repeteix l'entrada. El text de la presentació segueix encès fins allà on era, ni més ni menys
  let llegit = () => "2 2", venia = 2, anava = 2 // fins on és la llum i fins on anava: de 0 a 1, el primer paràgraf; d'1 a 2, la resta
  $(".idioma a").forEach((a) => a.addEventListener("click", (e) => {
    if (a.getAttribute("aria-current")) return e.preventDefault()
    try { sessionStorage.setItem("canvi-idioma", String(scrollY)); sessionStorage.setItem("llegit", llegit()) } catch {}
  }))
  if (quiet) document.querySelector("[data-intro]")?.classList.add("tot") // abans de moure la pàgina: canvia l'alçada
  if (quiet) try {
    const y = +sessionStorage.getItem("canvi-idioma"); sessionStorage.removeItem("canvi-idioma"); [venia, anava] = (sessionStorage.getItem("llegit") ?? "2 2").split(" ").map(Number); sessionStorage.removeItem("llegit")
    scrollTo({ top: y, behavior: "instant" })
  } catch {}

  // Entrada escalonada
  const acaba = (el) => el.classList.remove("e", "v")
  const blocs = $(".e")
  if (quiet || calma.matches || !("IntersectionObserver" in window)) blocs.forEach(acaba)
  else {
    let lliure = 0
    const mira = new IntersectionObserver((l) => {
      l.filter((x) => x.isIntersecting).sort((a, b) => blocs.indexOf(a.target) - blocs.indexOf(b.target)).forEach(({ target: el }) => {
        mira.unobserve(el)
        const ara = performance.now(), quan = Math.min(Math.max(ara, lliure), ara + 1100); lliure = quan + 70
        el.style.animationDelay = quan - ara + "ms"; el.classList.add("v")
        el.addEventListener("animationend", (e) => { if (e.target === el) { acaba(el); el.style.animationDelay = "" } })
      })
    }, { rootMargin: "0px 0px -6% 0px" })
    // el peu queda fora del marge inferior: s'ha de poder veure en arribar a baix
    const miraPeu = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { miraPeu.disconnect(); x.target.classList.add("v"); x.target.addEventListener("animationend", (e) => e.target === x.target && acaba(x.target)) } }))
    blocs.forEach((el) => (el.matches(".peu") ? miraPeu : mira).observe(el))
  }

  // Quan un apartat ja es veu prou, comença el seu gest. Si es ve d'un altre idioma o el moviment està reduït, surt fet
  const enVeure = (el, fes, fet, part = .45) => {
    if (quiet || calma.matches || !("IntersectionObserver" in window)) return fet()
    const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); setTimeout(fes, 380) } }, { threshold: Math.min(part, innerHeight * .5 / Math.max(1, el.offsetHeight)) }); o.observe(el)
  }

  // Experiència: a l'última línia s'hi pot escriure. El camp és transparent; el que es veu, amb colors i números de línia, és el mirall. No es desa ni s'envia res
  $("[data-escriu]").forEach((z) => {
    const camp = z.querySelector("textarea"), mirall = z.querySelector(".mirall"), buit = mirall.innerHTML, primera = +mirall.querySelector("i").textContent, E = z.closest(".editor"), compta = E.querySelector("[data-compta]"), LINIES = 6
    const CLAU = new Set("const let var function return if else for while new class import export from async await true false null undefined".split(" ")), PECES = /(\/\/.*)|("[^"]*"?|`[^`]*`?)|([\p{L}_$][\p{L}\p{M}\d_$]*)|(\d+(?:[.,]\d+)?)|([=+\-*<>!&|?:/%]+)|([()[\]{}]+)/gu
    const linia = (text, n) => {
      const l = document.createElement("div"), i = document.createElement("i"), d = document.createElement("div"); l.className = "ln"; i.textContent = n; let fi = 0
      for (const m of text.matchAll(PECES)) { const k = m[1] ? "sg" : m[2] ? "tx" : m[3] ? (CLAU.has(m[3]) ? "pc" : "") : m[4] ? "da" : m[5] ? "op" : "cl"; d.append(text.slice(fi, m.index)); if (k) { const s = document.createElement("span"); s.className = "e-" + k; s.textContent = m[0]; d.append(s) } else d.append(m[0]); fi = m.index + m[0].length }
      d.append(text.slice(fi)); l.append(i, d); return l
    }
    const ara = () => { const n = camp.value.slice(0, camp.selectionEnd).split("\n").length - 1; [...mirall.children].forEach((l, i) => l.classList.toggle("ara", i === n)) }
    const pinta = () => {
      const v = camp.value, n = v.length, max = camp.maxLength
      if (v) { mirall.replaceChildren(...v.split("\n").map((t, i) => linia(t, primera + i))); ara() } else mirall.innerHTML = buit
      compta.textContent = `${n}/${max}`; compta.classList.toggle("hi", n > 0 || document.activeElement === camp); compta.classList.toggle("ple", n >= max)
    }
    camp.addEventListener("input", (e) => {
      const L = camp.value.split("\n"); if (L.length > LINIES) { const on = camp.selectionEnd; camp.value = L.slice(0, LINIES).join("\n"); camp.setSelectionRange(on, on) }
      pinta(); so("escriu")
    })
    for (const n of ["focus", "blur"]) camp.addEventListener(n, pinta); document.addEventListener("selectionchange", () => { if (document.activeElement === camp && camp.value) ara() })
    camp.addEventListener("keydown", (e) => { if (e.key === "Escape") camp.blur() })
    // amb el ratolí, com en un editor de debò: clicant a qualsevol lloc del codi el cursor va al final. Amb el dit, només tocant la línia
    E.querySelector(".linies").addEventListener("click", (e) => { if (e.pointerType === "mouse" && e.target !== camp && !String(getSelection())) camp.focus({ preventScroll: true }) })
    pinta()
  })

  // Què ofereixo: les targetes surten de la cartera en arribar-hi; després, la que es toca s'obre i tapa les altres
  $("[data-cartera]").forEach((k) => {
    const T = [...k.querySelectorAll(".targ")], obre = (s) => T.forEach((c, i) => { c.classList.toggle("obert", i === s); c.style.setProperty("--baixa", +(i > s)); c.querySelector("button").setAttribute("aria-expanded", i === s) })
    k.classList.add("tancada"); enVeure(k, () => setTimeout(() => { k.classList.add("surt"); k.classList.remove("tancada"); setTimeout(() => k.classList.remove("surt"), 1300) }, 300), () => k.classList.remove("tancada"), .3)
    T.forEach((c, i) => c.addEventListener("click", () => { if (String(getSelection())) return; obre(i) }))
    // la llum corre pel metall en baixar la pàgina i, una mica, amb el ratolí
    if (calma.matches) return
    let espera = 0, ratoli = 0; const llum = () => { espera = 0; const r = k.getBoundingClientRect(); if (r.bottom > -80 && r.top < innerHeight + 80) k.style.setProperty("--brill", `${(((r.top + r.height / 2) / innerHeight - .5) * -46 + ratoli * 13).toFixed(1)}%`) }, demana = () => { espera ||= requestAnimationFrame(llum) }
    addEventListener("scroll", demana, { passive: true }); addEventListener("resize", demana); demana()
    k.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = k.getBoundingClientRect(); ratoli = (e.clientX - r.left) / r.width * 2 - 1; demana() }); k.addEventListener("pointerleave", () => { ratoli = 0; demana() })
  })

  // Experiència: la llum del vidre es mou a poc a poc en baixar la pàgina i, molt poc, amb el ratolí
  $("[data-vidre]").forEach((v) => {
    if (calma.matches) return
    let espera = 0, ratoli = 0
    const llum = () => { espera = 0; const r = v.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; v.style.setProperty("--rx", `${((r.top + r.height / 2) / innerHeight - .5) * r.width * -.5 + ratoli * r.width * .07 | 0}px`) }, demana = () => { espera ||= requestAnimationFrame(llum) }
    addEventListener("scroll", demana, { passive: true }); addEventListener("resize", demana); demana()
    v.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = v.getBoundingClientRect(); ratoli = (e.clientX - r.left) / r.width * 2 - 1; demana() }); v.addEventListener("pointerleave", () => { ratoli = 0; demana() })
  })

  // Formació: el bolígraf s'agafa i es mou on es vulgui; en deixar-lo anar, una molla el torna al seu lloc (en Pol, 28-12-2026). A lloc no té cap desplaçament, i així es veu nítid
  $("[data-boli]").forEach((b) => {
    const nansa = b.querySelector("i"); let x = 0, y = 0, vx = 0, vy = 0, raf = 0, ma = null
    const posa = () => { const k = devicePixelRatio || 1; b.style.translate = x || y ? `${Math.round(x * k) / k}px ${Math.round(y * k) / k}px` : "" }
    const torna = () => {
      const lluny = Math.hypot(x, y) > 12; let abans = performance.now(), sonat = !lluny
      if (calma.matches) { x = y = vx = vy = 0; b.classList.remove("agafat"); return posa() }
      const W = 15, Z = .58, pas = (t) => {
        let dt = Math.min(.05, (t - abans) / 1000); abans = t
        for (; dt > 0; dt -= .004) { const h = Math.min(.004, dt); vx += (-W * W * x - 2 * Z * W * vx) * h; vy += (-W * W * y - 2 * Z * W * vy) * h; x += vx * h; y += vy * h }
        if (!sonat && Math.hypot(x, y) < 6) { sonat = true; so("tic") }
        if (Math.hypot(x, y) < .4 && Math.hypot(vx, vy) < 10) { x = y = vx = vy = 0; b.classList.remove("agafat"); return posa() }
        posa(); raf = requestAnimationFrame(pas)
      }
      raf = requestAnimationFrame(pas)
    }
    nansa.addEventListener("pointerdown", (e) => { if (e.button || ma) return; e.preventDefault(); cancelAnimationFrame(raf); ma = { id: e.pointerId, dx: e.clientX - x, dy: e.clientY - y, sy: scrollY, r: [[e.timeStamp, x, y]] }; nansa.setPointerCapture(e.pointerId); b.classList.add("agafat") })
    nansa.addEventListener("pointermove", (e) => { if (e.pointerId !== ma?.id) return; x = e.clientX - ma.dx; y = e.clientY - ma.dy + scrollY - ma.sy; ma.r.push([e.timeStamp, x, y]); if (ma.r.length > 30) ma.r.shift(); posa() })
    const deixa = (e) => {
      if (e.pointerId !== ma?.id) return
      const r = ma.r.filter(([t]) => e.timeStamp - t < 80), d = r.length > 1 ? Math.max(16, e.timeStamp - r[0][0]) / 1000 : 0, v = (k) => d ? Math.max(-2600, Math.min(2600, (r.at(-1)[k] - r[0][k]) / d)) : 0
      vx = v(1); vy = v(2); ma = null; torna()
    }
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) nansa.addEventListener(n, deixa)
  })

  // Formació: els stickers s'agafen i es queden on els deixes. En agafar-los es desenganxen de punta a punta, amb un plec que avança; en moure's, la part de darrere es doblega
  // i hi passa un reflex de colors; en deixar-los, es tornen a enganxar (en Pol, 29-12-2026). Quiets són l'SVG, sempre nítid; només es dibuixen en 3D mentre es mouen
  const doblega = (() => {
    let gl, cv, u, res
    const N = 44, comu = `#version 300 es
precision highp float;uniform vec2 g,b,d;uniform float q,ombra,ll,fase;uniform sampler2D tex;`
    const vs = comu + `in vec2 p;out vec2 uv;out vec3 n;out float z,s;
void corba(inout vec3 P,inout vec2 G,inout float C,vec2 e,float t,float k,float top){if(t<=0.||k<.01)return;float f=min(k*t,top),a=f/k,l=sin(f)/k+cos(f)*(t-a);P.xy+=e*(l-t);P.z+=(1.-cos(f))/k+sin(f)*(t-a);G+=e*sin(f);C*=cos(f);}
void main(){vec3 P=vec3(p,0);vec2 G=vec2(0);float C=1.,K=length(b),Q=clamp(q,0.,1.);if(K>.01){vec2 e=-b/K;corba(P,G,C,e,dot(p,e)-min(dot(g,e),0.)*.6+.12,K,1.75);}
float top=1.22*sin(3.14159*Q);s=dot(p,d)-mix(1.05,-1.35,Q);corba(P,G,C,d,s,top/.6,top);P.z+=.3*max(q,0.)*Q;uv=p*.5+.5;n=vec3(-G,C);z=P.z;
vec2 o=ombra>.5?P.xy+vec2(.009,-.036)*(1.+z*5.):P.xy*3.4/(3.4-z);gl_Position=vec4(o/1.7,-z*.25,1);}`
    const fs = comu + `in vec2 uv;in vec3 n;in float z,s;out vec4 o;
vec3 iris(float t){t=fract(t)*6.;vec3 c[7]=vec3[7](vec3(.09,.78,.85),vec3(.35,.29,1.),vec3(1.,.24,.6),vec3(1.,.42,.17),vec3(1.,.85,.23),vec3(.14,.75,.42),vec3(.09,.78,.85));int i=int(t);return mix(c[i],c[i+1],smoothstep(0.,1.,t-float(i)));}
void main(){if(ombra>.5){float a=0.,r=.008+.05*clamp(z,0.,1.),l=2.+3.*clamp(z*1.6,0.,1.);for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++)a+=textureLod(tex,uv+vec2(i,k)*r,l).a;a*=mix(.36,.27,clamp(z*2.,0.,1.))/9.;o=vec4(vec3(.11,.04,.025)*a,a);return;}
vec4 t=texture(tex,uv,-.7);if(t.a<.06)discard;vec3 c=t.rgb/t.a,m=normalize(n);bool cara=m.z>0.;if(!cara){m=-m;c=vec3(.95,.94,.92);}
if(cara){float y=dot(c,vec3(.3,.59,.11));vec3 h=iris((uv.x-uv.y)*.55+fase+(m.x-m.y)*.35);vec3 k=clamp(h+y-dot(h,vec3(.3,.59,.11)),0.,1.);float bl=1.-.93*smoothstep(.72,.95,min(c.r,min(c.g,c.b)));c=mix(c,k,ll*.85*bl)+h*ll*.2*(1.-y);}
vec3 L=normalize(vec3(-.5,.62,.95)),H=normalize(L+vec3(0,0,1));c*=clamp(1.+(dot(m,L)-L.z)*.95,.52,1.14);c+=max(0.,pow(max(dot(m,H),0.),36.)-pow(H.z,36.))*.3;
c*=1.-.3*sin(3.14159*clamp(q,0.,1.))*exp(-pow((s-.06)/.17,2.));o=vec4(clamp(c,0.,1.)*t.a,t.a);}`
    const munta = () => {
      if (gl !== undefined) return gl
      cv = document.createElement("canvas"); gl = cv.getContext("webgl2", { antialias: true, premultipliedAlpha: true }) || null; if (!gl) return gl
      const P = gl.createProgram(); for (const [t, f] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, f); gl.compileShader(h); gl.attachShader(P, h) }
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(P)); return gl = null }
      gl.useProgram(P); u = (n) => gl.getUniformLocation(P, n); res = Object.fromEntries(["g", "b", "d", "q", "ombra", "ll", "fase"].map((n) => [n, u(n)]))
      const v = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [a, c] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) v.push((x + a) / N * 2 - 1, (y + c) / N * 2 - 1)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); cv.addEventListener("webglcontextlost", () => { gl = null }); return gl
    }
    return {
      // el dibuix, com a imatge, amb prou píxels per quan s'aixeca
      async pell(svg) {
        if (!munta()) return null
        const c = svg.cloneNode(true), mida = Math.min(1400, Math.ceil(svg.getBoundingClientRect().width * 1.1 * 1.35 * Math.min(3, devicePixelRatio || 1))); c.querySelector("defs").remove(); c.querySelector(".o-baix").remove()
        for (const [k, v] of [["xmlns", "http://www.w3.org/2000/svg"], ["viewBox", "-10 -10 220 220"], ["width", mida], ["height", mida]]) c.setAttribute(k, v)
        const im = new Image(); im.src = "data:image/svg+xml," + encodeURIComponent(c.outerHTML); await im.decode(); if (!gl) return null
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t
      },
      pinta(llenc, t, e) {
        if (!gl) return false
        const w = llenc.width; if (cv.width < w) cv.width = cv.height = w
        gl.viewport(0, 0, w, w); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, t)
        for (const k of ["g", "b", "d"]) gl.uniform2fv(res[k], e[k]); for (const k of ["q", "ll", "fase"]) gl.uniform1f(res[k], e[k])
        gl.disable(gl.DEPTH_TEST); gl.uniform1f(res.ombra, 1); gl.drawArrays(gl.TRIANGLES, 0, N * N * 6); gl.enable(gl.DEPTH_TEST); gl.uniform1f(res.ombra, 0); gl.drawArrays(gl.TRIANGLES, 0, N * N * 6)
        const c = llenc.getContext("2d"); c.clearRect(0, 0, w, w); c.drawImage(cv, 0, cv.height - w, w, w, 0, 0, w, w); return true
      }
    }
  })()
  $("[data-adh]").forEach((b) => {
    const cos = b.firstElementChild, svg = b.querySelector("svg"), llenc = document.createElement("canvas"); let pell = null, demanada = 0
    let x = 0, y = 0, px = 0, py = 0, ma = null, raf = 0, abans = 0, q = 0, vq = 0, ll = 0, fase = 0, g = [0, 0], d = [1, 0]; const f = [0, 0], vf = [0, 0]
    const posa = () => { const k = devicePixelRatio || 1; b.style.translate = x || y ? `${Math.round(x * k) / k}px ${Math.round(y * k) / k}px` : "" }
    const prepara = () => { const w = b.offsetWidth * (devicePixelRatio || 1); if (calma.matches || demanada === w) return; demanada = w; doblega.pell(svg).then((t) => { pell = t; if (t && !llenc.isConnected) cos.append(llenc) }, () => {}) }
    const anima = (t) => {
      const dt = Math.min(.05, abans ? (t - abans) / 1000 : .016), vx = (x - px) / dt, vy = (py - y) / dt, v = Math.hypot(vx, vy), prop = (ms) => 1 - Math.exp(-dt * 1000 / ms), k = v ? Math.min(1, v / 850) * 1.7 / v : 0; abans = t; px = x; py = y
      for (let r = dt; r > 0; r -= .004) { const h = Math.min(.004, r); vq += (((ma ? 1 : 0) - q) * 115 - 17 * vq) * h; q += vq * h; for (const [i, w] of [vx * k, vy * k].entries()) { vf[i] += ((w - f[i]) * 260 - 11 * vf[i]) * h; f[i] += vf[i] * h } }
      const l = Math.min(1, v / 420); ll += (l - ll) * prop(l > ll ? 45 : 260); fase += (vx - vy) * dt * .0016
      if (!ma && Math.abs(q) < .004 && Math.abs(vq) < .05) { q = vq = ll = raf = abans = f[0] = f[1] = vf[0] = vf[1] = 0; b.classList.remove("viu"); return }
      const Q = Math.max(0, Math.min(1, q)), w = Math.round(cos.offsetWidth * 1.87 * Math.min(2.5, devicePixelRatio || 1))
      if (pell) { if (llenc.width !== w) llenc.width = llenc.height = w; if (doblega.pinta(llenc, pell, { g, d, b: [f[0] * Q, f[1] * Q], q, ll, fase })) b.classList.add("viu"); else { pell = null; b.classList.remove("viu") } }
      raf = requestAnimationFrame(anima)
    }
    // Es poden deixar on es vulgui de la pàgina, sense límit (en Pol, 29-12-2026): només es vigila que no se'n perdi cap fora de la pantalla o més avall del final
    const dinsPagina = () => { const r = b.getBoundingClientRect(), p = document.body.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2, dins = (v, a, z) => Math.max(a, Math.min(z, v)); x += dins(mx, 24, document.documentElement.clientWidth - 24) - mx; y += dins(my, p.top + r.height / 2, p.bottom - r.height / 2) - my; posa() }
    const segueix = () => { if (ma) { x = ma.x - ma.dx; y = ma.y - ma.dy + scrollY - ma.sy; dinsPagina() } }
    // a prop de la vora de dalt o de baix, la pàgina avança sola, més de pressa com més a la vora
    const vora = (t) => { if (!ma) return; const h = innerHeight, Z = Math.min(110, h * .16), dt = Math.min(.05, (t - (ma.t || t)) / 1000), k = ma.y > h - Z ? (ma.y - h + Z) / Z : ma.y < Z ? (ma.y - Z) / Z : 0; ma.t = t; if (k && ma.lluny) { const max = document.body.offsetHeight - h, s = Math.max(0, Math.min(max, scrollY + Math.max(-1, Math.min(1, k)) * Math.abs(k) ** .6 * 1150 * dt)); if (Math.abs(s - scrollY) >= .5) { scrollTo({ top: s, behavior: "instant" }); segueix() } } requestAnimationFrame(vora) }
    addEventListener("scroll", segueix, { passive: true }); addEventListener("resize", () => { if (!ma && (x || y)) { dinsPagina(); px = x; py = y } })
    new IntersectionObserver((e) => { if (e.at(-1).isIntersecting) prepara() }, { rootMargin: "300px" }).observe(b)
    b.addEventListener("pointerdown", (e) => {
      if (e.button || ma) return; e.preventDefault(); prepara(); const r = b.getBoundingClientRect(); g = [((e.clientX - r.left) / r.width * 2 - 1) * .91, (1 - (e.clientY - r.top) / r.height * 2) * .91]
      // es desenganxa des del costat per on s'agafa
      if (q < .05) { const m = [g[0] + .3, g[1] + .12], n = Math.hypot(...m) || 1; d = [m[0] / n, m[1] / n] }
      ma = { id: e.pointerId, x: e.clientX, y: e.clientY, y0: e.clientY, dx: e.clientX - x, dy: e.clientY - y, sy: scrollY }; b.setPointerCapture(e.pointerId); b.classList.add("agafat", "mogut"); so("desenganxa"); px = x; py = y; requestAnimationFrame(vora); if (!calma.matches) raf ||= requestAnimationFrame(anima)
    })
    b.addEventListener("pointermove", (e) => { if (e.pointerId !== ma?.id) return; ma.x = e.clientX; ma.y = e.clientY; ma.lluny ||= Math.abs(ma.y - ma.y0) > 12; segueix() })
    const deixa = (e) => {
      if (e.pointerId !== ma?.id) return
      ma = null; b.classList.remove("agafat")
      dinsPagina(); px = x; py = y; so("enganxa")
    }
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, deixa)
  })

  // El cosit de la cartera: fil daurat dibuixat puntada a puntada (forat, ombra, caps retorçats, filaments i brillantor segons d'on ve la llum, de dalt a l'esquerra). Sense JavaScript hi ha una línia de punts
  const cus = (el, { marge, sota = 0, dalt }) => {
    const w = el.clientWidth, h = el.clientHeight - sota, D = Math.min(3, Math.max(2, devicePixelRatio || 1)); if (!w || h < 40) return
    const G = marge < 10 ? 3.200 : 3.900, LL = G * 3.300, FORAT = G * 1.500, m = marge, R = 32 - m, t = el.querySelector(".fil") || el.appendChild(document.createElement("canvas")), c = t.getContext("2d")
    t.className = "fil"; t.width = w * D; t.height = h * D; t.style.cssText = `width:${w}px;height:${h}px`
    let llavor = 7; const at = () => (llavor = llavor * 16807 % 2147483647) / 2147483647
    // el recorregut: a la butxaca, la U dels costats i la línia de dalt, que comparteixen el forat de les cantonades; al darrere, la U cap per avall, que s'amaga sota la butxaca. Així sempre és simètric
    const H = el.clientHeight; for (const d of dalt ? [`M${m} ${H - R}V${m + R}A${R} ${R} 0 0 1 ${m + R} ${m}H${w - m - R}A${R} ${R} 0 0 1 ${w - m} ${m + R}V${H - R}`] : [`M${m} ${m}V${H - m - R}A${R} ${R} 0 0 0 ${m + R} ${H - m}H${w - m - R}A${R} ${R} 0 0 0 ${w - m} ${H - m - R}V${m}`, `M${m} ${m}H${w - m}`]) {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d)
    const tot = p.getTotalLength(), N = Math.round(tot / (LL + FORAT)), pas = tot / N, L = pas - FORAT
    for (let i = 0; i < N; i++) {
      const s = (i + .5 + (i && i < N - 1 ? (at() - .5) * .16 : 0)) * pas, q = p.getPointAtLength(s); if (q.y > h + LL) continue
      const a = p.getPointAtLength(s - L / 2), b = p.getPointAtLength(s + L / 2), ang = Math.atan2(b.y - a.y, b.x - a.x) + .05 + (at() - .5) * .22, l = L * (.8 + at() * .3), g = G * (.84 + at() * .3), fora = (at() - .5) * G * .42 // a mà no n'hi ha dues d'iguals: llargada, gruix, inclinació i lloc
      const nx = -Math.sin(ang), ny = Math.cos(ang), llum = nx * -.5 + ny * -.866 // cap on mira el costat del fil
      c.setTransform(D, 0, 0, D, (q.x + nx * fora) * D, (q.y + ny * fora) * D); c.rotate(ang)
      // la pell enfonsada i els dos forats
      for (const [k, o] of [[1.350, .1], [1.100, .14]]) { c.fillStyle = `rgb(10 5 2/${o})`; c.beginPath(); c.ellipse(0, 0, l / 2 + g * .3 * k, g * .62 * k, 0, 0, 7); c.fill() }
      for (const k of [-1, 1]) { c.fillStyle = "rgb(12 6 3/.72)"; c.beginPath(); c.ellipse(k * (l / 2 + g * .02), 0, g * .3, g * .36, 0, 0, 7); c.fill() }
      const cos = () => { const x = l / 2, y = g / 2; c.beginPath(); c.moveTo(-x, 0); c.bezierCurveTo(-x, -y * .8, -x + g * .35, -y, -x + g * .85, -y); c.lineTo(x - g * .85, -y); c.bezierCurveTo(x - g * .35, -y, x, -y * .8, x, 0); c.bezierCurveTo(x, y * .8, x - g * .35, y, x - g * .85, y); c.lineTo(-x + g * .85, y); c.bezierCurveTo(-x + g * .35, y, -x, y * .8, -x, 0) }
      // l'ombra que fa el fil, sempre cap avall a la dreta
      c.save(); c.shadowColor = "rgb(0 0 0/.75)"; c.shadowBlur = g * .55 * D; c.shadowOffsetX = g * .16 * D; c.shadowOffsetY = g * .34 * D; c.fillStyle = "#8a5a22"; cos(); c.fill(); c.restore()
      c.save(); cos(); c.clip()
      // el volum del fil
      const v = c.createLinearGradient(0, -g / 2, 0, g / 2), brill = .5 + llum * .24; v.addColorStop(0, llum < 0 ? "#b27a30" : "#6b4215"); v.addColorStop(Math.max(.08, brill - .2), "#dba74f"); v.addColorStop(brill, "#f8dc9a"); v.addColorStop(Math.min(.92, brill + .22), "#cf9540"); v.addColorStop(1, llum < 0 ? "#6b4215" : "#b27a30"); c.fillStyle = v; c.fillRect(-l, -g, l * 2, g * 2)
      // tres caps retorçats: el solc fosc, la llum al llom i els filaments de cada cap
      const cap = g * .66, inc = g * .62, tira = (x, gruix, color) => { c.strokeStyle = color; c.lineWidth = gruix; c.beginPath(); c.moveTo(x - inc, g * .56); c.bezierCurveTo(x - inc * .35, g * .34, x + inc * .35, -g * .34, x + inc, -g * .56); c.stroke() }
      for (let x = -l / 2 - g + at() * cap; x < l / 2 + g; x += cap) {
        for (let k = 1; k < 6; k++) tira(x + cap * (k / 6) + (at() - .5) * .25, g * .045, at() > .5 ? `rgb(255 240 200/${.2 + at() * .4})` : `rgb(96 56 14/${.16 + at() * .3})`)
        tira(x + cap * .4, g * .13, "rgb(255 236 186/.34)"); tira(x + g * .07, g * .1, "rgb(120 74 24/.5)"); tira(x, g * .1, "rgb(58 32 8/.82)")
      }
      // als caps el fil s'enfonsa a la pell
      const f = c.createLinearGradient(-l / 2, 0, l / 2, 0); f.addColorStop(0, "rgb(30 14 3/.8)"); f.addColorStop(.13, "rgb(30 14 3/.12)"); f.addColorStop(.24, "rgb(30 14 3/0)"); f.addColorStop(.76, "rgb(30 14 3/0)"); f.addColorStop(.87, "rgb(30 14 3/.12)"); f.addColorStop(1, "rgb(30 14 3/.8)"); c.fillStyle = f; c.fillRect(-l, -g, l * 2, g * 2); c.restore()
      // algun pèl solt
      if (at() > .62) { const x = (at() - .5) * l * .6, k = at() > .5 ? 1 : -1; c.strokeStyle = "rgb(240 205 140/.55)"; c.lineWidth = g * .05; c.beginPath(); c.moveTo(x, k * g * .42); c.quadraticCurveTo(x + g * .4, k * g * .72, x + g * (.7 + at() * .4), k * g * .62); c.stroke() }
    } }
  }
  $("[data-cartera]").forEach((k) => {
    const but = k.querySelector(".butxaca"), pell = k.querySelector(".pell"), tot = () => { const m = parseFloat(getComputedStyle(k).getPropertyValue("--marge")) / 2; cus(but, { marge: m }); cus(pell, { marge: m, sota: but.offsetHeight - 12, dalt: true }) }
    if ("ResizeObserver" in window) new ResizeObserver(tot).observe(k); else tot()
  })

  // Eines: el zoom del Dock. El Dock no s'allarga mai (en Pol, 28-12-2026): el que creix la icona que mires surt dels espais i d'encongir una mica les de lluny. Es busca quin punt del Dock en repòs correspon al ratolí, i així la icona no se n'escapa
  $("[data-dock]").forEach((k) => {
    const L = [...k.querySelectorAll("li")], A = L.filter((l) => l.dataset.nom), nom = k.querySelector(".nom-d"), MAX = 1.75, ABAST = 2.200, ESPAI = .55
    let base = [], buits = 0, pas = 1, x = 0, a = 0, meta = 0, f = 0, sota = null, ample = 0
    const mida = () => { ample = k.offsetWidth; base = L.map((l) => ({ e: l.offsetLeft, w: l.offsetWidth, c: l.offsetLeft + l.offsetWidth / 2 })); buits = base.reduce((s, y, i) => s + (i ? y.e - base[i - 1].e - base[i - 1].w : 0), 0); pas = base[1].c - base[0].c }
    // com queda tot amb el ratolí al punt b del Dock en repòs: on comença i quant fa cada icona, i on va a parar aquest punt
    const mira = (b) => {
      const Z = base.map((y) => { const d = Math.abs(y.c - b) / pas; return y.w < 9 || d >= ABAST ? 0 : Math.cos(d / ABAST * Math.PI / 2) ** 2 }), g = base.reduce((s, y, i) => s + y.w * (MAX - 1) * a * Z[i], 0)
      const lluny = base.reduce((s, y, i) => s + (y.w < 9 ? 0 : 1 - Z[i]), 0), q = 1 - ESPAI * g / buits, menys = (1 - ESPAI) * g / lluny
      let p = base[0].e, fi = 0, on = b; const N = base.map((y, i) => { const buit = i ? y.e - fi : 0, w = y.w < 9 ? y.w : y.w * (1 + (MAX - 1) * a * Z[i]) - menys * (1 - Z[i]); if (i && b >= fi && b < y.e) on = p + (b - fi) * q; p += buit * q; if (b >= y.e) on = p + Math.min(1, (b - y.e) / y.w) * w; const e = p; p += w; fi = y.e + y.w; return { e, w } }); return { N, on: b > fi ? b : on } }
    const pinta = () => {
      let e = 0, d = ample; for (let i = 0; i < 18; i++) { const m = (e + d) / 2; mira(m).on < x ? e = m : d = m }
      const { N } = mira(e); if (meta) entra(A.reduce((m, l) => Math.abs(base[L.indexOf(l)].c - e) < Math.abs(base[L.indexOf(m)].c - e) ? l : m))
      L.forEach((l, i) => { const c = N[i].e + N[i].w / 2, K = N[i].w / base[i].w; l.style.transform = a ? `translate(${c - base[i].c}px,0) scale(${K})` : ""; l.style.setProperty("--inv", 1 / K); if (l === sota) nom.style.transform = `translate(calc(${c}px - 50%),${base[i].w - N[i].w - 2}px)` })
    }
    const volta = () => { a += (meta - a) * .24; if (Math.abs(meta - a) < .004) a = meta; pinta(); f = a !== meta ? requestAnimationFrame(volta) : 0 }
    const surt = () => { meta = 0; sota?.classList.remove("sota"); sota = null; nom.classList.remove("hi"); f ||= requestAnimationFrame(volta) }
    const entra = (l) => { if (l === sota) return; sota?.classList.remove("sota"); sota = l; l.classList.add("sota"); nom.textContent = l.dataset.nom; nom.classList.add("hi"); }
    k.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || innerWidth <= 640) return; if (!meta) mida(); x = e.clientX - k.getBoundingClientRect().left; if (calma.matches) { meta = 1; a = 0; pinta(); return } meta = 1; f ||= requestAnimationFrame(volta) })
    k.addEventListener("pointerleave", () => sota && surt())
    // en clicar, la icona bota com quan s'obre una app
    L.forEach((l) => l.dataset.nom && l.addEventListener("click", () => { if (!calma.matches) l.firstElementChild.animate([0, -26, 0, -13, 0].map((y, i) => ({ translate: `0 ${y}px`, easing: i % 2 ? "cubic-bezier(.5,0,.9,.6)" : "cubic-bezier(.1,.5,.5,1)" })), 820); if (innerWidth <= 640) { mida(); a = 0; entra(l); nom.style.transform = `translate(calc(${l.offsetLeft + l.offsetWidth / 2}px - 50%),${l.offsetTop - 2}px)`; clearTimeout(k.t); k.t = setTimeout(surt, 1500) } }))
    addEventListener("resize", () => { a = meta = 0; L.forEach((l) => { l.style.transform = "" }) })
  })

  // Presentació: s'encén paraula a paraula en baixar
  const intro = document.querySelector("[data-intro]")
  // Programació: les lletres es barregen com codi i es tornen a escriure
  const barreja = (el) => {
    if (calma.matches || el.dataset.r) return
    const t = el.querySelector(".t"), bo = t.textContent, LL = "abcdefghijklmnopqrstuvwxyz01<>/{}"; let i = 0, n = 0; el.dataset.r = 1
    const pas = () => { if (i >= bo.length) { clearInterval(n); t.textContent = bo; delete el.dataset.r; return } t.textContent = [...bo].map((c, k) => (k < i ? c : LL[Math.random() * LL.length | 0])).join(""); i += .5 }
    pas(); n = setInterval(pas, 34)
  }
  // La firma s'escriu sola en entrar, traç a traç, un cop ja hi ha el nom i el botó
  const firma = document.querySelector("[data-firma]")
  if (firma) {
    if (quiet || calma.matches || !("IntersectionObserver" in window)) firma.classList.add("tot")
    else { const mira = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return
      mira.disconnect(); const T = $("mask path", firma), D = [820, 260, 260, 380, 100]; let e = 550
      T.forEach((p, i) => { p.style.cssText = `--d:${D[i]}ms;--e:${e}ms`; e += D[i] + (i ? 40 : 70) })
      firma.querySelector(".tinta").setAttribute("mask", "url(#ploma)"); firma.classList.add("escriu")
      T.at(-1).addEventListener("animationend", () => { firma.classList.replace("escriu", "tot"); firma.querySelector(".tinta").removeAttribute("mask") }, { once: true })
    }, { threshold: .7 })
    mira.observe(firma) }
  }
  if (intro) {
    const trossos = $(".m,.dis,.gin", intro), primers = $(".m,.dis,.gin", intro.firstElementChild).length
    if (calma.matches) { intro.classList.add("tot"); trossos.forEach((el) => el.classList.add("ences")) }
    else {
      // els dibuixos no ocupen lloc fins que surten: es mira com quedarà tot acabat, es reserva l'alçada i es fixen els salts de línia, i així res no es mou de lloc
      const amples = new Set()
      // en mesurar, les animacions d'entrada tornen a començar: les de les paraules que ja hi eren es donen per fetes
      const enllesteix = () => intro.getAnimations({ subtree: true }).forEach((a) => a.effect.getComputedTiming().endTime < 1e6 && a.finish())
      const reserva = () => {
        amples.forEach((a) => a.cancel()); intro.style.minHeight = ""; $("br.fix", intro).forEach((x) => x.remove()); const nous = trossos.filter((el) => !el.classList.contains("ences")); nous.forEach((el) => el.classList.add("ences")); intro.classList.add("mesura", "tot")
        const h = intro.offsetHeight, salts = []; alt = parseFloat(getComputedStyle(intro).lineHeight); for (const p of intro.children) { const dalt = p.getBoundingClientRect().top; let x = 0; for (const el of $(".junt,.gin,.m", p)) { if (el.matches(".junt .m")) continue; const r = el.getBoundingClientRect(), l = Math.floor((r.top + r.height / 2 - dalt) / alt); if (l > x) salts.push(el); x = l } }
        salts.forEach((el) => { if (el.previousElementSibling?.tagName !== "BR") el.before(Object.assign(document.createElement("br"), { className: "fix" })) })
        intro.classList.remove("tot"); nous.forEach((el) => el.classList.remove("ences")); void intro.offsetHeight; intro.classList.remove("mesura"); intro.style.minHeight = h + "px"; enllesteix()
      }
      reserva(); document.fonts?.ready.then(reserva); let w = innerWidth; addEventListener("resize", () => { if (w !== innerWidth) { w = innerWidth; reserva() } })
      const encen = (el) => el.classList.add("viu", "ences")
      // La paraula s'encén normal i tot seguit es transforma. El text i les paraules van en una sola fila: el text s'espera un moment a cadascuna i així mai no li passa al davant
      const transforma = (el) => {
        const parts = el.matches(".d-codi,.d-retol") ? [el.querySelector(".t")] : $(".canvi", el), ample = (x) => parseFloat(getComputedStyle(x).width), a = parts.map(ample)
        parts.forEach((x, i) => x.style.setProperty("--d", i * 90 + "ms")); encen(el)
        parts.map(ample).forEach((z, i) => { const m = parts[i].animate([{ width: a[i] + "px" }, { width: z + "px" }], { duration: 380, delay: i * 90, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" }); amples.add(m); m.onfinish = m.oncancel = () => amples.delete(m) })
        if (el.matches(".d-codi")) barreja(el)
      }
      // La llum avança seguida, com una taca amb la vora difuminada: cada paraula s'encén d'esquerra a dreta, segons on és la llum, i no de cop (en Pol, 26-12-2026).
      // Es compta en paraules; una paraula animada val per quatre. El primer paràgraf s'encén sol en entrar i la resta, en baixar
      const VORA = 6, n = trossos.length, normal = trossos.map((el) => el.matches(".m")), lloc = []; let llarg = 0
      trossos.forEach((_, i) => { if (i === primers) llarg += VORA; lloc.push(llarg); llarg += normal[i] ? 1 : 4 }); llarg += VORA
      const P = lloc[primers], suau = (x) => (x = Math.min(1, Math.max(0, x)), x * x * (3 - 2 * x))
      let llum = 0, guia = 0, meta = 0, fets = 0, raf = 0, abans = 0, passat = -1e9, pausa = 0, esp = normal.indexOf(false)
      const toca = () => lloc[esp] + VORA / 2, seguent = () => { esp = normal.indexOf(false, esp + 1); if (esp < 0) esp = n }
      const pinta = () => {
        for (let i = fets; i < n && lloc[i] < llum; i++) {
          const el = trossos[i], d = llum - lloc[i]
          if (normal[i]) {
            if (d - 1 >= VORA) { if (!el.classList.contains("viu")) { el.classList.remove("vora"); el.removeAttribute("style"); encen(el) } }
            else { el.classList.add("vora"); el.style.setProperty("--a", (.24 + .76 * suau(d / VORA)).toFixed(3)); el.style.setProperty("--b", (.24 + .76 * suau((d - 1) / VORA)).toFixed(3)) }
          } else if (i >= esp) el.style.setProperty("--l", (24 + 76 * suau((d - 1) / VORA)).toFixed(1) + "%")
        }
        while (fets < n && trossos[fets].classList.contains("viu")) fets++
      }
      const pas = (t) => {
        // dos passos seguits: arrenca i frena a poc a poc, sense cap estrebada
        const k = 1 - Math.exp(-Math.min(abans ? t - abans : 16, 50) / 105); abans = t
        guia += (meta - guia) * k; llum += (guia - llum) * k; if (meta - llum < .01) llum = guia = meta
        // les paraules animades, d'una en una: la llum s'espera un moment a cadascuna i el text del davant no li passa
        if (t - passat < pausa) llum = Math.min(llum, passa)
        else if (esp < n && llum >= toca()) {
          const el = trossos[esp]; llum = Math.min(llum, passa = lloc[esp] + 4); passat = t; pausa = meta - llum > 25 ? 60 : 90; seguent(); if (esp < n) llum = Math.min(llum, passa = Math.min(passa, toca() - .01))
          el.classList.add("llum"); el.style.removeProperty("--l"); setTimeout(transforma, 60, el)
        }
        pinta(); if (llum < meta) raf = requestAnimationFrame(pas); else raf = abans = 0
      }
      let passa = 0
      const engega = () => { raf ||= requestAnimationFrame(pas) }
      const part = (x) => x < P ? x / P : 1 + (x - P) / (llarg - P), punt = (f) => f < 1 ? f * P : P + (f - 1) * (llarg - P)
      llegit = () => part(llum) + " " + part(meta)
      if (quiet) { // ve d'un altre idioma: la llum torna on era i el que ja estava encès surt acabat, sense repetir cap animació
        llum = guia = punt(venia); meta = punt(anava)
        while (esp < n && llum >= toca()) { encen(trossos[esp]); seguent() }
        pinta(); enllesteix()
      }
      let sortida = null
      const mira = () => {
        const fi = Math.max(400, intro.getBoundingClientRect().bottom + scrollY - innerHeight * .62)
        let p = Math.min(1, scrollY / fi)
        // en un altre idioma el text pot fer una línia més o menys: la llum no es mou fins que no es baixa, i des d'allà va fins al final
        if (quiet && !sortida) sortida = [p, Math.max(0, part(meta) - 1)]
        if (sortida && p < 1) p = p <= sortida[0] ? sortida[1] : sortida[1] + (p - sortida[0]) * (1 - sortida[1]) / (1 - sortida[0])
        meta = Math.max(meta, P + p * (llarg - P))
        if (llum < meta) engega()
        if (p === 1) removeEventListener("scroll", mira)
      }
      // amb la lletra ja carregada (o al cap de 2,5 s, si no arriba): abans, l'alçada del text encara no és la bona i la llum compta malament
      const espera = (ms) => new Promise((fet) => setTimeout(fet, ms))
      Promise.all([espera(650), Promise.race([document.fonts?.ready, espera(2500)])]).then(() => { mira(); addEventListener("scroll", mira, { passive: true }) })
      // qui hi arriba amb el teclat ha de poder llegir l'enllaç
      intro.addEventListener("focusin", () => { meta = llarg; engega() })
    }

    // Icones d'IA: una sola etiqueta que llisca d'una a l'altra
    const cartell = intro.querySelector(".cartell"), noms = $(".cartell .cinta-t>span", intro)
    $(".app", intro).forEach((a, i) => a.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return
      cartell.classList.toggle("llisca", cartell.classList.contains("surt") && !calma.matches); void cartell.offsetWidth
      const ample = noms[i].offsetWidth, g = cartell.parentElement.getBoundingClientRect(), m = ample / 2 + 8, x = g.left + a.offsetLeft + a.offsetWidth / 2
      cartell.style.left = Math.max(m, Math.min(arrel.clientWidth - m, x)) - g.left + "px" // a sota de la icona, sense sortir de la pantalla
      cartell.style.width = ample + "px"; cartell.firstElementChild.style.translate = -noms[i].offsetLeft + "px"; cartell.classList.add("surt")
    }))
    cartell?.parentElement.addEventListener("pointerleave", () => cartell.classList.remove("surt"))
    // Intel·ligència artificial: en passar-hi per sobre, les lletres es tornen uns i zeros i es refan soles
    $(".d-ia", intro).forEach((el) => el.addEventListener("pointerenter", () => {
      if (calma.matches || el.dataset.r || !el.classList.contains("ences")) return
      const t = el.querySelector(".t"), bo = t.textContent, r = document.createRange(), x0 = t.getBoundingClientRect().left; let i = 0, n = 0
      // on cau cada lletra: els números omplen només el tros que encara no s'ha refet i res no es mou
      const lloc = [...Array(bo.length + 1).keys()].map((k) => { r.setStart(t.firstChild, 0); r.setEnd(t.firstChild, k); return k ? r.getBoundingClientRect().right - x0 : 0 })
      el.dataset.r = 1; t.style.cssText = `width:${t.getBoundingClientRect().width}px;white-space:nowrap`; t.textContent = "01010101"; r.selectNodeContents(t); const xifra = r.getBoundingClientRect().width / 8
      const tros = (a, z) => { const k = Math.min(z, Math.max(a, Math.floor(i))); return bo.slice(a, k) + Array.from({ length: Math.max(0, Math.floor((lloc[z] - lloc[k]) / xifra)) }, () => Math.random() * 2 | 0).join("") }
      const pas = () => {
        if (i >= bo.length) { clearInterval(n); t.textContent = bo; t.removeAttribute("style"); delete el.dataset.r; return }
        const e = bo.indexOf(" "); t.textContent = e < 0 ? tros(0, bo.length) : tros(0, e) + " " + tros(e + 1, bo.length); i += .5
      }
      pas(); n = setInterval(pas, 1600 / (bo.length * 2 + 1)) // el mateix que dura el seu so
    }))
    $(".d-codi", intro).forEach((el) => el.addEventListener("pointerenter", () => el.classList.contains("ences") && barreja(el)))
    // Sons de la presentació: només quan el ratolí es mou i entra en una paraula o icona ja encesa. Ni en carregar la pàgina ni quan el text passa per sota en baixar.
    // El dibuix fa el seu gest alhora que sona: surt de com estigui en aquell moment i, en acabar, l'animació de sempre continua
    const estil = (x) => getComputedStyle(x), temps = (el, noms, t) => el.getAnimations({ subtree: true }).forEach((a) => { if (noms.includes(a.animationName)) a.currentTime = t })
    let girs = []
    const GESTOS = {
      retol: (el) => { temps(el, ["neo"], 730); el.querySelector(".on").animate([[.9, 0], [.9, .05], [.05, .06], [.05, .24], [.8, .25], [.8, .3], [.05, .31], [.05, .39], [.9, .4], [.9, .45], [.05, .46], [.05, .68], [1, .7], [1, 1]].map(([opacity, offset]) => ({ opacity, offset })), 520) },
      diana: (el) => {
        const d = el.querySelector(".dard"), { translate, opacity } = estil(d); temps(el, ["dard", "di-t", "di-o"], 447)
        d.animate([{ translate, opacity }, { translate: "11px -11px", opacity: 0, offset: .2 }, { translate: "17px -17px", opacity: 0, offset: .22 }, { translate: "15px -15px", opacity: 1, offset: .34, easing: "cubic-bezier(.6,0,1,.7)" }, { translate: "-1px 1px", opacity: 1, offset: .75 }, { translate: "0px 0px", opacity: 1 }], 600)
      },
      marcador: (el) => { const a = el.querySelector(".agulla"), { rotate } = estil(a); temps(el, ["agulla"], 1704); a.animate([{ rotate, easing: "ease-in-out" }, { rotate: "-68deg", offset: .25, easing: "cubic-bezier(.4,0,.3,1)" }, { rotate: "61deg", offset: .82 }, { rotate: "53deg", offset: .91 }, { rotate: "56deg" }], 900) },
      // vuit dents i una volta cada 5 s, 0,625 s per dent: cada dent del dibuix són dos tocs, i es frena amb ells
      rodes: (el) => { girs.forEach(clearTimeout); girs = []; el.getAnimations({ subtree: true }).forEach((a) => { if (a.animationName === "roda") DENTS.forEach(([t], i) => { if (!(i % 2)) girs.push(setTimeout(() => a.updatePlaybackRate(DENTS[i + 2] ? .625 / (DENTS[i + 2][0] - t) : 1), t * 1000)) }) }) },
      // l'endoll es connecta al 37% de l'animació (1.924 ms): comença separat i hi arriba just amb el «pop»
      meitats: (el) => {
        const ara = [".m1", ".m2", ".pont svg", ".presa"].map((s) => { const q = el.querySelector(s), { translate, scale, backgroundPositionX } = estil(q); return [q, { translate, scale, backgroundPositionX }] })
        temps(el, ["m2", "verd-e", "verd-d", "endoll", "presa", "forats", "guspira"], 1924 - UP * 1000); ara.forEach(([q, x]) => q.animate([x, {}], { duration: 110, easing: "ease-out" }))
      },
      robot: (el) => { const q = (s, k, ms) => el.querySelector(s).animate(k, ms); q(".ro-u", { opacity: [0, 0] }, 900); q(".ro-f", { opacity: [1, 1] }, 900); q(".ro-g", { transform: ["none", "translateY(-2px)", "none", "translateY(-1px)", "none"] }, 420) },
    }
    const sonaPeca = (el) => {
      const n = el.dataset.dis || "icones"
      if (!intro.classList.contains("tot") && !el.classList.contains("ences") && !el.closest(".g-apps.viu")) return
      let x; if (n === "auto") { // l'interruptor canvia des de com està
        x = +estil(el.querySelector(".inter")).getPropertyValue("--on") < .5; if (!calma.matches) temps(el, ["interruptor"], x ? 1200 : 4250)
      } else if (!calma.matches) GESTOS[n]?.(el)
      so(n, x)
    }
    let sobre = null, on = ""
    intro.addEventListener("pointermove", (e) => {
      const ara = e.clientX + "," + e.clientY; if (e.pointerType !== "mouse" || ara === on) return
      on = ara; const el = e.target.closest(".dis,.app"); if (el === sobre) return
      sobre = el; if (el) sonaPeca(el)
    })
    intro.addEventListener("pointerleave", () => { sobre = null })
    if ("IntersectionObserver" in window) new IntersectionObserver(([x]) => intro.classList.toggle("lluny", !x.isIntersecting)).observe(intro)
  }

  // Cintes dels marges (en Pol, 28-12-2026): a l'esquerra, codi (files de números que corren per dins de la corba); a la dreta, pintura (una pinzellada amb regalims, taques i gotes).
  // El traç de l'SVG marca el camí i es veu si no hi ha JavaScript; aquí es pinta cada cinta en una tela.
  // Les de l'entrada es dibuixen soles; les de mitja pàgina, segons es baixa, d'anada i de tornada i amb una mica d'inèrcia
  const cintes = $("[data-cintes] .cinta").map((svg, n) => ({ svg, n, trac: svg.firstElementChild, codi: svg.dataset.estil === "codi", ample: svg.viewBox.baseVal.width, entra: !!svg.closest(".entra"), p: calma.matches ? 1 : 0, meta: calma.matches ? 1 : 0 }))
  if (cintes.length) {
    const PAS = 3, GRUIX = 32, SIGNES = "0101010101234567890123456789{}<>/=;"
    // atzar sempre igual: el dibuix no canvia cada cop que es carrega la pàgina
    const daus = (a) => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
    const xifra = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
    const onades = (x, k) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (xifra(i, k) * (1 - u) + xifra(i + 1, k) * u) * 2 - 1 }
    // el camí, en punts cada tres unitats: posició i direcció
    const cami = (c) => {
      c.llarg = c.trac.getTotalLength(); const m = c.m = Math.floor(c.llarg / PAS); c.X = new Float32Array(m + 1); c.Y = new Float32Array(m + 1); c.U = new Float32Array(m + 1); c.V = new Float32Array(m + 1)
      // demanar cada punt al navegador és lent: se'n demana un de cada sis i els del mig surten d'una corba que passa per tots
      const N = 6, n = Math.ceil(m / N), Q = Array.from({ length: n + 3 }, (_, j) => c.trac.getPointAtLength(Math.max(0, j - 1) * N * PAS)); Q[0] = { x: 2 * Q[1].x - Q[2].x, y: 2 * Q[1].y - Q[2].y }
      const corba = (a, b, d, e, t) => b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)))
      for (let i = 0; i <= m; i++) { const j = Math.min(n - 1, Math.floor(i / N)), t = i / N - j; if (j >= n - 2) { const q = c.trac.getPointAtLength(i * PAS); c.X[i] = q.x; c.Y[i] = q.y } else { const [a, b, d, e] = [Q[j], Q[j + 1], Q[j + 2], Q[j + 3]]; c.X[i] = corba(a.x, b.x, d.x, e.x, t); c.Y[i] = corba(a.y, b.y, d.y, e.y, t) } }
      for (let i = 0; i <= m; i++) { const a = Math.max(0, i - 1), z = Math.min(m, i + 1), x = c.X[z] - c.X[a], y = c.Y[z] - c.Y[a], h = Math.hypot(x, y) || 1; c.U[i] = x / h; c.V[i] = y / h }
      if (!c.codi) return
      // on el llaç es creua amb ell mateix, el tros de sobre tapa el de sota
      for (let i = 0; i < m && !c.creua; i += 4) for (let j = i + 60; j < m; j += 4) if (Math.hypot(c.X[i] - c.X[j], c.Y[i] - c.Y[j]) < 9) { c.creua = j * PAS; break }
    }
    const punt = (c, s, o) => { const i = Math.min(c.m, Math.max(0, Math.round(s / PAS))); return [c.X[i] - c.V[i] * o, c.Y[i] + c.U[i] * o, i] }
    const munta = (c) => {
      const r = c.svg.getBoundingClientRect(); c.tela?.remove(); c.tela = null; c.gotes?.forEach((x) => x.remove()); c.gotes = []
      if (!r.width) return
      if (!c.X) cami(c)
      const caixa = c.svg.parentElement, o = caixa.getBoundingClientRect(), e = r.width / c.ample, b = c.trac.getBBox(), d = Math.min(devicePixelRatio || 1, 3), g = (c.codi ? GRUIX + 6 : 120) * e + 4, baix = c.codi ? g : 230 * e
      const a = r.left + b.x * e, z = r.left + (b.x + b.width) * e
      const x0 = Math.max(0, Math.floor(a - g)), x1 = Math.min(arrel.clientWidth, Math.ceil(z + g)), y0 = Math.max(0, Math.floor(r.top + scrollY + b.y * e - g)) - scrollY, y1 = Math.min(arrel.scrollHeight - scrollY, Math.ceil(r.top + (b.y + b.height) * e + baix))
      if (x1 <= x0) return
      const t = document.createElement("canvas"), l = t.getContext("2d", c.codi ? {} : { willReadFrequently: true }) // la pintura, sense la targeta gràfica: les vores surten més fines
      if (!l) return
      t.width = (x1 - x0) * d; t.height = (y1 - y0) * d; t.style.cssText = `left:${x0 - o.left}px;top:${y0 - o.top}px;width:${x1 - x0}px;height:${y1 - y0}px`
      Object.assign(c, { l, d, e, tela: t, ox: r.left - x0, oy: r.top - y0, w: x1 - x0, h: y1 - y0 })
      c.codi ? lletra(c) : pinzell(c, caixa, x0 - o.left, y0 - o.top); caixa.append(t); c.svg.classList.add("copiada")
    }

    // Codi
    const lletra = (c) => { const g = 2 * GRUIX * c.e; c.files = Math.max(2, Math.round(g / 10.5)); c.mida = Math.min(13, g / c.files * 1.16); c.passa = c.mida * .68; c.motlle = null }
    const motlle = (c, tema) => { // cada signe, dibuixat un sol cop al doble de mida i en dos tons
      const k = c.d * 2, q = Math.ceil(c.mida * 1.4 * k), t = document.createElement("canvas"), l = t.getContext("2d"); t.width = q * SIGNES.length; t.height = q * 2
      l.font = `600 ${c.mida * k}px "Geist Mono",ui-monospace,monospace`; l.textAlign = "center"; l.textBaseline = "middle"
      ;(tema === "fosc" ? ["#27c472", "#a4ffcf"] : ["#17a860", "#05713a"]).forEach((color, i) => { l.fillStyle = color; [...SIGNES].forEach((s, n) => l.fillText(s, (n + .5) * q, (i + .5) * q)) })
      return { t, q, tema }
    }
    const pintaCodi = (c, ara) => {
      const { l, d, e } = c, tema = arrel.dataset.tema; if (c.motlle?.tema !== tema) c.motlle = motlle(c, tema)
      const { t, q } = c.motlle, S = c.llarg * e, fi = S * c.p, A = c.mida * 1.4 * d, seg = ara / 1000, dalt = c.tela.getBoundingClientRect().top, y0 = -20 - dalt, y1 = innerHeight + 20 - dalt
      l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.clearRect(0, 0, c.tela.width, c.tela.height)
      if (c.p <= 0) return
      const tros = (sa, sz) => {
        for (let j = 0; j < c.files; j++) {
          const o = ((j + .5) / c.files - .5) * 2 * GRUIX, v = 20 + 22 * xifra(j, 7 + c.n), corre = seg * v, llum = 150 + 60 * xifra(j, 3), cua = 260 + 160 * xifra(j, 5)
          for (let k = Math.ceil((sa - corre) / c.passa); ; k++) {
            const s = k * c.passa + corre; if (s >= sz) break
            const i = s / e / PAS, i0 = i | 0; if (i0 >= c.m) break
            const f = i - i0, u = c.U[i0], w = c.V[i0], x = c.X[i0] + (c.X[i0 + 1] - c.X[i0]) * f - w * o, y = (c.Y[i0] + (c.Y[i0 + 1] - c.Y[i0]) * f + u * o) * e + c.oy
            if (y < y0 || y > y1 || y < -12 || y > c.h + 12) continue
            const px = x * e + c.ox; if (px < -12 || px > c.w + 12) continue
            const tria = xifra(k * 31 + j, 11 + c.n), signe = SIGNES.length * xifra(k, j * 17 + 1 + Math.floor(seg * (.25 + tria) + tria * 9)) | 0
            // una llum que corre més de pressa que els números, amb cua; i la punta, encesa mentre es dibuixa
            const z = ((s - seg * llum + j * 97) % cua + cua) % cua / cua, viu = Math.max(z ** 5, c.p < 1 ? 1 - Math.min(1, (fi - s) / 60) : 0)
            const vora = Math.min(1, s / S / c.fos) || 0
            l.globalAlpha = Math.min(1, .46 + .4 * tria + .6 * viu) * (c.fos ? .1 + .9 * vora : 1)
            l.setTransform(u, w, -w, u, px * d, y * d); l.drawImage(t, signe * q, viu > .35 ? q : 0, q, q, -A / 2, -A / 2, A, A)
          }
        }
      }
      const c0 = c.creua ? Math.min(fi, (c.creua - 74) * e) : fi, c1 = c.creua ? Math.min(fi, (c.creua + 74) * e) : fi
      tros(0, c0); if (c1 < fi) tros(c1, fi)
      if (c1 > c0) {
        l.setTransform(d, 0, 0, d, 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = "destination-out"; l.lineWidth = 2 * GRUIX * e + 5; l.lineCap = "butt"; l.beginPath()
        for (let s = c0; s <= c1; s += PAS * e) { const [x, y] = punt(c, s / e, 0); l.lineTo(x * e + c.ox, y * e + c.oy) }
        l.stroke(); l.globalCompositeOperation = "source-over"; tros(c0, c1)
      }
    }

    // Pintura
    const taca = (X, Y, R, dau) => { // una taca de vora tova; les grosses, amb algun braç acabat en bola i esquitxos al voltant. Cada forma s'omple a part
      const n = 48, k = dau() * 9, gran = R > 7, tou = gran ? 1 : .55, P = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = R * (1 + tou * (.15 * Math.sin(2 * a + k) + .08 * Math.sin(3 * a + k * 2) + .035 * Math.sin(5 * a + k * 3))); return [X + Math.cos(a) * r, Y + Math.sin(a) * r] })
      const bola = (x, y, r) => { const f = new Path2D(); f.arc(X + x, Y + y, r, 0, 7); return f }, mig = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cos = new Path2D(), F = [cos]
      cos.moveTo(...mig(P[n - 1], P[0])); P.forEach((a, i) => cos.quadraticCurveTo(...a, ...mig(a, P[(i + 1) % n]))); cos.closePath()
      if (gran) for (let i = 0, v = dau() * 7; i < 2; i++, v += 1.7 + dau() * 2.2) {
        const f = new Path2D(), D = R * (1.3 + dau() * .75), g = R * (.1 + dau() * .09), u = Math.cos(v), w = Math.sin(v), q = (d, h) => [X + u * d - w * h, Y + w * d + u * h]
        f.moveTo(...q(R * .7, g * 4)); f.quadraticCurveTo(...q(R * 1.08, g * .8), ...q(D, g * .6)); f.lineTo(...q(D, -g * .6)); f.quadraticCurveTo(...q(R * 1.08, -g * .8), ...q(R * .7, -g * 4)); f.closePath(); F.push(f, bola(u * D, w * D, g * 1.4))
      }
      for (let i = 0; i < (gran ? 6 : 1); i++) { const v = dau() * 7, D = R * (1.6 + dau() * 1.5); F.push(bola(Math.cos(v) * D, Math.sin(v) * D, Math.max(.7, R * (.06 + dau() * .17)))) }
      return F
    }
    const pinzell = (c, caixa, esq, dalt) => {
      const { l, d, e, llarg: L } = c, dau = daus(40 + c.n * 7), base = document.createElement("canvas"), b = base.getContext("2d", { willReadFrequently: true })
      const T = [e * d, 0, 0, e * d, c.ox * d, c.oy * d], k = c.n * 100, gruix = (s, v) => GRUIX - 3 + 3.6 * onades(s / 84, k + v) + 1.3 * onades(s / 23, k + v + 2)
      base.width = c.tela.width; base.height = c.tela.height; b.setTransform(...T); l.setTransform(...T); b.lineCap = b.lineJoin = l.lineCap = l.lineJoin = "round"
      const G = document.querySelector(c.trac.getAttribute("stroke").slice(4, -1)), q = b.createLinearGradient(...["x1", "y1", "x2", "y2"].map((x) => +G.getAttribute(x)))
      for (const s of G.children) q.addColorStop(+s.getAttribute("offset"), s.getAttribute("stop-color"))
      // el cos, amb la vora irregular
      b.fillStyle = q; b.beginPath(); for (const v of [1, -1]) for (let i = 0; i <= c.m; i += 2) { const s = (v > 0 ? i : c.m - i) * PAS, [x, y] = punt(c, s, v * gruix(s, v)); b.lineTo(x, y) } b.closePath(); b.fill()
      // el rastre dels pèls del pinzell
      const pel = (o, a, z, w) => { b.lineWidth = w; b.beginPath(); const f = dau() * 99; for (let s = a; s <= z; s += 12) { const [x, y] = punt(c, s, o + 1.6 * onades(s / 130 + f, k)); b.lineTo(x, y) } b.stroke() }
      b.globalCompositeOperation = "source-atop"
      for (let i = 0; i < L / 26; i++) { const a = dau() * L, clar = dau() < .55; b.strokeStyle = clar ? "#ffd9a0" : "#d8481a"; b.globalAlpha = clar ? .16 + dau() * .24 : .08 + dau() * .13; pel((dau() * 2 - 1) * GRUIX * .92, a, Math.min(L, a + 120 + dau() * 520), 1.6 + dau() * 4.4) }
      // les de mitja pàgina s'acaben amb el pinzell sec
      if (!c.entra) { b.globalCompositeOperation = "destination-out"; for (let i = 0; i < 26; i++) { b.globalAlpha = .55 + dau() * .45; pel((dau() * 2 - 1) * GRUIX, L * (.6 + dau() * .3), L, 1.5 + dau() * 4) } }
      c.base = base; c.q = q
      c.pels ??= Array.from({ length: 12 }, (_, i) => { const f = new Path2D(), o = ((i + .5) / 12 - .5) * 2.35 * GRUIX; for (let s = 0; s <= L; s += 9) { const [x, y] = punt(c, s, o); f.lineTo(x, y) } return { f, o: 1 - .0011 * o, lag: 8 + 62 * xifra(i, k + 9) } })
      // regalims: surten de la vora de sota i baixen rectes
      const vell = c.peces, P = []; let s = 60 + dau() * 60
      const dins = (x, y) => x * e + c.ox > -10 && x * e + c.ox < c.w - 4 && y * e + c.oy > 10
      while (s < L * (c.entra ? 1 : .66)) {
        const i = Math.round(s / PAS), v = c.U[i] > 0 ? 1 : -1, cau = Math.abs(c.U[i]), r = [dau(), dau(), dau()], [x, y] = punt(c, s, v * (gruix(s, v) - 3))
        if (cau > .3 && dins(x, y) && (c.ample < 780 || x > 250)) { // a les estretes, a l'esquerra no: caurien sobre el títol de sota
          const w = 3.2 + r[0] * 3.6; P.push({ tipus: 0, s, x, y, w, h: (r[1] < .3 ? 95 + r[2] * 75 : 24 + r[2] * 46) * Math.min(1, .45 + cau), a: punt(c, s - v * w * 2.6, v * (gruix(s, v) - 4)), z: punt(c, s + v * w * 2.6, v * (gruix(s, v) - 4)) }) }
        s += 26 + r[1] * 74
      }
      // taques i esquitxos; en pantalles sense marge no, que caurien sobre la signatura
      for (s = 40 + dau() * 70; s < L; s += 48 + dau() * 100) { const r = [dau(), dau(), dau(), dau()], R = r[0] < .24 ? 11 + r[1] * 8 : 2.2 + r[1] * 4.6, [x, y] = punt(c, s, (r[2] < .5 ? -1 : 1) * (GRUIX + 12 + R + r[3] * 44)), f = taca(x, y, R, dau); if (dins(x, y) && arrel.clientWidth > 1039) P.push({ tipus: 1, s, x, y, f }) }
      P.forEach((x, i) => { x.g = vell?.[i]?.g ?? (calma.matches || quiet ? 1 : 0) }); c.peces = P
      // de tant en tant, una gota cau dels regalims més llargs
      if (!calma.matches) c.gotes = P.filter((x) => !x.tipus && x.h > 60).slice(0, 4).map((x, i) => { const g = document.createElement("i"), m = Math.max(3, x.w * 2.1 * e); g.className = "gota"; g.style.cssText = `left:${esq + c.ox + x.x * e - m / 2}px;top:${dalt + c.oy + (x.y + x.h) * e - m}px;width:${m}px;height:${m}px;--t:${7 + i * 2.3}s;--d:${-i * 2.9}s;--h:${Math.round(150 + 90 * dau())}px`; g.peca = x; caixa.append(g); return g })
    }
    const pintaPintura = (c) => {
      const { l, d, e } = c, L = c.llarg; l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.clearRect(0, 0, c.tela.width, c.tela.height)
      if (c.p > 0) {
        if (c.p < 1) { // la punta del pinzell: cada pèl arriba una mica més lluny o més a prop
          l.setTransform(e * d, 0, 0, e * d, c.ox * d, c.oy * d); l.strokeStyle = "#000"; l.lineWidth = GRUIX * 2.35 / 12 + 2.5
          for (const x of c.pels) { const s = L * c.p - x.lag * Math.min(1, (1 - c.p) * 8); if (s > 0) { l.setLineDash([s * x.o, L * 3]); l.stroke(x.f) } }
          l.setLineDash([]); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = "source-in"
        }
        l.drawImage(c.base, 0, 0); l.globalCompositeOperation = "source-over"
      }
      l.fillStyle = c.q
      for (const x of c.peces) {
        if (x.g < .01) continue
        l.setTransform(e * d, 0, 0, e * d, c.ox * d, c.oy * d)
        if (x.tipus) { const k = x.g < 1 ? 1 - (1 - x.g) ** 2 * Math.cos(x.g * 5) : 1; l.translate(x.x, x.y); l.scale(k, k); l.translate(-x.x, -x.y); x.f.forEach((f) => l.fill(f)); continue }
        const { w } = x, h = x.h * x.g, R = w * 1.28, y = x.y + Math.max(h, R), q = Math.min(w * 3, h * .7), [ax, ay] = x.a, [zx, zy] = x.z, [mx, my, nx, ny] = ax < zx ? [ax, ay, zx, zy] : [zx, zy, ax, ay]
        l.beginPath(); l.moveTo(mx, my); l.quadraticCurveTo(x.x - w, x.y + 2, x.x - w * .86, x.y + q); l.bezierCurveTo(x.x - w * .8, y - R * 2.4, x.x - R, y - R * 1.5, x.x - R, y - R); l.arc(x.x, y - R, R, Math.PI, 0, true); l.bezierCurveTo(x.x + R, y - R * 1.5, x.x + w * .8, y - R * 2.4, x.x + w * .86, x.y + q); l.quadraticCurveTo(x.x + w, x.y + 2, nx, ny); l.closePath(); l.fill()
      }
    }

    const soles = cintes.filter((c) => c.entra), baixant = cintes.filter((c) => !c.entra); let raf = 0, abans = 0
    const surt = (c) => { const a = c.trac.getAnimations()[0]; return !a || a.playState === "finished" ? 1 : Math.max(0, 1 - parseFloat(getComputedStyle(c.trac).strokeDashoffset) / 1.1) }
    const pas = (t) => {
      const dt = Math.min(50, t - (abans || t - 16)); let viu = false
      if (t - abans < 12) { raf = requestAnimationFrame(pas); return } // en pantalles ràpides, no més de 60 cops per segon
      abans = t
      for (const c of cintes) {
        if (!c.tela) continue
        const p = c.p, r = c.tela.getBoundingClientRect(), prop = r.bottom > -40 && r.top < innerHeight + 40
        if (c.entra) { if (p < 1) c.p = surt(c) } else { const q = c.meta - p; if (q) c.p = Math.abs(q) < .001 ? c.meta : p + q * (1 - Math.exp(-dt / 140)) }
        const mou = c.p !== p || (c.entra ? c.p < 1 : c.p !== c.meta); viu ||= mou
        if (c.codi) { if (prop) { if (mou || t - (c.vist || 0) > 30) { c.vist = t; pintaCodi(c, t) } viu = true } continue } // un cop dibuixat, 30 cops per segon: es veu igual i gasta la meitat
        let canvia = mou; const fi = c.llarg * c.p
        for (const x of c.peces) { const obj = fi > x.s + 30 || c.p === 1 ? 1 : 0; if (x.g === obj) continue; x.g += (obj - x.g) * (1 - Math.exp(-dt / (obj ? x.tipus ? 130 : 900 : 160))); if (Math.abs(obj - x.g) < .004) x.g = obj; canvia = true }
        for (const g of c.gotes) g.classList.toggle("cau", g.peca.g > .97)
        if (canvia) { viu = true; if (prop || mou) pintaPintura(c) }
      }
      raf = viu ? requestAnimationFrame(pas) : 0
    }
    const engega = () => { if (!calma.matches) raf ||= requestAnimationFrame(pas) }
    const pinta = (c) => { if (c.tela) c.codi ? pintaCodi(c, performance.now()) : pintaPintura(c) }
    const mira = () => {
      const alt = innerHeight, fi = scrollY + alt >= arrel.scrollHeight - 4
      for (const c of baixant) { const r = c.svg.getBoundingClientRect(); if (!r.width || !c.X) continue
        // la punta va sempre a la mateixa alçada de la pantalla: es busca quin tros de traç hi arriba
        const y = (alt * .78 - r.top) / (r.width / c.ample), k = c.Y.findIndex((v) => v > y); c.meta = fi || k < 0 ? 1 : k ? (k - 1 + (y - c.Y[k - 1]) / (c.Y[k] - c.Y[k - 1])) / c.m : 0 }
      engega()
    }
    cintes.forEach((c) => { c.fos = c.svg.matches(".mig .esq") ? .38 : 0; munta(c) }); if (!calma.matches) mira(); if (quiet) cintes.forEach((c) => { c.p = c.entra ? surt(c) : c.meta; c.peces?.forEach((x) => (x.g = c.llarg * c.p > x.s + 30 || c.p === 1 ? 1 : 0)) }); cintes.forEach(pinta); engega()
    let mida = arrel.clientWidth + "/" + devicePixelRatio
    if (!calma.matches) addEventListener("scroll", mira, { passive: true })
    addEventListener("resize", () => { const m = arrel.clientWidth + "/" + devicePixelRatio; if (m !== mida) { mida = m; cintes.forEach(munta); cintes.forEach(pinta) } if (!calma.matches) mira() })
    // la lletra del codi pot arribar més tard, i el color canvia amb el tema
    document.fonts?.load('600 20px "Geist Mono"', "0").then(() => cintes.forEach((c) => { if (c.codi) { c.motlle = null; pinta(c) } }), () => {})
    new MutationObserver(() => cintes.forEach((c) => c.codi && pinta(c))).observe(arrel, { attributeFilter: ["data-tema"] })
  }

  // Finestres amb vídeo: van en bucle mentre es veuen; si surten del tot de la pantalla, hi tornen des del principi. Amb moviment reduït, es queda la imatge
  const videos = document.querySelectorAll("[data-video]")
  if (videos.length && "IntersectionObserver" in window) {
    const veu = new Set(), posa = (v) => { if (veu.has(v) && !calma.matches && !v.closest(".vitrina.gl li:not(.si)")) v.play().catch((e) => { if (e.name !== "AbortError") v.poster = v.dataset.video }); else v.pause() }
    videos.forEach((v) => { v.dataset.video ||= v.poster; if (v.dataset.petit && innerWidth < 641) v.src = v.dataset.petit; if (!calma.matches && !v.closest("[data-vitrina]")) v.removeAttribute("poster") }) // comença des de la finestra buida, sense parpelleig
    const miraV = new IntersectionObserver((l) => l.forEach((x) => { const v = x.target; x.intersectionRatio >= .3 ? veu.add(v) : veu.delete(v); if (!x.isIntersecting && v.currentTime) { v.pause(); v.currentTime = 0 } posa(v) }), { threshold: [0, .3] })
    const aprop = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting && !calma.matches) { x.target.preload = "auto"; aprop.unobserve(x.target) } }), { rootMargin: "600px" })
    videos.forEach((v) => { if (!v.closest("[data-vitrina]")) aprop.observe(v); miraV.observe(v) }); document.querySelector("[data-vitrina]")?.addEventListener("centre", () => videos.forEach(posa)); /* de la filera, només es mou el del mig */ calma.addEventListener("change", () => videos.forEach((v) => { if (calma.matches) { v.poster = v.dataset.video; v.load() } posa(v) }))
  }

  // Galeria d'un projecte: les peces entren quan el quadre es veu, i la paret de pantalles només es mou mentre és a la vista
  const quadres = $("[data-g]")
  if (quadres.length) {
    if (quiet || calma.matches || !("IntersectionObserver" in window)) quadres.forEach((q) => q.classList.add("vist"))
    else { const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { o.unobserve(x.target); x.target.classList.add("vist") } }), { threshold: .25 }); quadres.forEach((q) => o.observe(q)) }
    if ("IntersectionObserver" in window) { const c = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle("corre", x.isIntersecting))); const a = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { a.unobserve(x.target); $("img", x.target).forEach((i) => { i.loading = "eager" }) } }), { rootMargin: "900px" }) // les pantalles que encara són lluny també han d'estar a punt quan arribin
      quadres.filter((q) => q.matches(".g-paret")).forEach((q) => { c.observe(q); a.observe(q) }) }
  }

  // Projectes: una filera que es corba a les vores, com darrere d'un vidre. El llenç dibuixa les targetes (WebGL) i els enllaços hi van a sobre, transparents, perquè es puguin clicar i recórrer amb el teclat.
  // Es passen amb les ratlles, arrossegant, amb dos dits o amb les fletxes, i fan la volta sencera. Si el navegador no pot, es queda la filera senzilla del CSS
  const vitrina = document.querySelector("[data-vitrina]")
  const portades = () => $("[data-video]", vitrina).forEach((v) => { if (v.dataset.video) v.poster = v.dataset.video }) // per a la filera senzilla
  if (vitrina) try {
    const K = $("li", vitrina), N = K.length, E = K.map((k) => k.querySelector("a")), M = E.map((a) => a.firstElementChild), video = (i) => M[i].matches("video") ? M[i] : null, R = $(".ratlles button"), B = R.map((r) => r.querySelector("b"))
    const mod = (x, n = N) => ((x % n) + n) % n, cv = document.createElement("canvas"), gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: false })
    if (!gl) throw 0
    cv.setAttribute("aria-hidden", "true"); vitrina.prepend(cv)
    const prog = (v, f) => {
      const p = gl.createProgram(), U = {}
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, "#version 300 es\nprecision highp float;" + s); gl.compileShader(x); gl.attachShader(p, x) }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw 0
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; U[n] = gl.getUniformLocation(p, n) }
      return { p, U }
    }
    // Primer, les targetes planes, amb les cantonades rodones i l'ombra; tot en píxels, amb el zero al mig
    const pla = prog("uniform vec2 mida,centre,meitat;uniform float marge;out vec2 q;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=v*(meitat+marge);gl_Position=vec4((centre+q)/mida*2.,0,1);}",
      `uniform vec2 meitat;uniform float radi,k,ombra;uniform sampler2D im;in vec2 q;out vec4 c;
      float rr(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      void main(){float d=rr(q,meitat,radi),a=clamp(.5-d,0.,1.),o=ombra*(.2*pow(1.-smoothstep(0.,34.*k,max(0.,rr(q+vec2(0,12.*k),meitat-6.*k,radi))),2.)+.1*(1.-smoothstep(0.,1.6*k,max(0.,d))));
      vec2 u=.5+q/meitat*vec2(.5,-.5),x=dFdx(u),y=dFdy(u);
      vec3 t=(texture(im,u+x*.1+y*.3,-1.5).rgb+texture(im,u-x*.1-y*.3,-1.5).rgb+texture(im,u+x*.3-y*.1,-1.5).rgb+texture(im,u-x*.3+y*.1,-1.5).rgb)/4.;
      c=vec4(clamp(t+(t-texture(im,u,.6).rgb)*.5,0.,1.)*a,a+(1.-a)*o);}`) // quatre mostres fines i un punt de nitidesa: amb una de sola, el vídeo encongit perdia fins a un 30 % del detall (en Pol, 30-12-2026)
    // Després, el vidre: a prop de cada vora s'estira cap amunt, cap avall i cap enfora, i els colors se separen una mica
    const vidre = prog("void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}",
      `uniform vec2 mida;uniform float zona,forca;uniform sampler2D im;out vec4 c;
      void main(){vec2 p=gl_FragCoord.xy-mida*.5;float e=clamp((abs(p.x)-mida.x*.5+zona)/zona,0.,1.);if(e<=0.){c=texelFetch(im,ivec2(gl_FragCoord.xy),0);return;}
      float f=e*e*(1.6-.6*e),so=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec4 s=vec4(0);vec3 w=vec3(0);const int M=24;
      for(int i=0;i<M;i++){float t=(float(i)+so)/float(M),a=1.+(.42+.26*t)*f*forca,x=sign(p.x)*(abs(p.x)-(.44+.09*t)*f*zona);vec3 g=max(vec3(0),1.-abs(t-vec3(.18,.5,.82))*2.6);vec4 z=texture(im,vec2(x,p.y/a)/mida+.5);s.rgb+=z.rgb*g;s.a+=z.a*(g.r+g.g+g.b);w+=g;}
      c=vec4(s.rgb/w,s.a/(w.r+w.g+w.b));c.a=max(c.a,max(c.r,max(c.g,c.b)));}`)
    const textura = (mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([232, 232, 234, 255])); for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t }
    const X = K.map(() => textura(true)), full = textura(false), marc = gl.createFramebuffer(); gl.bindVertexArray(gl.createVertexArray())
    const puja = (i, x) => { gl.bindTexture(gl.TEXTURE_2D, X[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x); gl.generateMipmap(gl.TEXTURE_2D) }
    const plega = () => { portades(); vitrina.classList.remove("gl"); cv.remove(); E.forEach((a) => a.removeAttribute("style")); vitrina.dispatchEvent(new Event("centre")) } // torna a la filera senzilla
    // La imatge de cada projecte, una mica més petita: amb la mida sencera de totes, un mòbil anava just de memòria
    const imatge = (m, i) => { const im = new Image(); im.onload = () => { if (video(i)?.currentTime) return; const t = document.createElement("canvas"); t.width = 1200; t.height = 800; const x = t.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, 1200, 800); try { puja(i, t); demana() } catch { plega() } }; im.src = video(i) ? m.dataset.video : m.src }
    const imatges = () => { // primer, les que es veuen; la resta, quan la pàgina ja està carregada
      const lluny = (i) => Math.abs(mod(i - c + N / 2) - N / 2) > 1.5, resta = () => M.forEach((m, i) => lluny(i) && imatge(m, i))
      M.forEach((m, i) => lluny(i) || imatge(m, i)); document.readyState === "complete" ? resta() : addEventListener("load", resta, { once: true })
    }

    let W = 0, H = 0, k = 1, w = 0, p = 0, f = 0, c = 0, raf = 0, u = 0, veu = false // p, on és; f, on va; c, el projecte del mig
    const S = .76, nous = new Set()
    // On és cada targeta: x del centre i escala. La del mig és la gran, i l'espai entre totes és el mateix
    const lloc = (d) => { const g = Math.min(44, w * .075), a = Math.abs(d), q = Math.min(1, a); return [Math.sign(d) * (q * (w / 2 + g + w * S / 2) + (a - q) * (w * S + g)), 1 - (1 - S) * q * q * (3 - 2 * q)] }
    const pinta = () => {
      const ample = W / k
      gl.bindFramebuffer(gl.FRAMEBUFFER, marc); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(pla.p); gl.uniform2f(pla.U.mida, W, H); gl.uniform1f(pla.U.k, k); gl.uniform1f(pla.U.marge, 60 * k); gl.uniform1f(pla.U.ombra, arrel.dataset.tema === "fosc" ? 1.3 : .8); gl.uniform1i(pla.U.im, 0)
      const m = Math.round(p), n = Math.ceil(ample / (w * S) / 2) + 1
      for (let j = m - n; j <= m + n; j++) { const [x, e] = lloc(j - p), h = w * e / 2; if (Math.abs(x) - h > ample / 2 + 60) continue; gl.bindTexture(gl.TEXTURE_2D, X[mod(j)]); gl.uniform2f(pla.U.centre, x * k, 0); gl.uniform2f(pla.U.meitat, h * k, h / 1.5 * k); gl.uniform1f(pla.U.radi, Math.min(18, w * .046) * e * k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(vidre.p); gl.uniform2f(vidre.U.mida, W, H); const gran = Math.min(1, Math.max(0, (ample - 1200) / 500)); gl.uniform1f(vidre.U.zona, Math.max(58, ample * (.15 + .11 * gran)) * k); gl.uniform1f(vidre.U.forca, 1 + .6 * gran); /* com més ampla és la pantalla, més tros es corba i amb més força */ gl.uniform1i(vidre.U.im, 0); gl.bindTexture(gl.TEXTURE_2D, full); gl.drawArrays(gl.TRIANGLES, 0, 3)
      const petit = ample < 641
      K.forEach((_, i) => { const d = mod(i - p + N / 2) - N / 2, [x, e] = lloc(d), v = video(i), prop = Math.max(0, 1 - Math.abs(d)); E[i].style.transform = `translateX(${x.toFixed(1)}px) scale(${e.toFixed(3)})`; E[i].style.zIndex = 9 - Math.round(Math.abs(d)); B[i].parentElement.style.width = (petit ? 16 : 18) + (petit ? 36 : 44) * prop + "px"; B[i].style.transform = `scaleX(${i !== c ? 0 : v && !calma.matches ? (v.duration ? v.currentTime / v.duration : 0) : 1})` })
    }
    const volta = (t) => {
      raf = 0; if (!vitrina.classList.contains("gl")) return
      const dt = Math.min(.05, Math.max(0, t - u) / 1000), v = video(c); u = t; p += (f - p) * (calma.matches ? 1 : 1 - Math.exp(-dt * 7.5)); if (Math.abs(f - p) < .0008) p = f
      if (v && nous.has(v) && v.readyState > 1) { nous.delete(v); try { puja(c, v) } catch { return plega() } }
      pinta(); if (p !== f) demana()
    }
    const demana = () => { if (!raf) { if (p === f) u = performance.now(); raf = requestAnimationFrame(volta) } }
    const mida = () => { k = Math.min(innerWidth < 641 ? 3 : 2, devicePixelRatio || 1); w = E[0].offsetWidth; W = Math.round(cv.clientWidth * k); H = Math.round(cv.clientHeight * k); if (!W || !H) return; cv.width = W; cv.height = H; gl.bindTexture(gl.TEXTURE_2D, full); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, marc); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, full, 0); demana() }
    // Primer es baixa el vídeo del mig; quan ja pot anar, el començament dels dos del costat. La resta, quan s'hi arriba
    const aPunt = () => {
      const v = veu && !calma.matches && video(c); if (!v) return
      const veins = () => { for (const d of [1, -1]) { const x = video(mod(c + d)); if (x?.preload === "none") x.preload = "metadata" } }
      v.preload = "auto"; v.readyState > 2 ? veins() : v.addEventListener("canplay", veins, { once: true })
    }
    const ves = (x) => {
      f = x; const i = mod(Math.round(f))
      if (i !== c) { K[c].classList.remove("si"); R[c].removeAttribute("aria-current"); c = i; K[c].classList.add("si"); R[c].setAttribute("aria-current", "true"); aPunt(); vitrina.dispatchEvent(new Event("centre")) }
      demana()
    }
    const curt = (i) => Math.round(f) + mod(i - Math.round(f) + Math.floor(N / 2)) - Math.floor(N / 2) // el camí més curt fins al projecte i
    R.forEach((r, i) => r.addEventListener("click", () => { so("tic"); ves(curt(i)) }))
    // En acabar un gest s'atura en un projecte: si s'ha mogut una mica, ja passa al següent
    const para = (de, x) => { const d = x - de; ves(Math.abs(d) < .12 ? Math.round(de) : d > 0 ? Math.ceil(x - .12) : Math.floor(x + .12)) }
    let ma = null, arrossegat = false
    const viu = () => vitrina.classList.contains("gl")
    vitrina.addEventListener("dragstart", (e) => e.preventDefault())
    vitrina.addEventListener("pointerdown", (e) => { arrossegat = false; if (e.button || !e.isPrimary || !viu()) return; ma = { x: e.clientX, f, rastre: [[e.timeStamp, e.clientX]] } })
    vitrina.addEventListener("pointermove", (e) => {
      if (!ma) return
      if (!arrossegat) { if (Math.abs(e.clientX - ma.x) < 5) return; arrossegat = true; vitrina.setPointerCapture(e.pointerId); vitrina.classList.add("agafada") }
      ma.rastre.push([e.timeStamp, e.clientX]); if (ma.rastre.length > 40) ma.rastre.shift(); ves(ma.f - (e.clientX - ma.x) / (w * .9))
    })
    const deixa = (e) => { // amb una mica d'embranzida
      if (!ma) return
      const r = ma.rastre.filter(([t]) => e.timeStamp - t < 90), de = ma.f; ma = null; vitrina.classList.remove("agafada"); if (!arrossegat) return
      const v = r.length > 1 && e.type === "pointerup" ? -(r.at(-1)[1] - r[0][1]) / Math.max(16, e.timeStamp - r[0][0]) : 0; para(de, f + Math.max(-1.2, Math.min(1.2, v * .4)))
    }
    for (const e of ["pointerup", "pointercancel", "lostpointercapture"]) vitrina.addEventListener(e, deixa)
    addEventListener("pointerup", () => { if (ma && !arrossegat) ma = null })
    vitrina.addEventListener("click", (e) => { // el del mig s'obre; un del costat passa al mig
      if (!viu()) return
      if (arrossegat) { arrossegat = false; e.preventDefault(); return }
      const i = E.indexOf(e.target.closest("a")); if (i >= 0 && i !== c && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); ves(curt(i)) }
    })
    E.forEach((a, i) => a.addEventListener("focus", () => viu() && a.matches(":focus-visible") && ves(curt(i))))
    let frena, de0 = null; vitrina.addEventListener("wheel", (e) => { if (!viu() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); de0 ??= f; ves(f + Math.max(-.4, Math.min(.4, e.deltaX / 520))); clearTimeout(frena); frena = setTimeout(() => { para(de0, f); de0 = null }, 170) }, { passive: false })
    for (const L of [E, R]) L.forEach((x) => x.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || !viu()) return; e.preventDefault(); ves(Math.round(f) + d); L[c].focus({ preventScroll: true }) }))
    // El vídeo només es torna a dibuixar quan té un fotograma nou
    M.forEach((v) => { if (!v.matches("video")) return; const cap = () => { nous.add(v); demana(); v.requestVideoFrameCallback?.(cap) }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(cap) : v.addEventListener("timeupdate", cap) })
    cv.addEventListener("webglcontextlost", plega)
    vitrina.classList.add("gl"); vitrina.dispatchEvent(new Event("centre"))
    if ("IntersectionObserver" in window) { const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { o.disconnect(); imatges() } }, { rootMargin: "400px" }), q = new IntersectionObserver(([x]) => { if (x.isIntersecting) { q.disconnect(); veu = true; aPunt() } }, { rootMargin: "60px" }); o.observe(vitrina); q.observe(vitrina) } else { veu = true; imatges() }
    new MutationObserver(demana).observe(arrel, { attributeFilter: ["data-tema"] }); calma.addEventListener("change", demana)
    if ("ResizeObserver" in window) new ResizeObserver(mida).observe(vitrina); else addEventListener("resize", mida)
    mida()
  } catch { portades(); vitrina.classList.remove("gl"); vitrina.querySelector("canvas")?.remove() }

  // Peu: hora de Vic i targeta amb l'horari. Quan canvia el minut, només es mouen les xifres que canvien
  $("[data-horari]").forEach((d) => {
    const H = JSON.parse(d.dataset.horari), en = H.lang === "en", zona = { timeZone: "Europe/Madrid" }, hores = $("[data-hora]", d), graf = d.querySelector(".h-ara"), DIA = 864e5
    const parts = (x) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { ...zona, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(x).map((p) => [p.type, p.value]))
    const hora = (h, m) => en ? `${h % 12 || 12}${m === undefined ? "" : ":" + m} ${h < 12 ? "AM" : "PM"}` : m === undefined ? H.hora.replace("{n}", h) : `${String(h).padStart(2, "0")}:${m}`
    const obert = (x) => { const p = parts(x), n = new Date(`${p.year}-${p.month}-${p.day}T12:00Z`).getUTCDay() || 7; return H.dies.includes(n) && !H.festius.includes(p.month + "-" + p.day) }
    const escriu = (el, text) => { const vell = [...el.children].map((x) => x.textContent), nou = vell.length === text.length; if (vell.join("") !== text) el.replaceChildren(...[...text].map((c, i) => { const s = document.createElement("span"); s.textContent = c; if (nou && vell[i] !== c) s.className = "nou"; return s })) }
    $(".h-marca", d).forEach((m) => { const h = +m.dataset.h; m.textContent = en ? (h % 12 || 12) + (h < 12 ? "a" : "p") : h + " h" })
    const pinta = () => {
      const ara = new Date(), p = parts(ara), h = +p.hour, x = h + p.minute / 60, avui = obert(ara), dins = avui && x >= H.de && x < H.a
      hores.forEach((el) => { escriu(el, hora(h, p.minute)); el.dateTime = p.hour + ":" + p.minute })
      graf.style.setProperty("--ara", x / .24 + "%"); $(".h-marca", d).forEach((m) => m.classList.toggle("amaga", Math.abs(m.dataset.h - x) < 3.2))
      d.querySelector("[data-dia]").textContent = new Intl.DateTimeFormat(H.lang, { ...zona, weekday: "short", day: "numeric", month: "short" }).format(ara)
      let q = ""; if (!dins && !(avui && x < H.de)) { let n = 1; while (n < 15 && !obert(new Date(+ara + n * DIA))) n++; q = (n === 1 ? H.dema : (H.dia || "") + new Intl.DateTimeFormat(H.lang, { ...zona, weekday: "long" }).format(new Date(+ara + n * DIA))) + " " }
      d.querySelector("[data-estat]").textContent = dins ? H.on.replace("{h}", hora(H.a)) : H.off.replace("{q}", q).replace("{h}", hora(H.de))
      d.classList.toggle("tancat", !dins); $("[data-punt]").forEach((x) => (x.hidden = !dins)); d.classList.toggle("festa", !avui)
    }
    pinta(); setInterval(pinta, 1000)
    const b = d.querySelector("button"), obre = (o) => { d.classList.toggle("obert", o); b.setAttribute("aria-expanded", o) }
    d.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && obre(true)); d.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && obre(false))
    b.addEventListener("click", (e) => obre(e.detail && matchMedia("(hover:hover)").matches ? true : !d.classList.contains("obert")))
    addEventListener("keydown", (e) => e.key === "Escape" && obre(false)); addEventListener("pointerdown", (e) => !d.contains(e.target) && obre(false)); d.addEventListener("focusout", (e) => !d.contains(e.relatedTarget) && !d.matches(":hover") && obre(false))
  })
  $("[data-dalt]").forEach((b) => b.addEventListener("click", () => scrollTo({ top: 0, behavior: calma.matches ? "instant" : "smooth" })))

  // Tecla gegant del final: en passar-hi s'enfonsa i s'encén amb una llum suau, i pel voltant corren números verds mig borrosos, moguts per onades com les d'una pedra a l'aigua.
  // Cada onada surt del contorn de la tecla o del punt on hi ha el ratolí. Allà on hi ha la cresta els números es veuen, s'enfoquen i es desplacen; a la vall, desapareixen
  let ux = -1, uy = -1; addEventListener("pointermove", (e) => { ux = e.clientX; uy = e.clientY }, { passive: true })
  $("[data-tecla]").forEach((el) => {
    const fora = el.parentElement.querySelector(".t-ones"), g = fora.getContext("2d"), LL = "01010123456789<>/{}=+", NB = 4, COSTAT = 44
    let on = false, f = 0, D = 1, w = 0, h = 0, S = 24, C = [], ones = [], B = {}, T = {}, seguent = 0, mx = 0, my = 0, obrint = 0, mesurat = false, color = "#000"
    // Els números ja borrosos, de quatre graus, es preparen un sol cop. El color es posa al final, a tots alhora
    const lletres = () => T[D] ||= [...LL].map((c) => Array.from({ length: NB }, (_, b) => {
      const k = document.createElement("canvas"), m = COSTAT * D; k.width = k.height = m; const q = k.getContext("2d"); q.font = `800 ${S * .74 * D}px "JetBrains Mono T", monospace`; q.textAlign = "center"; q.textBaseline = "middle"
      q.shadowColor = "#000"; q.shadowBlur = [2.2, 5, 9, 14][b] * D; q.shadowOffsetX = 2000; q.fillText(c, m / 2 - 2000, m / 2); if (!b) q.fillText(c, m / 2 - 2000, m / 2); return k }))
    const mida = () => {
      // amb offset*: en carregar, la tecla i el peu encara entren des de baix i les mides sortirien corregudes
      const p = el.parentElement.getBoundingClientRect(), q = { left: p.left + el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight, bottom: p.top + el.offsetTop + el.offsetHeight }, dalt = Math.min(400, p.top + scrollY), baix = Math.max(0, document.body.getBoundingClientRect().bottom - q.bottom - 1)
      D = Math.min(2, devicePixelRatio || 1); S = innerWidth < 700 ? 20 : 24; w = arrel.clientWidth; h = dalt + q.height + baix; T = {}
      fora.style.cssText = `left:${-p.left}px;top:${-dalt}px;width:${w}px;height:${h}px`; fora.width = w * D; fora.height = h * D
      B = { x: q.left + q.width / 2, y: dalt + q.height / 2, r: q.height / 2, l: q.width / 2 - q.height / 2 }; C = []
      const gir = parseFloat(getComputedStyle(el).rotate) * Math.PI / 180 || 0, co = Math.cos(gir), si = Math.sin(gir) // la tecla està inclinada: les onades surten del seu contorn
      const textos = $(".dock, .peu > *").map((n) => n.getBoundingClientRect()).map((c) => [c.left - 12, c.top - p.top + dalt - 12, c.right + 12, c.bottom - p.top + dalt + 12])
      const lliure = (x, y) => textos.reduce((m, [a, b, c, d]) => Math.min(m, .1 + .9 * Math.min(1, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) / 26)), 1)
      for (let fy = S / 2; fy < h; fy += S) for (let fx = (w % S) / 2; fx < w + S; fx += S) {
        const x = fx + rnd(-.42, .42) * S, y = fy + rnd(-.42, .42) * S
        const lx = (x - B.x) * co + (y - B.y) * si, ly = (y - B.y) * co - (x - B.x) * si, px = Math.max(Math.abs(lx) - B.l, 0), v = Math.hypot(px, ly) || 1, d = v - B.r, nx = Math.sign(lx) * px / v, ny = ly / v, sx = nx * co - ny * si, sy = nx * si + ny * co
        const net = d > 6 ? Math.min(1, y / 130) * lliure(x, y) : 0
        if (net) C.push({ x, y, d, sx, sy, net, c: Math.random() * LL.length | 0, viu: 0, a: rnd(.55, 1) }) }
    }
    // Una onada: un front suau i, al darrere, dues o tres crestes que es van apagant
    const llanca = (quan, A, x, y, L = 84, V = 250) => { if (ones.length > 13) ones.shift(); ones.push({ t: quan, A, x, y, L, V, contorn: x === undefined }) }
    const pinta = (t) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fora.width, fora.height)
      const vives = ones.filter((o) => t > o.t), Q = lletres()
      for (const p of C) {
        let H = 0, X = 0, Y = 0
        for (const o of vives) {
          let d, ax, ay; if (o.contorn) { d = p.d; ax = p.sx; ay = p.sy } else { const x = p.x - o.x, y = p.y - o.y; d = Math.hypot(x, y); ax = d ? x / d : 0; ay = d ? y / d : 0 }
          const e = d - (t - o.t) / 1000 * o.V; if (e > 60 || e < -o.L * 3.4) continue
          const v = o.A * Math.exp(-d / (B.r * 3.4)) * Math.exp(e > 0 ? -((e / 26) ** 2) : -((e / (o.L * 1.5)) ** 2)) * Math.cos(e / o.L * 6.283); H += v; X += ax * v; Y += ay * v }
        if (H < .035) { p.viu = 0; continue }
        if (!p.viu) { p.viu = 1; p.c = Math.random() * LL.length | 0 } // cada cresta en porta un de nou
        const k = Math.min(1, H * 1.25), b = k > .8 ? 0 : k > .5 ? 1 : k > .24 ? 2 : 3, z = COSTAT * (.86 + .34 * k), x = p.x + X * 24, y = p.y + Y * 24
        g.globalAlpha = Math.min(1, k * 1.15) * p.net * p.a * .27; g.drawImage(Q[p.c][b], (x - z / 2) * D, (y - z / 2) * D, z * D, z * D) }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, fora.width, fora.height); g.globalCompositeOperation = "source-over"
    }
    const volta = (t) => {
      ones = ones.filter((o) => (t - o.t) / 1000 * o.V < B.r * 3.4 * 4.2)
      if (on && t > seguent) { llanca(t, .5); seguent = t + 1500 } // mentre hi ets, l'aigua no es queda mai quieta
      pinta(t); f = on || ones.length ? requestAnimationFrame(volta) : 0
    }
    const lloc = (e) => { const c = fora.getBoundingClientRect(); return [e.clientX - c.left, e.clientY - c.top] }
    const corre = () => { if (!f) { color = getComputedStyle(fora).color; f = requestAnimationFrame(volta) } }
    const encen = (si, e) => {
      if (si === on) return; on = si; el.classList.toggle("on", si)
      if (si && !calma.matches) { if (!mesurat) { mesurat = true; mida() } const t = performance.now(); llanca(t + 50, 1); llanca(t + 330, .6); if (e) { [mx, my] = lloc(e); llanca(t, .8, mx, my) } seguent = t + 1700; corre() }
      if (e && (e.clientX !== ux || e.clientY !== uy)) so(si ? "tecla" : "solta") // si és la pàgina que baixa, s'encén però no sona
    }
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") encen(true, e) }); el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") encen(false, e) })
    el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || calma.matches || !on) return; const [x, y] = lloc(e); if (Math.hypot(x - mx, y - my) > 90) { mx = x; my = y; llanca(performance.now(), .45, x, y, 64) } })
    let sonat = false; el.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) { sonat = true; so("fons") } }) // amb el ratolí sona en prémer; amb el dit o el teclat, en clicar
    // En clicar cau la pedra: es deixa veure mig segon i llavors s'obre el calendari
    el.addEventListener("click", (e) => {
      if (!sonat && !obrint) so("fons"); sonat = false
      if (calma.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault(); if (obrint) return; el.classList.add("clic"); const t = performance.now(), [x, y] = e.detail ? lloc(e) : [B.x, B.y]; llanca(t, 1.5, x, y, 104, 520); llanca(t + 110, 1.2, undefined, undefined, 96, 420); llanca(t + 260, .8, x, y, 84, 380); corre()
      obrint = setTimeout(() => { obrint = 0; el.classList.remove("clic"); const n = open(el.href, "_blank"); if (n) n.opener = null; else location.href = el.href }, 520)
    })
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) encen(true) }); el.addEventListener("blur", () => encen(false))
    // sense ratolí (mòbil): s'encén sola quan arriba al mig de la pantalla
    if (matchMedia("(hover:none)").matches) new IntersectionObserver(([x]) => encen(x.isIntersecting), { rootMargin: "-25% 0px -22% 0px", threshold: .6 }).observe(el)
    const R = new ResizeObserver(mida); R.observe(el); R.observe(document.body); document.fonts?.load('800 18px "JetBrains Mono T"').then(mida).catch(() => {})
  })
})()
