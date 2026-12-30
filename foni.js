// Οκτώηχος · μηχανή φωνής (v47 10-12-2026: νέα φωνή «α» συνεχής · v45 14-11-2026: «με λόγια» έκδοση 3 — σύμφωνα με φυσικό μήκος, χωρίς κενά ανάμεσα στις συλλαβές · v44 9-11-2026: πεταστή χωρίς ανέβασμα, πιο σφιχτές ενώσεις νοτών · v42 8-11-2026: νέα «α ζωντανή» με ήπιο τρέμολο · v40 7-11-2026: η «α» καθαρή χωρίς κυμάτισμα · v38 5-11-2026: σταθερές «καθαρές» φωνές · v31 31-10-2026: «Χρίστος με λόγια» · v30 30-10-2026: «Χρίστος · παραλλαγή») με αληθινά δείγματα (χορωδία) και ακουστική ναού · έκδοση 22-10-2026 (v29: η φωνή του Χρίστου «α» και «μμμ»)
// Χρήση: Foni.setup(ctx); await Foni.load(key); const L=Foni.line(key,level); L.note(t,hz,dur,{pet}); Foni.stopAll();
(function () {
  "use strict";
  let ctx = null, bus = null, out = null, wetG = null;
  const bufs = {}, loading = {};
  const active = new Set();
  let reverb = 0.3;

  function makeIR(c, secs) {
    const len = Math.floor(c.sampleRate * secs), pre = Math.floor(c.sampleRate * 0.022);
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / c.sampleRate;
        const n = Math.random() * 2 - 1;
        lp += (n - lp) * (0.35 - 0.25 * Math.min(1, t / secs)); // πιο σκοτεινή ουρά, όπως σε ναό
        d[i] = lp * Math.exp(-t * 2.6);
      }
    }
    return ir;
  }

  function setup(c) {
    if (ctx === c && bus) return;
    ctx = c;
    for (const k in bufs) delete bufs[k];
    for (const k in loading) delete loading[k];
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    out = c.createGain(); out.gain.value = 0.9;
    out.connect(comp); comp.connect(c.destination);
    bus = c.createGain(); bus.gain.value = 1;
    const dry = c.createGain(); dry.gain.value = 1;
    const conv = c.createConvolver(); conv.buffer = makeIR(c, 2.8);
    wetG = c.createGain(); wetG.gain.value = reverb;
    bus.connect(dry); dry.connect(out);
    bus.connect(conv); conv.connect(wetG); wetG.connect(out);
  }

  function setReverb(v) { reverb = v; if (wetG && ctx) wetG.gain.setTargetAtTime(v, ctx.currentTime, 0.1); }

  function b64ToBuf(b64) {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }

  function alias() { const F = window.FONI_SETS; if (!F) return;
    // (8-11-2026, v42) «Χρίστος «α» ζωντανή»: τα ίδια σταθερά δείγματα της «α καθαρής», με ήπιο ανθρώπινο τρέμολο
    if (F.christos_aa && !F.christos_az) F.christos_az = { name: "Χρίστος «α» ζωντανή", notes: F.christos_aa.notes };
    if (!F.psaltis) return;
    [["psaltis_v", "Ψάλτης με λόγια"], ["psaltis_o", "Ψάλτης «ο»"], ["psaltis_e", "Ψάλτης «ε»"], ["psaltis_m", "Ψάλτης «μμμ»"]].forEach(([k, n]) => { if (!F[k]) F[k] = { name: n, notes: F.psaltis.notes }; }); }
  alias();
  function has(key) { if (FS_KEYS[key] !== undefined) return true; alias(); return !!(window.FONI_SETS && window.FONI_SETS[key]); }

  // Μία νότα: πρώτα η δική μας αποκωδικοποίηση (ADPCM, δουλεύει παντού, και στο iPhone).
  // Μόνο για παλιά δεδομένα mp3 χρησιμοποιεί τον browser, με όριο χρόνου ώστε να μην «κολλάει» ποτέ.
  function decodeNote(n) {
    if (n.adpcm && window.FONI_ADPCM) {
      try { return Promise.resolve({ hz: n.hz, buf: window.FONI_ADPCM(ctx, n) }); } catch (e) { return Promise.resolve(null); }
    }
    if (!n.b64) return Promise.resolve(null);
    return new Promise(res => {
      let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      setTimeout(() => fin(null), 8000);
      try {
        const p = ctx.decodeAudioData(b64ToBuf(n.b64), b => fin({ hz: n.hz, buf: b }), () => fin(null));
        if (p && p.catch) p.catch(() => fin(null));
      } catch (e) { fin(null); }
    });
  }

  function load(key) {
    if (FS_KEYS[key] !== undefined) return Promise.resolve(true);   // (13-12-2026) συνθετική: δεν κατεβάζει τίποτα
    if (key === "christos_v") return lySet() ? Promise.resolve(true) : Promise.reject(new Error("no set"));   // (31-10-2026) τα δείγματα ανοίγουν όταν χρειαστούν
    if (bufs[key]) return Promise.resolve(bufs[key]);
    if (loading[key]) return loading[key];
    alias(); const S = window.FONI_SETS && window.FONI_SETS[key];
    if (!S || !ctx) return Promise.reject(new Error("no set"));
    loading[key] = Promise.all(S.notes.map(decodeNote)).then(arr => {
      arr = arr.filter(Boolean);
      if (!arr.length) { delete loading[key]; throw new Error("choir not decoded"); }
      bufs[key] = arr; bufs[key].ctx = ctx; return arr;
    });
    return loading[key];
  }

  function pick(key, f) {
    const arr = bufs[key]; let best = arr[0], bd = 1e9;
    for (const s of arr) { const d = Math.abs(Math.log(f / s.hz)); if (d < bd) { bd = d; best = s; } }
    return best;
  }

  // Ένα κομμάτι ήχου με εμφάνιση/εξαφάνιση
  function segment(s, rateFrom, rate, t0, t1, offset, fadeIn, fadeOut, level, opts, dest) {
    const src = ctx.createBufferSource(); src.buffer = s.buf;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(g); g.connect(dest || bus);
    const P = src.playbackRate;
    const pre = 0.03;                       // ξεκινά λίγο νωρίτερα, σιωπηλά
    P.setValueAtTime(rateFrom, Math.max(0, t0 - pre));
    // (9-11-2026, v44) πιο «σφιχτό» πέρασμα στη νέα νότα (γρηγορότερο γλίστρημα, όχι «πάνω-κάτω»)
    if (rateFrom !== rate) P.setTargetAtTime(rate, t0, 0.012);
    g.gain.setValueAtTime(0, Math.max(0, t0 - pre));
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(level, t0 + fadeIn);
    // (9-11-2026, v44) πεταστή: ΚΑΝΕΝΑ ανέβασμα στο ύψος — μόνο ένα διακριτικό, καθαρό «άνοιγμα» της φωνής
    if (opts && opts.pet && t1 > t0 + fadeIn + 0.2) { const a = t0 + fadeIn; g.gain.setValueAtTime(level, a); g.gain.linearRampToValueAtTime(level * 1.15, a + 0.06); g.gain.linearRampToValueAtTime(level, a + 0.2); }
    g.gain.setValueAtTime(level, Math.max(t0 + fadeIn + ((opts && opts.pet && t1 > t0 + fadeIn + 0.2) ? 0.2 : 0), t1));
    g.gain.linearRampToValueAtTime(0, t1 + fadeOut);
    const st0 = Math.max(0, t0 - pre);
    src.start(st0, Math.max(0, offset - (t0 - st0) * rateFrom));
    src.stop(t1 + fadeOut + 0.05);
    const rec = { src, g };
    active.add(rec);
    src.onended = () => { active.delete(rec); try { src.disconnect(); g.disconnect(); } catch (e) { } };   // καθάρισμα
    return rec;
  }

  // Μια «γραμμή» φωνής (μελωδία ή ίσον): κάθε νότα δένει με την προηγούμενη
  function line(key, level, color) {   // color (30-12-2026): χροιά −10 (λεπτή) … +10 (χοντρή), μόνο στις συνθετικές
    if (key === "christos_par") return parLine(level);
    if (key === "christos_v") return lyLine(level);   // (31-10-2026)
    if (key === "christos_g") return glideLine(key, level);   // (10-12-2026)
    if (key === "fsynth_l") return liLine(level, color);   // (30-12-2026) η φωνή του δείγματος «Θεία Λειτουργία»
    if (FS_KEYS[key] !== undefined) return synthLine(key, level, color);   // (13-12-2026) συνθετική φωνή ψάλτη
    if (PS_KEYS[key]) return psLine(key, level);
    let lastEnd = -1, lastHz = 0, lastS = null;
    const lg = ctx.createGain(); lg.gain.value = level; lg.connect(bus);
    // (8-11-2026, v42) «ζωντανή»: ΕΝΑΣ αργός παλμός για όλη τη γραμμή (ίδια φάση από νότα σε νότα, χωρίς «κύματα» στις ενώσεις)
    const live = key === "christos_az";
    let lfo = null, shim = null;
    if (live) {
      lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; lfo.start();
      // πολύ μικρή «αναπνοή» στην ένταση (±3%), όπως στη ζωντανή φωνή
      shim = ctx.createOscillator(); shim.frequency.value = 0.37; const sg = ctx.createGain(); sg.gain.value = level * 0.03; shim.connect(sg); sg.connect(lg.gain); shim.start();
      const rec = { src: { stop: w => { try { lfo.stop(w); shim.stop(w); } catch (e) { } } }, g: ctx.createGain() };
      active.add(rec);
    }
    return {
      level: level,
      note(t, f, dur, opts) {
        if (!bufs[key]) return;
        opts = opts || {};
        const legato = !opts.detached && lastEnd > 0 && t - lastEnd < 0.03;
        // (20-10-2026) σε γρήγορες νότες (γοργά, τρίγοργα) μένει στο ίδιο δείγμα: δεν αλλάζει χροιά «σαν άλλο όργανο»
        let s = pick(key, f);
        // (5-11-2026) οι «καθαρές» φωνές του Χρίστου παίρνουν πάντα το πλησιέστερο δείγμα: σταθερό χρώμα, χωρίς παραμόρφωση
        const clean = key === "christos_aa" || key === "christos_mm" || live;
        if (legato && lastS && Math.abs(12 * Math.log2(f / lastS.hz)) < (clean ? 1.2 : 4.5)) s = lastS;
        const rate = f / s.hz;
        const from = legato && lastHz ? (lastHz / s.hz) : rate;
        const L = s.buf.duration;
        const short = dur < 0.3;
        const first0 = (legato || short) ? 0.22 : 0.02;           // στη σύνδεση και στις σύντομες νότες παραλείπουμε την «επίθεση»
        const fadeIn = legato ? (short ? 0.03 : 0.07) : (opts.soft ? 0.25 : (short ? 0.03 : 0.06));
        const tail = opts.tail != null ? opts.tail : 0.09;
        const usable = (L - 0.15) / rate;              // πόσα δευτερόλεπτα δίνει ένα δείγμα σε αυτό το ύψος
        let ts = t, off = first0, first = true;
        const end = t + dur;
        while (true) {
          const segLen = usable - off / rate;
          const te = Math.min(end, ts + Math.max(0.3, segLen - 0.3));
          const last = te >= end - 1e-6;
          const rec = segment(s, first ? from : rate, rate, ts, te, off, first ? fadeIn : 0.3, last ? tail : 0.3, 1, first ? opts : null, lg);
          // τρέμολο ±7 εκατοστά τόνου, μόνο στις μακριές νότες, μπαίνει σιγά-σιγά μετά τα πρώτα 0,35″ (όχι στο ίσον)
          if (live && !opts.noVib && dur > 0.45) {
            const dg = ctx.createGain(), depth = rate * 0.0042, a = Math.max(ts, t + 0.35);
            dg.gain.setValueAtTime(0, Math.max(0, ts - 0.05)); dg.gain.setValueAtTime(0, a); dg.gain.linearRampToValueAtTime(depth, Math.max(a + 0.05, Math.min(t + 0.95, te)));
            dg.gain.setValueAtTime(depth, Math.max(a + 0.05, te)); dg.gain.linearRampToValueAtTime(0, te + 0.12);
            lfo.connect(dg); dg.connect(rec.src.playbackRate);
            const old = rec.src.onended; rec.src.onended = () => { try { dg.disconnect(); } catch (e) { } if (old) old(); };
          }
          if (last) break;
          // (5-11-2026) «α» καθαρή: η συνέχεια πέφτει στην ίδια φάση του κυματισμού (0,2″), ώστε η φωνή να μένει σταθερή στις μακριές νότες
          // (7-11-2026, v40) «καθαρές» φωνές (σταθερό ύψος): η συνέχεια πέφτει στον ίδιο παλμό της φωνής, χωρίς «κύμα» στη διασταύρωση
          if (clean) { const P = 1 / s.hz, pe = off + (te - ts) * rate; off = 0.3 + (((pe - 0.3) % P) + P) % P; }
          else off = 0.35 + Math.random() * 0.2;
          ts = te; first = false; // συνέχεια με διασταύρωση (για μεγάλες νότες και ίσον)
        }
        lastEnd = end; lastHz = f; lastS = s;
      },
      rest() { lastEnd = -1; lastHz = 0; lastS = null; },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v, ctx.currentTime, 0.08); }
    };
  }

  // (19-10-2026) Πιάνο: κάθε νότα «χτυπιέται» και σβήνει σιγά-σιγά, όπως στο πιάνο (χωρίς δείγματα, ακριβές σε κάθε μόριο)
  let hammer = null;
  function piano(level) {
    const lg = ctx.createGain(); lg.gain.value = level; lg.connect(bus);
    if (!hammer || hammer.sampleRate !== ctx.sampleRate) {
      hammer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
      const d = hammer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    return {
      level: level,
      note(t, f, dur) {
        const end = t + Math.max(0.15, dur), dec = Math.max(0.7, 3.4 * Math.pow(110 / f, 0.35));
        const out = ctx.createGain(); out.gain.value = 0; out.connect(lg);
        out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.9, t + 0.006);
        out.gain.setTargetAtTime(0.0001, t + 0.006, dec / 3);
        out.gain.setTargetAtTime(0, end, 0.09);
        const osc = [], amps = [1, 0.5, 0.3, 0.2, 0.11, 0.07, 0.045], B = 0.0004;
        amps.forEach((a, i) => {
          const n = i + 1, fr = f * n * Math.sqrt(1 + B * n * n); if (fr > ctx.sampleRate / 2 - 500) return;
          const o = ctx.createOscillator(); o.frequency.value = fr;
          const g = ctx.createGain(); g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(a * 0.2, t + 0.01, dec / (1.5 + n));
          o.connect(g); g.connect(out); o.start(t); o.stop(end + 0.7); osc.push(o);
        });
        const hs = ctx.createBufferSource(); hs.buffer = hammer; const hf = ctx.createBiquadFilter(); hf.type = "bandpass"; hf.frequency.value = Math.min(4000, f * 6); hf.Q.value = 0.8;
        const hg = ctx.createGain(); hg.gain.value = 0.18; hs.connect(hf); hf.connect(hg); hg.connect(out); hs.start(t);
        const rec = { src: { stop: w => osc.forEach(o => { try { o.stop(w); } catch (e) { } }) }, g: out };
        active.add(rec);
        if (osc[0]) osc[0].onended = () => { active.delete(rec); try { out.disconnect(); } catch (e) { } };
      },
      rest() { },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v, ctx.currentTime, 0.08); }
    };
  }


  // ================= Φωνή «Ψάλτης» (v24 21-10-2026 · v25 22-10-2026) =================
  // «Ψάλτης»: ΜΙΑ ηχογράφηση μόνο (το καθαρό «α» στα 116 Hz). Κάθε άλλο ύψος χτίζεται κύμα-κύμα (PSOLA):
  //   αλλάζει μόνο το ύψος, ποτέ το χρώμα — δεν λεπταίνει, δεν γίνεται όργανο, δεν μπαίνουν άλλες φωνές.
  // «Ψάλτης με λόγια»: η ίδια φωνή, που σε κάθε συλλαβή λέει το φωνήεν της (α, ε, ι, ο) και κάνει
  //   ένα μικρό «άρθρωμα» στην αρχή κάθε νέας συλλαβής, ώστε να ξεχωρίζουν οι συλλαβές.
  const PS_KEYS = { psaltis: { mode: "plain" }, psaltis_v: { mode: "vowel" },
    christos: { mode: "plain", multi: 1 }, christos_m: { mode: "plain", multi: 1 },   // (23-10-2026) η φωνή του Χρίστου
    psaltis_o: { mode: "plain", v: "o" }, psaltis_e: { mode: "plain", v: "e" }, psaltis_m: { mode: "plain", v: "a", hum: 1 } };   // (22-10-2026) ένα φωνήεν: «α», «ο», «ε», «μμμ»
  const VOWEL_HZ = { a: 115.866, o: 140.382, u: 140.382, e: 171.512, i: 225.575 };   // ποια ηχογράφηση έχει ποιο φωνήεν (μετρημένο)
  const psCache = new Map();   // ανά ηχογράφηση
  function psMarks(x, sr, hz) {
    const P = sr / hz, n = x.length, lp = new Float32Array(n);
    const a = Math.exp(-2 * Math.PI * hz * 1.3 / sr); let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { y1 = (1 - a) * x[i] + a * y1; y2 = (1 - a) * y1 + a * y2; lp[i] = y2; }
    const marks = []; let best = Math.round(P), bv = -1e9;
    for (let i = Math.round(P); i < Math.round(2 * P); i++) if (lp[i] > bv) { bv = lp[i]; best = i; }
    let prev = best, per = P; marks.push(best);
    while (true) {
      const c = prev + per, lo = Math.round(c - 0.22 * P), hi = Math.round(c + 0.22 * P);
      if (hi >= n - Math.round(P)) break;
      let m = lo, mv = -1e9;
      for (let i = lo; i <= hi; i++) if (lp[i] > mv) { mv = lp[i]; m = i; }
      const d = m - prev; if (d > 0.75 * P && d < 1.3 * P) per = 0.8 * per + 0.2 * d;
      marks.push(m); prev = m;
    }
    return { marks: Int32Array.from(marks), P };
  }
  function psOne(s) {
    if (psCache.has(s.buf)) return psCache.get(s.buf);
    const x = s.buf.getChannelData(0), sr = s.buf.sampleRate, mk = psMarks(x, sr, s.hz);
    let lo = 0, hi = mk.marks.length - 1;
    const cut = Math.min(0.18 * sr, 0.12 * x.length);   // (23-10-2026) και για σύντομες νότες
    while (lo < hi && mk.marks[lo] < cut) lo++;
    while (hi > lo && mk.marks[hi] > x.length - cut) hi--;
    let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i];
    const o = { hz: s.hz, sr, x, marks: mk.marks, P: mk.P, lo, hi, rms: Math.sqrt(e / x.length) || 0.25 };
    psCache.set(s.buf, o); return o;
  }
  function psPrep(key) {
    const arr = bufs[key]; if (!arr) return null;
    if (arr._ps) return arr._ps;
    const all = arr.map(psOne).sort((a, b) => a.hz - b.hz);
    const near = hz => all.reduce((b, s) => Math.abs(Math.log(s.hz / hz)) < Math.abs(Math.log(b.hz / hz)) ? s : b, all[0]);
    const V = {}; for (const v in VOWEL_HZ) V[v] = near(VOWEL_HZ[v]);
    const ref = V.a.rms; for (const v in V) V[v].norm = ref / V[v].rms;
    if (PS_KEYS[key].multi) { const ref = all.reduce((a, s) => a + s.rms, 0) / all.length; all.forEach(s => s.norm = ref / s.rms); }
    const out = { sr: all[0].sr, V, all, near, multi: !!PS_KEYS[key].multi, mode: PS_KEYS[key].mode, fixed: PS_KEYS[key].v || "a", hum: !!PS_KEYS[key].hum, minHz: Math.min(...all.map(s => s.hz)) };
    arr._ps = out; return out;
  }
  function psGrain(out, N, c, S, m, g) {
    const H = Math.round(S.P);
    for (let j = -H; j <= H; j++) {
      const q = m + j, o = c + j; if (q < 0 || q >= S.x.length || o < 0 || o >= N) continue;
      out[o] += S.x[q] * g * (0.5 + 0.5 * Math.cos(Math.PI * j / (H + 1)));
    }
  }
  function psMark(S, frac) {
    const M = S.marks, span = M[S.hi] - M[S.lo], pos = M[S.lo] + frac * span;
    let lo = S.lo, hi = S.hi;
    while (hi - lo > 1) { const md = (lo + hi) >> 1; if (M[md] <= pos) lo = md; else hi = md; }
    return (pos - M[lo] < M[hi] - pos) ? M[lo] : M[hi];
  }
  // Ζωγραφίζει τα κύματα από tA ως tB. st.src: φωνήεν τώρα, st.prev/st.xfA/st.xfB: μετάβαση από το προηγούμενο φωνήεν
  function psRender(st, P, tA, tB, fOf, envOf) {
    const sr = P.sr, Hmax = Math.ceil(sr / P.minHz) + 2;
    const t0 = Math.min(tA, st.next) - Hmax / sr;
    const N = Math.max(1, Math.ceil((tB - t0) * sr) + Hmax + 2), out = new Float32Array(N);
    let tm = Math.max(st.next, tA - 0.5);
    while (tm < tB) {
      const f = fOf(tm), S = st.src, Pout = sr / f, c = Math.round((tm - t0) * sr);
      const g = envOf(tm);
      let w = 0;
      if (st.prev && tm < st.xfB) w = tm <= st.xfA ? 1 : (st.xfB - tm) / (st.xfB - st.xfA);
      if (g > 1e-5) {
        if (w < 1) psGrain(out, N, c, S, psMark(S, st.frac), g * (1 - w) * Math.min(2, Pout / S.P) * S.norm);
        if (w > 0) { const Q = st.prev; psGrain(out, N, c, Q, psMark(Q, st.frac), g * w * Math.min(2, Pout / Q.P) * Q.norm); }
      }
      tm += 1 / f;
      // η θέση μέσα στην ηχογράφηση προχωρά με τον φυσικό χρόνο και γυρίζει πίσω-μπρος (χωρίς «ραφή»)
      st.frac += st.dir * (Pout / (S.marks[S.hi] - S.marks[S.lo]));
      if (st.frac > 1) { st.frac = 2 - st.frac; st.dir = -1; } else if (st.frac < 0) { st.frac = -st.frac; st.dir = 1; }
    }
    st.next = tm;
    return { t0, data: out };
  }
  function psPlay(rd, sr, dest) {
    const b = ctx.createBuffer(1, rd.data.length, sr); b.getChannelData(0).set(rd.data);
    const src = ctx.createBufferSource(); src.buffer = b;
    const g = ctx.createGain(); g.gain.value = 1; src.connect(g); g.connect(dest);
    const st = Math.max(ctx.currentTime, rd.t0);
    src.start(st, Math.max(0, st - rd.t0)); src.stop(rd.t0 + b.duration + 0.02);
    const rec = { src, g }; active.add(rec);
    src.onended = () => { active.delete(rec); try { src.disconnect(); g.disconnect(); } catch (e) { } };
    return rec;
  }
  // φωνήεν μιας συλλαβής (ελληνικά, με ή χωρίς τόνους)
  function vowelOf(syl) {
    const x = String(syl || "").normalize("NFD").replace(/[̀-ͯͅ]/g, "").toLowerCase();
    if (/ου/.test(x)) return "u";
    if (/αι/.test(x)) return "e";
    if (/ει|οι|υι/.test(x)) return "i";
    for (const ch of x) { if (ch === "α") return "a"; if (ch === "ε") return "e"; if ("ηιυ".includes(ch)) return "i"; if ("οω".includes(ch)) return "o"; }
    return null;
  }
  // ================= (22-10-2026, v26) Λόγια: ελληνική προφορά → σύμφωνα =================
  // Η συλλαβή χωρίζεται σε: αρχικά σύμφωνα · φωνήεν · τελικά σύμφωνα (π.χ. «σον» = σ · ο · ν).
  const VOW = "αεηιουω";
  const DIG_V = [["ου", "u"], ["αι", "e"], ["ει", "i"], ["οι", "i"], ["υι", "i"], ["αυ", "a+"], ["ευ", "e+"], ["ηυ", "i+"]];
  const DIG_C = [["μπ", "b"], ["ντ", "d"], ["γκ", "g"], ["γγ", "g"], ["τσ", "ts"], ["τζ", "dz"]];
  const ONE_C = { π: "p", τ: "t", κ: "k", β: "v", γ: "gh", δ: "dh", ζ: "z", θ: "th", λ: "l", μ: "m", ν: "n", ξ: "ks", ρ: "r", σ: "s", ς: "s", φ: "f", χ: "x", ψ: "ps" };
  const ONE_V = { α: "a", ε: "e", η: "i", ι: "i", υ: "i", ο: "o", ω: "o" };
  function consList(str) {
    const out = [];
    for (let i = 0; i < str.length;) {
      const two = str.slice(i, i + 2), d = DIG_C.find(x => x[0] === two);
      if (d) { out.push(d[1]); i += 2; continue; }
      const c = ONE_C[str[i]]; if (c) { if (c === "ks") out.push("k", "s"); else if (c === "ps") out.push("p", "s"); else out.push(c); }
      i++;
    }
    return out;
  }
  function parseSyl(syl) {
    const x = String(syl || "").normalize("NFD").replace(/[̀-ͯͅ]/g, "").toLowerCase().replace(/[^α-ως]/g, "");
    let i = 0; while (i < x.length && VOW.indexOf(x[i]) < 0) i++;
    if (i >= x.length) return { on: consList(x), v: null, co: [] };
    const two = x.slice(i, i + 2); let v, j;
    const dv = DIG_V.find(d => d[0] === two);
    if (dv) { v = dv[1]; j = i + 2; } else { v = ONE_V[x[i]]; j = i + 1; }
    let co = consList(x.slice(j));
    if (v.endsWith("+")) { v = v[0]; const nx = co[0]; co.unshift(nx && /^(p|t|k|f|th|s|x|ts)$/.test(nx) ? "f" : "v"); }   // αυ/ευ: αβ/αφ
    return { on: consList(x.slice(0, i)), v, co };
  }
  // κάθε σύμφωνο: διάρκεια (s), πόση φωνή μένει, φίλτρο φωνής, θόρυβος [συχνότητα, Q, ένταση], «σκάσιμο»
  const PH = {
    p: { d: .055, vg: 0, burst: [900, 1, .22] }, t: { d: .055, vg: 0, burst: [4500, 1.2, .2] }, k: { d: .06, vg: 0, burst: [2300, 1.4, .24] },
    b: { d: .05, vg: .22, lp: 280, burst: [700, 1, .08] }, d: { d: .05, vg: .22, lp: 280, burst: [3500, 1, .08] }, g: { d: .05, vg: .22, lp: 280, burst: [2000, 1, .09] },
    f: { d: .075, vg: 0, nz: [3500, .5, .045] }, th: { d: .07, vg: 0, nz: [5200, .7, .035] }, s: { d: .085, vg: 0, nz: [6200, 1.3, .11] }, x: { d: .075, vg: 0, nz: [1700, 1.6, .075] },
    ts: { d: .085, vg: 0, burst: [4500, 1.2, .16], nz: [6200, 1.3, .1] }, dz: { d: .075, vg: .25, lp: 600, burst: [3500, 1, .06], nz: [5600, 1.3, .045] },
    v: { d: .055, vg: .42, lp: 900, nz: [2500, .5, .012] }, dh: { d: .05, vg: .4, lp: 1100, nz: [4500, .7, .012] }, gh: { d: .05, vg: .45, lp: 1300, nz: [1800, 1, .015] },
    z: { d: .07, vg: .3, lp: 600, nz: [5600, 1.3, .05] },
    m: { d: .065, vg: .5, lp: 330 }, n: { d: .06, vg: .5, lp: 380 }, l: { d: .045, vg: .7, lp: 1500 }, r: { d: .03, vg: 1, tap: 1 }
  };
  const VOICED_FREE = { m: 1, n: 1, l: 1, r: 1, v: 1, dh: 1, gh: 1, z: 1 };
  // πρόγραμμα συμφώνων μέσα στη νότα: [αρχή, τέλος, φθόγγος] (σε δευτερόλεπτα από την αρχή της νότας)
  function plan(on, co, dur) {
    const segs = [];
    const fit = (list, room) => { let tot = list.reduce((a, c) => a + (PH[c] ? PH[c].d : 0), 0); return tot > room ? room / tot : 1; };
    if (on.length) { const k = fit(on, Math.max(0.04, dur * 0.42)); let x = 0; for (const c of on) { if (!PH[c]) continue; const d = PH[c].d * k; segs.push([x, x + d, c]); x += d; } }
    if (co.length) { const k = fit(co, Math.max(0.04, dur * 0.35)); let tot = co.reduce((a, c) => a + (PH[c] ? PH[c].d * k : 0), 0), x = dur - tot; for (const c of co) { if (!PH[c]) continue; const d = PH[c].d * k; segs.push([x, x + d, c]); x += d; } }
    return segs;
  }
  function voiceGain(segs, x) {   // πόση φωνή (φωνήεν) ακούγεται τη στιγμή x
    let g = 1;
    for (const [a, b, c] of segs) {
      const P = PH[c], r = 0.008;
      if (x < a - r || x > b + r) continue;
      let w = x < a ? (x - (a - r)) / r : x > b ? ((b + r) - x) / r : 1;
      let vg = P.vg;
      if (P.tap) { const m = (a + b) / 2; vg = 1 - 0.85 * Math.max(0, 1 - Math.abs(x - m) / ((b - a) / 2)); w = 1; }
      g = Math.min(g, 1 - w * (1 - vg));
    }
    return g;
  }
  // απλά ψηφιακά φίλτρα (RBJ)
  function biq(type, f, Q, sr) {
    const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, al = Math.sin(w) / (2 * Q), c = Math.cos(w); let b0, b1, b2;
    if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; } else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al; return [b0 / a0, b1 / a0, b2 / a0, -2 * c / a0, (1 - al) / a0];
  }
  function runBiq(k, x) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = k[0] * x[i] + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
  function noise(n) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; return a; }
  // βάζει τα σύμφωνα πάνω στον ήχο της νότας (data: ο ήχος, t0: πότε αρχίζει, tN: αρχή νότας)
  function articulate(data, sr, t0, tN, segs) {
    for (const [a, b, c] of segs) {
      const P = PH[c]; const i0 = Math.max(0, Math.round((tN + a - t0) * sr)), i1 = Math.min(data.length, Math.round((tN + b - t0) * sr));
      if (i1 <= i0) continue;
      const pad = Math.round(0.008 * sr), j0 = Math.max(0, i0 - pad), j1 = Math.min(data.length, i1 + pad);
      if (P.lp) {   // η φωνή «κλειστή»: μόνο τα χαμηλά (μ, ν, λ, β…)
        const seg = data.slice(j0, j1), y = runBiq(biq("lp", P.lp, 0.7, sr), runBiq(biq("lp", P.lp, 0.7, sr), seg));
        for (let i = j0; i < j1; i++) { const w = i < i0 ? (i - j0) / pad : i >= i1 ? (j1 - i) / pad : 1; data[i] = data[i] * (1 - w) + y[i - j0] * w * 1.6; }
      }
      if (P.nz) {   // σφύριγμα / θρόισμα
        const n = i1 - i0, z = runBiq(biq("bp", P.nz[0], P.nz[1], sr), noise(n)), at = Math.min(n / 3, 0.012 * sr);
        for (let i = 0; i < n; i++) { const e = Math.min(1, i / at, (n - i) / at); data[i0 + i] += z[i] * P.nz[2] * 4 * e; }
      }
      if (P.burst) {   // «σκάσιμο» στο τέλος του κλεισίματος
        const n = Math.round(0.02 * sr), st = Math.max(0, i1 - Math.round(0.006 * sr)), z = runBiq(biq("bp", P.burst[0], P.burst[1], sr), noise(n));
        for (let i = 0; i < n && st + i < data.length; i++) data[st + i] += z[i] * P.burst[2] * 4 * Math.exp(-i / (0.004 * sr));
      }
    }
  }
  // «μμμ»: κλειστό στόμα — κρατάμε μόνο τα χαμηλά της φωνής (και τα δυναμώνουμε λίγο)
  function humm(data, sr) { const k = biq("lp", 420, 0.75, sr); const y = runBiq(k, runBiq(k, data)); for (let i = 0; i < data.length; i++) data[i] = y[i] * 2.2; }
  const allLines = new Set();
  function psLine(key, level) {
    const lg = ctx.createGain(); lg.gain.value = level; lg.connect(bus);
    let st = null, lastEnd = -1, lastF = 0, tail = null, vow = "a";
    let syl = null, pend = null, timer = null, dead = false;   // «με λόγια»: η νότα περιμένει την επόμενη, για να ξέρει αν τελειώνει η συλλαβή
    function renderNote(n, endsSyl) {
      const P = n.P, { t, f, dur, opts, legato, from } = n;
      if (legato && tail) { try { tail.src.stop(0); } catch (e) { } try { tail.g.disconnect(); } catch (e) { } active.delete(tail); tail = null; }
      const S = P.multi ? P.near(f) : (P.V[P.mode === "vowel" ? n.nv : P.fixed] || P.V.a);
      if (!legato) { st = { next: t, frac: 0.15 + Math.random() * 0.7, dir: 1, src: S, prev: null, xfA: 0, xfB: 0 }; }
      else if (st.src !== S) { st.prev = st.src; st.src = S; st.xfA = t; st.xfB = t + (P.multi ? 0.12 : 0.07); }
      const end = t + dur, up = f * Math.pow(2, 12 / 72), pet = !!opts.pet;
      const fOf = tt => {
        const x = tt - t;
        let v = from === f ? f : f * Math.pow(from / f, Math.exp(-Math.max(0, x) / (P.multi ? 0.04 : 0.012)));   // (23-10-2026) μαλακό γλίστρημα · (9-11-2026, v44) πιο σφιχτό
        // (9-11-2026, v44) πεταστή χωρίς ανέβασμα ύψους
        return v;
      };
      const segs = P.mode === "vowel" ? plan(n.on || [], endsSyl && n.co ? n.co : [], dur) : [];
      const fin = legato ? 0 : (opts.soft ? 0.25 : (segs.length && segs[0][0] === 0 ? 0.015 : 0.05));
      const art = legato && opts.newSyl && P.mode === "vowel" && !(n.on && n.on.length) ? 0.07 : 0;
      const envOf = tt => {
        const x = tt - t;
        let e = fin ? Math.min(1, Math.max(0, x / fin)) : 1;
        if (art) e *= 0.35 + 0.65 * Math.min(1, Math.max(0, x / art));
        if (segs.length) e *= voiceGain(segs, x);
        return e;
      };
      const rd = psRender(st, P, t, end, fOf, envOf);
      if (segs.length) articulate(rd.data, P.sr, rd.t0, t, segs);
      if (P.hum) humm(rd.data, P.sr);
      psPlay(rd, P.sr, lg);
      const coEnd = segs.length && segs[segs.length - 1][1] >= dur - 1e-6 && !VOICED_FREE[segs[segs.length - 1][2]];
      const tl = opts.tail != null ? opts.tail : (coEnd ? 0.02 : 0.12);
      const save = { next: st.next, frac: st.frac, dir: st.dir, src: st.src, prev: st.prev, xfA: st.xfA, xfB: st.xfB };
      const lastG = segs.length ? voiceGain(segs, dur) : 1;
      const rt = psRender(save, P, end, end + tl, fOf, tt => lastG * Math.max(0, 1 - (tt - end) / tl));
      if (P.hum) humm(rt.data, P.sr);
      tail = psPlay(rt, P.sr, lg);
    }
    function flush(endsSyl) { clearTimeout(timer); timer = null; if (pend && !dead) { const n = pend; pend = null; renderNote(n, endsSyl); } }
    const self = {
      level: level,
      note(t, f, dur, opts) {
        const P = psPrep(key); if (!P || dead) return;
        opts = opts || {};
        const legato = !opts.detached && lastEnd > 0 && Math.abs(t - lastEnd) < 0.03 && (st || pend);
        let nv = "a", on = null;
        if (P.mode === "vowel") {
          if (opts.newSyl && opts.syl) { const ps = parseSyl(opts.syl); syl = ps; if (ps.v) nv = ps.v; else nv = vow; on = ps.on; }
          else nv = vow;
        }
        // η προηγούμενη νότα: τελειώνει η συλλαβή της αν αρχίζει νέα (ή αν δεν είναι δεμένη)
        flush(!!opts.newSyl || !legato);
        vow = nv;
        const n = { P, t, f, dur, opts, legato: !!legato, from: legato && lastF ? lastF : f, nv, on, co: syl ? syl.co : null };
        lastEnd = t + dur; lastF = f;
        if (P.mode !== "vowel") { renderNote(n, false); return; }
        if (opts.newSyl) n.co = syl ? syl.co : null;
        pend = n;
        // αν δεν έρθει άλλη νότα εγκαίρως (τέλος ψαλμού), ψάλλεται κανονικά με το τελικό σύμφωνο
        const lead = Math.max(0, (t - ctx.currentTime - 0.35) * 1000);
        timer = setTimeout(() => flush(true), lead);
      },
      rest() { flush(true); st = null; lastEnd = -1; lastF = 0; tail = null; },
      cancel() { dead = true; clearTimeout(timer); pend = null; },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v, ctx.currentTime, 0.08); }
    };
    allLines.add(self);
    return self;
  }

  // ================= (30-10-2026) «Χρίστος · παραλλαγή»: ψάλλει με τα ονόματα των φθόγγων =================
  // Δείγματα: foni-christos-par.js. Για κάθε νότα: το δείγμα με το ίδιο όνομα (opts.nm) και το πλησιέστερο ύψος,
  // κουρδισμένο ακριβώς· το σύμφωνο ακούγεται λίγο πριν, ώστε το φωνήεν να πέφτει στον χρόνο. Μακριές νότες: συνεχές κράτημα.
  let parC = null;
  function parSamples() {
    const S = window.FONI_SETS && window.FONI_SETS.christos_par; if (!S || !window.FONI_ADPCM) return null;
    if (parC && parC.ctx === ctx) return parC.list;
    parC = { ctx, list: S.notes.map(n => ({ n: n.n, hz: n.hz, va: n.va, ls: n.ls / n.sr, le: n.le / n.sr, buf: window.FONI_ADPCM(ctx, n) })) };
    return parC.list;
  }
  function parLine(level) {
    const K = 1.2, lg = ctx.createGain(); lg.gain.value = level * K; lg.connect(bus);
    let last = null;
    return {
      level: level,
      note(t, f, dur, opts) {
        const L = parSamples(); if (!L) return; opts = opts || {};
        const nm = opts.nm || "Ni"; let s = null, bd = 1e9;
        for (const x of L) if (x.n === nm) { const d = Math.abs(Math.log(f / x.hz)); if (d < bd) { bd = d; s = x; } }
        if (!s) s = L[0];
        const rate = f / s.hz;
        const same = last && Math.abs(t - last.end) < 0.03 && last.nm === nm && !opts.newSyl;   // ίδιος φθόγγος, δεμένος: χωρίς νέο σύμφωνο
        const pre = same ? 0 : Math.min(s.va, 0.09) / rate, now = ctx.currentTime;
        const st = Math.max(now, t - pre), off = same ? s.va + 0.05 : Math.max(0, (st - (t - pre)) * rate);
        const src = ctx.createBufferSource(); src.buffer = s.buf; src.loop = true; src.loopStart = s.ls; src.loopEnd = s.le;
        src.playbackRate.setValueAtTime(rate, st);
        const g = ctx.createGain(), fin = same ? 0.03 : 0.012, tail = opts.tail != null ? opts.tail : 0.08, end = t + dur;
        g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(1, st + fin);
        g.gain.setValueAtTime(1, Math.max(st + fin, end)); g.gain.linearRampToValueAtTime(0, end + tail);
        src.connect(g); g.connect(lg); src.start(st, off); src.stop(end + tail + 0.05);
        const rec = { src, g }; active.add(rec);
        src.onended = () => { active.delete(rec); try { src.disconnect(); g.disconnect(); } catch (e) { } };
        last = { nm, end };
      },
      rest() { last = null; },
      cancel() { },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v * K, ctx.currentTime, 0.08); }
    };
  }

  // ================= (31-10-2026) «Χρίστος με λόγια»: η φωνή του Χρίστου λέει τα λόγια του ύμνου =================
  // Δείγματα: foni-christos-logia.js (συλλαβές σε 4 ύψη). Κάθε νέα συλλαβή: το σύμφωνο ακούγεται λίγο πριν,
  // ώστε το φωνήεν να πέφτει ακριβώς στον χρόνο. Μελίσματα: το ίδιο φωνήεν συνεχίζει και αλλάζει μόνο ύψος.
  // Στο τέλος της συλλαβής μπαίνει το «ς» ή το «ν», αν υπάρχει.
  const LY_C = [["μπ", "b"], ["ντ", "d"], ["γκ", "g"], ["γγ", "g"], ["τσ", "ts"], ["τζ", "ts"], ["π", "p"], ["τ", "t"], ["κ", "k"], ["φ", "f"], ["θ", "th"], ["χ", "x"], ["β", "v"], ["δ", "dh"], ["γ", "gh"], ["σ", "s"], ["ς", "s"], ["ζ", "z"], ["μ", "m"], ["ν", "n"], ["λ", "l"], ["ρ", "r"], ["ξ", "ks"], ["ψ", "ps"]];
  const LY_V = [["ου", "u"], ["αι", "e"], ["ει", "i"], ["οι", "i"], ["υι", "i"], ["αυ", "a"], ["ευ", "e"], ["α", "a"], ["ε", "e"], ["η", "i"], ["ι", "i"], ["υ", "i"], ["ο", "o"], ["ω", "o"]];
  const LY_FRIC = { s: 1, f: 1, th: 1, x: 1, z: 1, v: 1, dh: 1, gh: 1, ks: 1, ps: 1, ts: 1 };
  const LY_VOICED = { b: 1, d: 1, g: 1, v: 1, dh: 1, gh: 1, z: 1, m: 1, n: 1, l: 1, r: 1 };   // (14-11-2026) ηχηρά σύμφωνα: το φωνήεν συνεχίζει κάτω από το σύμφωνο
  function lyParse(syl) {
    const x = String(syl || "").normalize("NFC").toLowerCase().replace(/[ϊΐϋΰ]/g, "|ι").normalize("NFD").replace(/[̀-ͯͅ]/g, "").replace(/[^α-ως|]/g, "");
    const T = []; let i = 0;
    while (i < x.length) {
      if (x[i] === "|") { i++; continue; }
      let hit = null;
      for (const [g, c] of LY_V) if (x.startsWith(g, i)) { hit = { v: c, n: g.length }; break; }
      if (!hit) for (const [g, c] of LY_C) if (x.startsWith(g, i)) { hit = { c, n: g.length }; break; }
      if (hit) T.push(hit); i += hit ? hit.n : 1;
    }
    const vi = T.findIndex(t => t.v); if (vi < 0) return null;
    const on = T.slice(0, vi).map(t => t.c), after = T.slice(vi + 1).filter(t => t.c).map(t => t.c);
    const lc = after.length ? after[after.length - 1] : null;
    return { main: on.length ? on[on.length - 1] : null, extra: on.slice(-3, -1), v: T[vi].v, coda: lc === "s" || lc === "ks" || lc === "ps" ? "s" : (lc === "n" ? "n" : null) };
  }
  // (20-12-2026) Προφορά στα βιβλία: τα βιβλία χωρίζουν το «Πνεύματι» σε «Πνε-ευ-μα-τι» ή «Πνε-υμα-τι».
  // Το «υ» που ακολουθεί «α/ε/η» της προηγούμενης συλλαβής είναι το δεύτερο μισό του «αυ/ευ» και λέγεται «β» ή «φ», όχι «ι».
  // «υ» μόνο του (μέλισμα): συνεχίζει το ίδιο φωνήεν. Διορθώνει και το «µ» (σύμβολο «μικρό») σε «μ».
  function sylFix(syl, prev) {
    const s = String(syl || "").replace(/\u00b5/g, "μ");
    const p = String(prev || "").replace(/\u00b5/g, "μ").normalize("NFD").replace(/[\u0300-\u036f\u0345]/g, "").toLowerCase().replace(/[^α-ως]/g, "");
    const x = s.normalize("NFD").replace(/[\u0300-\u0307\u0309-\u036f\u0345]/g, "").toLowerCase();   // κρατά τα διαλυτικά (ϋ = ι)
    if (!/^υ(?!\u0308)/.test(x) || !/[αεη]$/.test(p)) return s;
    const rest = x.slice(1).replace(/[^α-ως]/g, "");
    if (/^[αεηιουω]/.test(rest)) return s;
    if (!rest) return p.slice(-1);
    return (/^[πτκφθσξψχς]/.test(rest) ? "φ" : "β") + rest;
  }
  const endsAuEu = prev => /[αεη]υ$/.test(String(prev || "").normalize("NFD").replace(/[\u0300-\u036f\u0345]/g, "").toLowerCase().replace(/[^α-ως]/g, ""));
  function lySet() { const S = window.FONI_SETS && window.FONI_SETS.christos_v; return S && S.logia ? S.logia : null; }
  function lyBuf(n) { if (!n._b || n._b.ctx !== ctx) n._b = { ctx, b: window.FONI_ADPCM(ctx, n) }; return n._b.b; }
  function lyPick(arr, f) { let s = arr[0], bd = 1e9; for (const x of arr) { const d = Math.abs(Math.log(f / x.hz)); if (d < bd) { bd = d; s = x; } } return s; }
  function lyLine(level) {
    const K = 1.15, lg = ctx.createGain(); lg.gain.value = level * K; lg.connect(bus);
    let cur = null, timer = null, dead = false;
    // ένας ήχος από δείγμα: αρχίζει στο st (από το σημείο off), με επίθεση fin
    function play(n, f, st, off, fin, loop, gain) {
      const now = ctx.currentTime, rate = f > 0 && n.hz ? f / n.hz : 1;
      if (st < now) { off += (now - st) * rate; st = now; }
      const s = ctx.createBufferSource(); s.buffer = lyBuf(n);
      if (loop) { s.loop = true; s.loopStart = n.ls / n.sr; s.loopEnd = n.le / n.sr; if (off > s.loopEnd) off = s.loopStart; }
      s.playbackRate.setValueAtTime(rate, st);
      const g = ctx.createGain(), G = gain == null ? 1 : gain; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(G, st + fin);
      s.connect(g); g.connect(lg); s.start(st, Math.max(0, off));
      const rec = { src: s, g, n, st, fin, G, done: false }; active.add(rec);
      s.onended = () => { active.delete(rec); try { s.disconnect(); g.disconnect(); } catch (e) { } };
      return rec;
    }
    function release(rec, t, rel) {
      if (!rec || rec.done) return; rec.done = true;
      const now = ctx.currentTime; t = Math.max(t, now, rec.st + rec.fin);
      try { rec.g.gain.cancelScheduledValues(t); rec.g.gain.setValueAtTime(rec.G, t); rec.g.gain.linearRampToValueAtTime(0, t + rel); rec.src.stop(t + rel + 0.03); } catch (e) { }
    }
    function oneShot(n, f, st, len) {   // κομμάτι χωρίς επανάληψη (σύμφωνα, καταλήξεις)
      const r = play(n, f, st, 0, 0.008, false); try { r.g.gain.setValueAtTime(r.G, Math.max(st + 0.01, st + len - 0.025)); r.g.gain.linearRampToValueAtTime(0, st + len); r.src.stop(st + len + 0.03); } catch (e) { } r.done = true; return r;
    }
    function piece(n, f, st, a, b) {   // κομμάτι [a,b] δευτερολέπτων του δείγματος, να αρχίζει στο st
      const now = ctx.currentTime, rate = f > 0 && n.hz ? f / n.hz : 1; let off = a, s0 = st;
      if (s0 < now) { off += (now - s0) * rate; s0 = now; } if (off >= b) return;
      const s = ctx.createBufferSource(); s.buffer = lyBuf(n); s.playbackRate.value = rate;
      const g = ctx.createGain(), d = (b - off) / rate; g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(1, s0 + 0.006); g.gain.setValueAtTime(1, s0 + Math.max(0.007, d - 0.012)); g.gain.linearRampToValueAtTime(0, s0 + d);
      s.connect(g); g.connect(lg); s.start(s0, off); s.stop(s0 + d + 0.02);
      const rec = { src: s, g }; active.add(rec); s.onended = () => { active.delete(rec); try { s.disconnect(); g.disconnect(); } catch (e) { } };
    }
    // τέλος συλλαβής στο B: πρώτα το «ς»/«ν» (αν υπάρχει), μετά σβήνει το φωνήεν
    function finish(c, B, coda) {
      if (!c || c.closed) return; c.closed = true;
      const S = lySet(); let vEnd = B;
      if (coda && c.coda && S) {
        const arr = S["-" + c.coda + "_" + c.v];
        if (arr) {
          const cn = c.coda === "s" ? arr[0] : lyPick(arr, c.f), cd = Math.min(cn.len / cn.sr, c.coda === "s" ? 0.14 : 0.12);
          const cs = Math.max(c.vowelAt + 0.07, B - cd);
          oneShot(cn, c.coda === "s" ? 0 : c.f, cs, Math.max(0.05, B - cs + (c.coda === "s" ? 0.02 : 0)));
          vEnd = cs + 0.025;
        }
      }
      release(c.rec, vEnd, 0.045);
    }
    function arm() {   // αν δεν έρθει άλλη νότα (τέλος ύμνου), κλείνει τη συλλαβή στην ώρα της
      clearTimeout(timer); const c = cur; if (!c) return;
      timer = setTimeout(() => { if (cur === c && !dead) { finish(c, c.lastEnd, true); cur = null; } }, Math.max(0, (c.lastEnd - ctx.currentTime - 0.4) * 1000));
    }
    const self = {
      level: level,
      note(t, f, dur, opts) {
        const S = lySet(); if (!S || dead || !isFinite(f) || f <= 0 || !isFinite(t) || !isFinite(dur)) return; opts = opts || {};
        const end = t + dur, legato = cur && !opts.detached && Math.abs(t - cur.lastEnd) < 0.03;
        let P = opts.newSyl && opts.syl ? lyParse(opts.syl) : null;
        if (P && P.main && opts.prevSyl && endsAuEu(opts.prevSyl) && P.extra.indexOf("v") < 0 && P.extra.indexOf("f") < 0) P.extra = [/^(p|t|k|f|th|s|x|ts|ks|ps)$/.test(P.main) ? "f" : "v"].concat(P.extra).slice(-2);   // (20-12-2026) «Πνευ-μα» = πνεβ-μα
        // συλλαβή χωρίς σύμφωνο με το ίδιο φωνήεν, δεμένη: συνεχίζει το ίδιο φωνήεν με ένα μικρό «άρθρωμα»
        if (P && legato && !P.main && !P.extra.length && P.v === cur.v) {
          const g = cur.rec.g.gain, a = Math.max(t - 0.03, ctx.currentTime);
          try { g.setValueAtTime(cur.rec.G, a); g.linearRampToValueAtTime(cur.rec.G * 0.55, a + 0.035); g.linearRampToValueAtTime(cur.rec.G, a + 0.1); } catch (e) { }
          cur.coda = P.coda; P = null;
        }
        if (P) {
          // ---- νέα συλλαβή ----
          const key = P.main ? P.main + "_" + P.v : P.v, arr = S[key] || S[P.v] || S.a, n = lyPick(arr, f), rate = f / n.hz;
          const vowelOnly = !P.main;
          let preT = vowelOnly ? Math.min(0.03, n.va) : Math.min(n.va, 0.25);
          const off0 = n.va - preT, st = t - preT / rate;
          // σύμφωνα που προηγούνται (π.χ. «κ» στο «κρα», «σ» στο «στη»)
          let xs = st; const ex = [];
          for (let k = P.extra.length - 1; k >= 0; k--) {
            const c = P.extra[k], a2 = S[c + "_" + P.v] || S[c + "_a"]; if (!a2) continue;
            const m = lyPick(a2, f), cap = LY_FRIC[c] ? 0.11 : 0.07, len = Math.min(cap, m.va);
            xs -= len / (f / m.hz); ex.unshift([m, xs, m.va - len, m.va]);
          }
          const B = ex.length ? ex[0][1] : st;
          if (cur) {
            const firstC = ex.length ? P.extra[0] : P.main, ov = vowelOnly ? 0.04 : (LY_VOICED[firstC] ? 0.035 : 0.012);   // (14-11-2026) χωρίς κενό ανάμεσα στις συλλαβές
            if (legato || cur.lastEnd > B - 0.15) finish(cur, Math.max(cur.vowelAt + 0.05, B + ov), true);
            else finish(cur, cur.lastEnd, true);
          }
          ex.forEach(([m, s0, a, b]) => piece(m, f, s0, a, b));
          const rec = play(n, f, st, off0, vowelOnly ? (legato ? 0.05 : 0.04) : 0.02, true);   // (14-11-2026) πιο μαλακή είσοδος του φωνήεντος
          cur = { key, v: P.v, coda: P.coda, n, rec, f, vowelAt: t, lastEnd: end, closed: false };
        } else if (cur && legato) {
          // ---- μέλισμα: ίδια συλλαβή, νέο ύψος ----
          const arr = S[cur.key] || S.a, n = lyPick(arr, f);
          if (n === cur.n) {
            const r = f / n.hz, p = cur.rec.src.playbackRate;
            try { p.setTargetAtTime(r, Math.max(ctx.currentTime, t - 0.01), 0.022); } catch (e) { }
          } else {   // άλλο ύψος δείγματος: μαλακό πέρασμα στο ίδιο φωνήεν
            const rec = play(n, f, t - 0.025, n.ls / n.sr, 0.05, true);
            release(cur.rec, t - 0.025, 0.05); cur.rec = rec; cur.n = n;
          }
          cur.f = f; cur.lastEnd = end;
        } else {
          // ---- νότα χωρίς λόγια μετά από παύση: μόνο το φωνήεν ----
          const v = cur ? cur.v : "a"; if (cur) { finish(cur, Math.min(cur.lastEnd, t), true); }
          const n = lyPick(S[v] || S.a, f), rec = play(n, f, t - Math.min(0.03, n.va), Math.max(0, n.va - 0.03), 0.04, true);
          cur = { key: v, v, coda: null, n, rec, f, vowelAt: t, lastEnd: end, closed: false };
        }
        arm();
      },
      rest() { clearTimeout(timer); if (cur) finish(cur, cur.lastEnd, true); cur = null; },
      cancel() { dead = true; clearTimeout(timer); cur = null; },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v * K, ctx.currentTime, 0.08); }
    };
    allLines.add(self);
    return self;
  }

  // ================= (10-12-2026) «Χρίστος «α» συνεχής»: ΜΙΑ συνεχής φωνή που γλιστρά από νότα σε νότα =================
  // Στις άλλες φωνές κάθε νότα ξεκινά καινούργιο ήχο· εδώ το ίδιο «α» (κύκλος ~11″ χωρίς ραφή, από την ηχογράφηση 92) συνεχίζει
  // και αλλάζει ΜΟΝΟ ύψος, με ομαλό γλίστρημα. Νέος ήχος μπαίνει μόνο μετά από παύση/ανάσα, ή όταν η νότα απέχει πάνω από 3,2 ημιτόνια
  // από το ύψος του δείγματος (τότε μαλακή διασταύρωση στο πλησιέστερο δείγμα). Το ίδιο το δείγμα έχει φυσική, ήπια κίνηση φωνής.
  function glideLine(key, level) {
    const lg = ctx.createGain(); lg.gain.value = level;
    // (11-12-2026) σώμα στη συνεχή φωνή: ανεβάζει τα μπάσα (η φωνή ακουγόταν «λεπτή»)
    const sh = ctx.createBiquadFilter(); sh.type = "lowshelf"; sh.frequency.value = 260; sh.gain.value = 7;
    const pk = ctx.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 520; pk.Q.value = 0.8; pk.gain.value = 2.5;
    lg.connect(sh); sh.connect(pk); pk.connect(bus);
    let cur = null, seq = 0, dead = false;
    function open(s, f, t, fin) {
      const now = ctx.currentTime, t0 = Math.max(now, t - 0.03), tt = Math.max(t, t0 + 0.005);
      const src = ctx.createBufferSource(); src.buffer = s.buf; src.loop = true;
      const g = ctx.createGain(); src.connect(g); g.connect(lg);
      src.playbackRate.setValueAtTime(f / s.hz, t0);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, tt + fin);
      seq++; src.start(t0, ((seq * 0.618034) % 1) * Math.max(0.1, s.buf.duration - 0.3));   // κάθε νέα εκκίνηση από άλλο σημείο του κύκλου
      const rec = { src, g, s, f, t0, end: tt, inEnd: tt + fin, fadeAt: null };
      active.add(rec); src.onended = () => { active.delete(rec); try { src.disconnect(); g.disconnect(); } catch (e) { } };
      return rec;
    }
    function fadeEnd(rec, end, tail) {   // σβήσιμο στο τέλος της νότας· ακυρώνεται αν η επόμενη νότα δένει
      const a = Math.max(end, rec.inEnd + 0.002);
      try {
        rec.g.gain.setValueAtTime(1, a); rec.g.gain.linearRampToValueAtTime(0, a + tail);
        rec.src.stop(a + tail + 0.05);
      } catch (e) { }
      rec.fadeAt = a;
    }
    const self = {
      level: level,
      note(t, f, dur, opts) {
        if (dead || !bufs[key] || !isFinite(f) || f <= 0 || !isFinite(t) || !isFinite(dur)) return;
        opts = opts || {};
        const end = t + dur, tail = opts.tail != null ? opts.tail : 0.09;
        const legato = !!cur && !opts.detached && Math.abs(t - cur.end) < 0.03 && t >= cur.t0;
        let s = pick(key, f);
        if (legato && cur.s !== s && Math.abs(12 * Math.log2(f / cur.s.hz)) < 3.2) s = cur.s;   // μένει στο ίδιο δείγμα: καμία διασταύρωση
        let fin0 = 0;
        if (legato && cur.s === s) {
          // ίδιος ήχος που συνεχίζει: μόνο το ύψος γλιστρά στη νέα νότα
          const rec = cur, tc = Math.max(0.012, Math.min(0.045, dur / 6));
          try {
            if (rec.fadeAt !== null) { rec.g.gain.cancelScheduledValues(rec.fadeAt); rec.fadeAt = null; }
            rec.src.playbackRate.setTargetAtTime(f / s.hz, Math.max(ctx.currentTime, t - 0.008), tc);
          } catch (e) { }
          rec.f = f; rec.end = end;
        } else {
          fin0 = legato ? 0.06 : (opts.soft ? 0.25 : (dur < 0.3 ? 0.03 : 0.05));
          if (legato && cur) {   // άλλο δείγμα: μαλακή διασταύρωση 60 ms
            const o = cur;
            try { if (o.fadeAt !== null) o.g.gain.cancelScheduledValues(o.fadeAt); o.fadeAt = null; const a = Math.max(ctx.currentTime, t - 0.03); o.g.gain.setValueAtTime(1, a); o.g.gain.linearRampToValueAtTime(0, a + 0.07); o.src.stop(a + 0.12); } catch (e) { }
          }
          cur = open(s, f, t, fin0); cur.end = end;
        }
        if (opts.pet && dur > 0.2) {   // πεταστή: ήπιο, καθαρό «άνοιγμα» της φωνής (χωρίς άνοδο ύψους)
          const L = this.level * 1, a = Math.max(ctx.currentTime, t);
          try { lg.gain.setValueAtTime(L, a); lg.gain.linearRampToValueAtTime(L * 1.12, a + 0.06); lg.gain.linearRampToValueAtTime(L, a + 0.2); } catch (e) { }
        }
        fadeEnd(cur, end, tail);
      },
      rest() { cur = null; },
      cancel() { dead = true; cur = null; },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v, ctx.currentTime, 0.08); }
    };
    allLines.add(self);
    return self;
  }

  // ================= (13-12-2026) «Συνθετική φωνή ψάλτη» =================
  // Δεν παίζει ηχογράφηση: το ύψος βγαίνει από ταλαντωτή, άρα είναι μαθηματικά ακριβές (όπως στο πιάνο, δεν φαλτσάρει).
  // Το χρώμα της φωνής φτιάχνεται με «φορμάντες» (τις συχνότητες που κάνουν το «α», «ε», «ο»…), ένα ανδρικό στήθος
  // στα μπάσα και λίγη ανάσα. Συνεχής φωνή: γλιστρά ομαλά από νότα σε νότα και ξαναπατά μόνο στο τέλος της λέξης.
  // fsynth_a: πάντα «α» · fsynth_v: λέει το φωνήεν κάθε συλλαβής (α, ε, ι, ο, ου).
  const FS_KEYS = { fsynth_a: 0, fsynth_v: 1, fsynth_w: 1, fsynth_l: 1 };
  // (13-12-2026) ρυθμίσεις χρώματος: fsynth_w = «βαθιά και ζεστή»: φορμάντες λίγο χαμηλότερα (μεγαλύτερο «σώμα»), πιο μαλακές
  // ψηλές αρμονικές, περισσότερο στήθος, πιο αργό και πιο ήπιο τρέμολο. Το ύψος μένει μαθηματικά ακριβές, όπως και στις άλλες.
  // (20-12-2026, 14:30) ΕΠΑΝΑΦΟΡΑ με επιφύλαξη: ξανά το απαλό κυματισμό όπως ήταν πριν τις 12:46 (vib 4 / 4 / 3).
  // Αν θέλουμε πάλι χωρίς κυματισμό: vib: 0 και στις τρεις.
  const FS_CFG = { fsynth_a: { fk: 1, roll: 1.15, chest: 0.45, vib: 4, vr: 5.1, lp: 0 }, fsynth_v: { fk: 1, roll: 1.15, chest: 0.45, vib: 4, vr: 5.1, lp: 0 },
    fsynth_w: { fk: 0.88, roll: 1.45, chest: 0.9, vib: 3, vr: 4.6, lp: 3400 } };
  const FS_VOW = {   // ανδρική φωνή: [F1, F2, F3] σε Hz
    a: [730, 1090, 2440], e: [530, 1840, 2480], i: [300, 2200, 3000], o: [500, 850, 2450], u: [330, 800, 2380] };
  function fsVowel(syl) {
    const s = String(syl || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^α-ως]/g, "");
    const m = /(ου|αι|ει|οι|υι|αυ|ευ|ηυ|[αεηιουω])[^αεηιουω]*$/.exec(s);   // (20-12-2026) «αυ/ευ/ηυ» = α/ε/ι (πριν: «Πνευ» ακουγόταν «πνι»)
    if (!m) return null;
    const v = m[1];
    if (v === "αυ") return "a"; if (v === "ευ") return "e"; if (v === "ηυ") return "i";
    return v === "ου" ? "u" : v === "αι" ? "e" : (v === "ει" || v === "οι" || v === "υι" || v === "η" || v === "ι" || v === "υ") ? "i" : (v === "ο" || v === "ω") ? "o" : v === "ε" ? "e" : "a";
  }
  // ================= (30-12-2026, v66) «Συνθετική φωνή ψάλτη · Λειτουργία» (fsynth_l) =================
  // Η φωνή του δείγματος «Θεία Λειτουργία». Κάθε αρμονική υπολογίζεται χωριστά, άρα το ύψος είναι μαθηματικά ακριβές.
  // Λέει το φωνήεν κάθε συλλαβής, με ελαφριά σύμφωνα, και γλιστρά συνεχόμενα από νότα σε νότα.
  // Ο ήχος φτιάχνεται σε κομμάτια: κάθε κομμάτι φτάνει μόνο ως εκεί που γνωρίζουμε ήδη τι ακολουθεί.
  const LI_SR = 24000, LI_FR = 0.005, LI_AHEAD = 0.3;
  const LI_F = { a: [700, 1150, 2550, 3000], e: [480, 1720, 2500, 3050], i: [310, 2100, 2750, 3200], o: [470, 860, 2500, 2950], u: [330, 760, 2350, 2900], N: [260, 1050, 2200, 2900], C: [350, 1300, 2500, 3000] };
  const LI_G = { a: [1, .6, .28, .3], e: [1, .42, .3, .3], i: [1, .25, .25, .25], o: [1, .5, .16, .26], u: [1, .35, .1, .2], N: [.75, .07, .04, .03], C: [.6, .056, .032, .024] };
  const LI_BW = [64, 82, 120, 150];
  // σύμφωνα με φωνή: [σχήμα στόματος, ένταση, πριν από τη νότα, μετά]
  const LI_VC = { m: ["N", .6, .045, .035], n: ["N", .6, .045, .035], l: ["C", .6, .045, .03], r: ["C", .4, .022, .012], v: ["C", .4, .045, .035], dh: ["C", .4, .045, .035], gh: ["C", .4, .045, .035], z: ["C", .35, .05, .025], b: ["C", .15, .05, .01], d: ["C", .15, .05, .01], g: ["C", .15, .05, .01], dz: ["C", .2, .06, .015] };
  // άφωνα: [σιωπή πριν, σιωπή μετά]
  const LI_UC = { p: [.055, .012], t: [.055, .012], k: [.055, .012], s: [.08, .015], ts: [.08, .015], f: [.07, .012], th: [.065, .012], x: [.07, .012] };
  // θόρυβος: [συχνότητα, Q, ένταση, διάρκεια]
  const LI_NZ = { s: [6000, 1.4, .062, .12], ts: [6000, 1.4, .055, .09], z: [5600, 1.4, .02, .07], dz: [5600, 1.4, .02, .07], f: [3600, .6, .022, .08], th: [5000, .8, .024, .08], x: [1800, 1.5, .034, .08] };
  const LI_BU = { p: [1200, 1.1, .1], t: [3500, 1.1, .1], k: [2000, 1.2, .1], b: [900, 1, .03], d: [3000, 1, .03], g: [1800, 1, .03] };
  const LI_SIN = (() => { const a = new Float32Array(4097); for (let i = 0; i <= 4096; i++) a[i] = Math.sin(2 * Math.PI * i / 4096); return a; })();
  const LI_W = s => { const n = Math.ceil(3 * s), w = []; let t = 0; for (let i = -n; i <= n; i++) { const v = Math.exp(-.5 * (i / s) * (i / s)); w.push(v); t += v; } return w.map(v => v / t); };
  const LI_WF = LI_W(4.4), LI_WV = LI_W(4.8), LI_WA = LI_W(2.2), LI_PAD = 16;

  // (30-12-2026, v67) χροιά: μεγαλώνει ή μικραίνει το «σώμα» της φωνής (φορμάντες). Η νότα δεν αλλάζει καθόλου.
  function colorOf(c) { c = Math.max(-10, Math.min(10, Number(c) || 0)); return { c, k: Math.exp(-0.027 * c) }; }
  function liLine(level, color) {
    const CL = colorOf(color), CK = CL.k, CT = -.75 - .02 * CL.c;
    const lg = ctx.createGain(); lg.gain.value = level * LI_LEVEL; lg.connect(bus);
    let q = [], pos = null, ph = 0, timer = null, dead = false, frame = 0, vowel = "a", coda = [];
    let dr1 = 0, dr2 = 0;
    function put(data, t) {
      const b = ctx.createBuffer(1, data.length, LI_SR); b.getChannelData(0).set(data);
      const src = ctx.createBufferSource(); src.buffer = b; const g = ctx.createGain(); g.gain.value = 1; src.connect(g); g.connect(lg);
      const st = Math.max(ctx.currentTime, t), off = st - t; if (off >= b.duration) return;
      src.start(st, off);
      const rec = { src, g }; active.add(rec);
      src.onended = () => { active.delete(rec); try { src.disconnect(); g.disconnect(); } catch (e) { } };
    }
    function hiss(c, t, k) {   // σφύριγμα (σ, φ, θ, χ)
      const P = LI_NZ[c]; if (!P) return; const n = Math.max(8, Math.round(P[3] * k * LI_SR)), B = biq("bp", P[0], P[1], LI_SR), z = runBiq(B, noise(n));
      for (let i = 0; i < n; i++) z[i] *= P[2] * 2.2 * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); put(z, t);
    }
    function pop(c, t) {   // «σκάσιμο» (π, τ, κ)
      const P = LI_BU[c]; if (!P) return; const n = Math.round(.022 * LI_SR), z = runBiq(biq("bp", P[0], P[1], LI_SR), noise(n));
      for (let i = 0; i < n; i++) z[i] *= P[2] * 2.2 * Math.exp(-5 * i / n); put(z, t);
    }
    // σημάδια πάνω στον χρόνο: [από, ως, σχήμα στόματος ή null, ένταση]
    function onset(n, room) {
      const on = n.on; n.marks = []; n.lead = 0; if (!on.length) return;
      const len = c => (LI_VC[c] ? LI_VC[c][2] : LI_UC[c] ? LI_UC[c][0] : 0);
      let tot = on.reduce((a, c) => a + len(c), 0); const k = Math.min(1, room / Math.max(tot, .001));
      let x = n.t - tot * k; n.lead = tot * k;
      on.forEach((c, i) => {
        const V = LI_VC[c], U = LI_UC[c], last = i === on.length - 1, d = len(c) * k, after = last ? (V ? V[3] : U ? U[1] : 0) * Math.min(1, n.dur / .2) : 0;
        if (V) n.marks.push([x, x + d + after, V[0], V[1]]); else if (U) n.marks.push([x, x + d + after, null, .02]);
        if (LI_NZ[c]) hiss(c, x + (c === "ts" || c === "dz" ? d * .35 : -.012), k);
        if (LI_BU[c]) pop(c, x + d);
        x += d;
      });
    }
    function codaOf(n) {   // τελικά σύμφωνα (ς, ν…), στο τέλος της συλλαβής
      n.closed = true; const co = n.co || []; if (!co.length) return;
      const len = c => c === "n" || c === "m" ? .11 : LI_VC[c] ? .06 : c === "s" ? .09 : .06;
      const tot = co.reduce((a, c) => a + len(c), 0), k = Math.min(1, n.dur * .35 / tot); let x = n.t + n.dur - tot * k;
      for (const c of co) { const d = len(c) * k, V = LI_VC[c];
        n.cm.push(V ? [x, x + d + (V[0] === "N" ? n.rel : 0), V[0], V[0] === "N" ? .75 : .45] : [x, x + d, null, .04]);
        if (LI_NZ[c]) hiss(c, x - .015, k); if (LI_BU[c]) pop(c, x + d - .01); x += d; }
    }
    function render(T) {
      if (pos === null || T <= pos + 1e-4 || !q.length) return;
      // ολόκληρα πλαίσια των 5 ms: τα κομμάτια ενώνονται πάντα στην ίδια ακριβώς θέση και φάση
      const M = Math.round((T - pos) / LI_FR); if (M < 1) return;
      const XF = 2, K = M + 1 + XF, A = K + 2 * LI_PAD, F = new Float64Array(A), G = new Float64Array(A), V = [], VG = [], held = new Float64Array(A);
      let j = 0;
      for (let i = 0; i < A; i++) {
        const x = pos + (i - LI_PAD) * LI_FR;
        while (j < q.length - 1 && x >= (q[j + 1].join ? q[j + 1].t : Math.max((q[j].t + q[j].dur + q[j + 1].t) / 2, q[j + 1].t - q[j + 1].lead - .02))) j++;
        const n = q[j], nx = q[j + 1], e = n.t + n.dur; let sh = n.v, g = 1;
        if (!n.join) { const s = n.marks.length && n.marks[0][2] ? n.t - n.lead : n.t; g = Math.max(0, Math.min(1, (x - s) / (n.soft ? .25 : .05))); }
        if (!(nx && nx.join) && x > e) g *= Math.max(0, 1 - (x - e) / n.rel);
        if (n.pet && x > n.t && x < n.t + .2) g *= 1 + .12 * Math.sin(Math.PI * (x - n.t) / .2);
        const hit = m => { for (const s of m) if (x >= s[0] && x < s[1]) { if (s[2]) sh = s[2]; g *= s[3]; return; } };
        hit(n.cm); hit(n.marks); if (nx) hit(nx.marks);
        F[i] = Math.log2(n.f); G[i] = g; V.push(LI_F[sh]); VG.push(LI_G[sh]);
        held[i] = Math.max(0, Math.min(1, (x - n.t - .35) / .5));
      }
      const sm = (get, w, i) => { const h = (w.length - 1) / 2; let s = 0; for (let k = -h; k <= h; k++) s += w[k + h] * get(i + LI_PAD + k); return s; };
      const spf = Math.round(LI_SR * LI_FR), N = (K - 1) * spf, out = new Float32Array(N), f0 = new Float64Array(K), amp = new Float64Array(K), fm = [], gm = [];
      const s1 = dr1, s2 = dr2; let k1 = 0, k2 = 0;
      for (let i = 0; i < K; i++) {
        if (i === M) { k1 = dr1; k2 = dr2; }
        dr1 += (Math.sin((frame + i) * .0137) + Math.sin((frame + i) * .0311 + 1)) * .5 * .05 - dr1 * .05;   // πολύ αργή, φυσική κίνηση (±2 σεντς)
        const vib = 9 * sm(k => held[k], LI_WV, i) * Math.sin(2 * Math.PI * 5.1 * (frame + i) * LI_FR);
        f0[i] = Math.pow(2, sm(k => F[k], LI_WF, i) + (vib + 2.2 * dr1) / 1200); amp[i] = Math.max(0, sm(k => G[k], LI_WA, i));
        const a = [], b = []; for (let h = 0; h < 4; h++) { a.push(sm(k => V[k][h], LI_WV, i)); b.push(sm(k => VG[k][h], LI_WV, i)); } fm.push(a); gm.push(b);
      }
      dr1 = k1; dr2 = k2;
      // φάση της θεμελιώδους σε κάθε δείγμα (σε κύκλους)
      const P = new Float64Array(N); let p = ph, pEnd = ph;
      for (let i = 0; i < K - 1; i++) { const a = f0[i], d = (f0[i + 1] - a) / spf; if (i === M) pEnd = p; for (let s = 0; s < spf; s++) { P[i * spf + s] = p; p += (a + d * s) / LI_SR; } }
      if (M === K - 1) pEnd = p;
      const hm = Math.min(70, Math.floor(6300 / Math.min.apply(null, Array.from(f0))));
      for (let h = 1; h <= hm; h++) {
        const po = h * h * .21 / (2 * Math.PI), rl = Math.pow(h, CT); let a0 = 0;
        for (let i = 0; i < K; i++) {
          const fh = h * f0[i]; let r = .012; for (let m = 0; m < 4; m++) { const z = (fh - fm[i][m] * CK) / (LI_BW[m] * CK); r += gm[i][m] / Math.sqrt(1 + z * z); }
          const a1 = r * rl * amp[i] * Math.max(0, Math.min(1, (6300 - fh) / 1500));
          if (i > 0 && (a0 > 1e-5 || a1 > 1e-5)) { const b = (i - 1) * spf, d = (a1 - a0) / spf; for (let s = 0; s < spf; s++) { let y = h * P[b + s] + po; y = (y - Math.floor(y)) * 4096; const u = y | 0; out[b + s] += (a0 + d * s) * (LI_SIN[u] + (LI_SIN[u + 1] - LI_SIN[u]) * (y - u)); } }
          a0 = a1;
        }
      }
      // σύντομη διασταύρωση (10 ms) με το επόμενο κομμάτι: ίδια φάση, άρα δεν ακούγεται ένωση
      const X = XF * spf; for (let s = 0; s < X; s++) { if (!render.first) out[s] *= s / X; out[M * spf + s] *= 1 - s / X; }
      render.first = false;
      put(out, pos); ph = pEnd - Math.floor(pEnd); pos += M * LI_FR; frame += M;
      while (q.length > 3 && q[1].t + q[1].dur < pos - .15) q.shift();
    }
    render.first = true;
    function finish() { clearTimeout(timer); timer = null; if (!q.length) return; const n = q[q.length - 1]; if (!n.closed) codaOf(n); render(n.t + n.dur + n.rel + .03); q = []; pos = null; render.first = true; }
    function arm() {
      clearTimeout(timer); if (dead || !q.length) return; const n = q[q.length - 1], safe = n.t + n.dur - LI_AHEAD, part = safe > pos + .1;
      timer = setTimeout(() => { if (dead) return; if (part) { render(safe); arm(); } else finish(); }, Math.max(0, ((part ? pos : n.t + n.dur - LI_AHEAD) - ctx.currentTime - .9) * 1000));
    }
    const self = {
      level: level,
      note(t, f, dur, o) {
        if (dead || !isFinite(f) || f <= 0 || !isFinite(t) || !isFinite(dur) || dur <= 0) return;
        o = o || {}; const pv = q[q.length - 1] || null, gap = pv ? t - pv.t - pv.dur : 9, join = !!pv && !o.detached && Math.abs(gap) < .03;
        if (pv && !join && gap > .6) { finish(); return self.note(t, f, dur, o); }
        const n = { t, f, dur, join, v: vowel, on: [], co: coda, marks: [], cm: [], lead: 0, rel: o.tail != null ? Math.max(.05, o.tail) : .3, pet: !!o.pet, soft: !!o.soft, closed: false };
        if (o.newSyl && o.syl) { const p = parseSyl(o.syl); if (p.v) vowel = p.v; n.v = vowel; n.on = p.on; n.co = coda = p.v ? p.co : []; }
        if (pv && (o.newSyl || !join) && !pv.closed) codaOf(pv);
        onset(n, pv ? Math.min(.16, Math.max(.03, gap > 0 ? gap + pv.dur * .3 : pv.dur * .4)) : .16);
        if (!pv) { pos = t - n.lead - .06; render.first = true; }
        q.push(n); if (pv) render(t);
        arm();
      },
      rest() { finish(); },
      cancel() { dead = true; clearTimeout(timer); timer = null; q = []; },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v * LI_LEVEL, ctx.currentTime, 0.08); }
    };
    allLines.add(self); return self;
  }
  const LI_LEVEL = 0.9;

  const fsWaves = {}; let fsNoiseCtx = null, fsNoise = null;
  function synthLine(key, level, color) {
    const vowels = FS_KEYS[key] === 1, cfg = Object.assign({}, FS_CFG[key] || FS_CFG.fsynth_v), CL = colorOf(color);
    if (CL.c) { cfg.fk *= CL.k; cfg.roll = Math.round((cfg.roll + .02 * CL.c) * 100) / 100; }
    const lg = ctx.createGain(); lg.gain.value = level * 0.75; lg.connect(bus);
    const wk = String(cfg.roll);
    if (!fsWaves[wk] || fsWaves[wk].ctx !== ctx) {   // πηγή «φωνητικών χορδών»: αρμονικές που πέφτουν ομαλά
      const N = 90, re = new Float32Array(N + 1), im = new Float32Array(N + 1);
      for (let n = 1; n <= N; n++) im[n] = Math.pow(n, -cfg.roll) * (n === 1 ? 0.8 : 1);
      fsWaves[wk] = { ctx, w: ctx.createPeriodicWave(re, im, { disableNormalization: false }) };
    }
    if (fsNoiseCtx !== ctx) {
      const L = Math.floor(ctx.sampleRate * 2), b = ctx.createBuffer(1, L, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
      fsNoise = b; fsNoiseCtx = ctx;
    }
    const fsWave = fsWaves[wk];
    let lgOut = lg;
    if (cfg.lp) { const lpf = ctx.createBiquadFilter(); lpf.type = "lowpass"; lpf.frequency.value = cfg.lp; lpf.Q.value = 0.5; lg.disconnect(); lg.connect(lpf); lpf.connect(bus); }
    let cur = null, dead = false;
    function open(f, t, fin, vw) {
      const t0 = Math.max(ctx.currentTime, t - 0.005);
      const osc = ctx.createOscillator(); osc.setPeriodicWave(fsWave.w); osc.frequency.setValueAtTime(f, t0);
      const lfo = ctx.createOscillator(); lfo.frequency.value = cfg.vr;   // πολύ ήπιο, φυσικό τρέμολο (±4 σεντς: δεν ακούγεται ως φάλτσο)
      const lfoG = ctx.createGain(); lfoG.gain.setValueAtTime(0, t0); lfoG.gain.linearRampToValueAtTime(cfg.vib, t0 + 0.5);
      lfo.connect(lfoG); lfoG.connect(osc.detune);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + fin);
      // ένα σταθερό «φίλτρο φωνήεντος» για κάθε φωνήεν· η αλλαγή φωνήεντος γίνεται με ομαλή διασταύρωση της έντασης
      // (όχι με μετακίνηση των φίλτρων, που σε κάποιους περιηγητές μπορεί να «σφυρίξει»)
      const bws = [90, 110, 150], amp = [1, 0.55, 0.3], banks = {};
      for (const v of (vowels ? Object.keys(FS_VOW) : ["a"])) {
        const F = FS_VOW[v].map(x => x * cfg.fk), bg = ctx.createGain(); bg.gain.setValueAtTime(v === vw ? 1 : 0, t0);
        for (let k = 0; k < 3; k++) {
          const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = F[k]; bp.Q.value = F[k] / (bws[k] * cfg.fk);
          const ga = ctx.createGain(); ga.gain.value = amp[k] * 3.2; osc.connect(bp); bp.connect(ga); ga.connect(bg);
        }
        bg.connect(g); banks[v] = bg;
      }
      const f4 = ctx.createBiquadFilter(); f4.type = "bandpass"; f4.frequency.value = 3350 * cfg.fk; f4.Q.value = 9; const g4 = ctx.createGain(); g4.gain.value = 0.35;
      osc.connect(f4); f4.connect(g4); g4.connect(g);
      const ch = ctx.createBiquadFilter(); ch.type = "lowpass"; ch.frequency.value = 330; ch.Q.value = 0.7;   // «στήθος»: σώμα στα μπάσα
      const cg = ctx.createGain(); cg.gain.value = cfg.chest; osc.connect(ch); ch.connect(cg); cg.connect(g);
      const ns = ctx.createBufferSource(); ns.buffer = fsNoise; ns.loop = true;   // λίγη ανάσα
      const nf = ctx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 1700; nf.Q.value = 0.6;
      const ngn = ctx.createGain(); ngn.gain.value = 0.018; ns.connect(nf); nf.connect(ngn); ngn.connect(g);
      g.connect(lg);
      osc.start(t0); lfo.start(t0); ns.start(t0, Math.random());
      const srcs = [osc, lfo, ns];
      const rec = { src: { stop: w => srcs.forEach(s => { try { s.stop(w); } catch (e) { } }) }, g, osc, banks, f, vw, t0, end: t, inEnd: t0 + fin, fadeAt: null };
      active.add(rec);
      osc.onended = () => { active.delete(rec); try { g.disconnect(); } catch (e) { } };
      return rec;
    }
    // Το σβήσιμο στο τέλος μιας νότας ορίζεται ΜΟΝΟ όταν ξέρουμε ότι δεν ακολουθεί δεμένη νότα
    // (έρχεται νότα μετά από κενό, παύση, ή περνά η ώρα): έτσι δεν χρειάζεται ποτέ να «ακυρωθεί» προγραμματισμένη αλλαγή έντασης.
    let timer = null;
    function fadeEnd(rec, tail) {
      if (!rec || rec.faded) return; rec.faded = true;
      const a = Math.max(rec.end, rec.inEnd + 0.002, ctx.currentTime);
      try { rec.g.gain.setValueAtTime(1, a); rec.g.gain.linearRampToValueAtTime(0, a + tail); rec.src.stop(a + tail + 0.1); } catch (e) { }
    }
    function arm(rec, tail) {
      clearTimeout(timer);
      timer = setTimeout(() => { timer = null; if (cur === rec) { fadeEnd(rec, tail); cur = null; } }, Math.max(0, (rec.end - 0.45 - ctx.currentTime) * 1000));
    }
    const self = {
      level: level,
      note(t, f, dur, opts) {
        if (dead || !isFinite(f) || f <= 0 || !isFinite(t) || !isFinite(dur)) return;
        opts = opts || {};
        const end = t + dur, tail = opts.tail != null ? opts.tail : 0.1;
        const vw = vowels ? (opts.newSyl && opts.syl ? (fsVowel(opts.syl) || (cur ? cur.vw : "a")) : (cur ? cur.vw : (fsVowel(opts.syl) || "a"))) : "a";
        const legato = !!cur && !cur.faded && !opts.detached && Math.abs(t - cur.end) < 0.03;
        clearTimeout(timer); timer = null;
        if (legato) {   // η ίδια φωνή συνεχίζει: γλιστρά στο νέο ύψος (και, αν χρειάζεται, στο νέο φωνήεν)
          const rec = cur, a = Math.max(ctx.currentTime, t - 0.006), tc = Math.max(0.012, Math.min(0.035, dur / 7));
          try {
            rec.osc.frequency.setValueAtTime(rec.f, a); rec.osc.frequency.linearRampToValueAtTime(f, a + 3 * tc);   // γλίστρημα (portamento)
            if (vw !== rec.vw && rec.banks[vw]) { const o = rec.banks[rec.vw], n = rec.banks[vw]; o.gain.setValueAtTime(1, a); o.gain.linearRampToValueAtTime(0, a + 0.05); n.gain.setValueAtTime(0, a); n.gain.linearRampToValueAtTime(1, a + 0.05); rec.vw = vw; }
            if (opts.newSyl && dur > 0.12) { rec.g.gain.setValueAtTime(1, a); rec.g.gain.linearRampToValueAtTime(0.78, a + 0.035); rec.g.gain.linearRampToValueAtTime(1, a + 0.09); }
          } catch (e) { }
          rec.f = f; rec.end = end; rec.tail = tail;
        } else {
          if (cur) fadeEnd(cur, opts.detached ? Math.min(cur.tail || 0.1, 0.07) : (cur.tail || 0.1));
          cur = open(f, t, opts.soft ? 0.25 : (dur < 0.3 ? 0.035 : 0.06), vw); cur.end = end; cur.tail = tail;
        }
        if (opts.pet && dur > 0.2) {   // πεταστή: ήπιο «άνοιγμα»
          const L = this.level * 0.75, a = Math.max(ctx.currentTime, t);
          try { lg.gain.setValueAtTime(L, a); lg.gain.linearRampToValueAtTime(L * 1.12, a + 0.06); lg.gain.linearRampToValueAtTime(L, a + 0.2); } catch (e) { }
        }
        arm(cur, tail);
      },
      rest() { clearTimeout(timer); timer = null; if (cur) fadeEnd(cur, cur.tail || 0.1); cur = null; },
      cancel() { dead = true; clearTimeout(timer); timer = null; cur = null; },
      setLevel(v) { this.level = v; lg.gain.setTargetAtTime(v * 0.75, ctx.currentTime, 0.08); }
    };
    allLines.add(self);
    return self;
  }

  function stopAll(fade) {
    allLines.forEach(L => { try { L.cancel(); } catch (e) { } }); allLines.clear();
    if (!ctx) return;
    const t = ctx.currentTime, f = fade == null ? 0.06 : fade;
    active.forEach(r => {
      try { r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(r.g.gain.value, t); r.g.gain.linearRampToValueAtTime(0, t + f); r.src.stop(t + f + 0.05); } catch (e) { }
    });
    active.clear();
  }

  window.Foni = { _ly: lyParse, sylFix, setup, load, has, line, piano, stopAll, setReverb, _ps: { psMarks, psPrep, psRender, vowelOf, parseSyl, plan }, input: () => bus, sets: () => Object.keys(window.FONI_SETS || {}) };
})();
