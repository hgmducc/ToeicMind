/* Bộ máy chung của tài liệu: tiến độ (localStorage), danh sách kiểm, quiz, sơ đồ từng bước,
   liên kết mở code trong VS Code, tô màu code và các thuật toán chép lại từ dự án (SM-2, chuỗi ngày). */
;(function () {
  'use strict'
  const C = window.COURSE
  const KEY = 'toeicmind-hoc-code-v1'
  const DAY = 86400000
  let memory = null

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {}
    } catch {
      return memory || {}
    }
  }
  let state = load()
  for (const k of ['done', 'quiz', 'notes', 'cards', 'settings', 'games']) state[k] ||= {}
  state.days ||= []

  const listeners = new Set()
  function commit() {
    memory = state
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* Trình duyệt chặn storage: vẫn chạy trong bộ nhớ. */
    }
    listeners.forEach((fn) => fn(state))
  }

  const pad = (n) => String(n).padStart(2, '0')
  const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  function touchDay() {
    const t = isoDay()
    if (!state.days.includes(t)) state.days.push(t)
  }

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

  // ---------- Đường dẫn mở code trong VS Code ----------
  const OLD_ROOTS = ['G:/ToeicMind']   // đường dẫn của máy cũ: bỏ qua nếu còn lưu trong tiến độ
  function root() {
    if (state.settings.root && !OLD_ROOTS.includes(state.settings.root)) return state.settings.root
    if (location.protocol === 'file:') {
      let p = decodeURIComponent(location.pathname)
      const i = p.lastIndexOf('/HuongDanHocCode/')
      if (i > 0) {
        p = p.slice(0, i)
        if (/^\/[A-Za-z]:/.test(p)) p = p.slice(1)
        return p
      }
    }
    return C.root
  }
  function parseSrc(spec) {
    const m = String(spec).match(/^(.*?)(?::(\d+))?$/)
    return { path: m[1], line: m[2] ? Number(m[2]) : null }
  }
  function srcHref(spec) {
    const { path, line } = parseSrc(spec)
    return `vscode://file/${root()}/${path}${line ? ':' + line : ''}`
  }
  function srcLink(spec, label) {
    const { path, line } = parseSrc(spec)
    const text = label || `${path.split('/').pop()}${line ? ':' + line : ''}`
    return `<a class="src" href="${esc(srcHref(spec))}" title="Mở trong VS Code: ${esc(path)}${line ? ' (dòng ' + line + ')' : ''}">${esc(text)}</a>`
  }

  // ---------- Tiến độ ----------
  const lessons = C.lessons
  const lessonById = (id) => lessons.find((l) => l.id === id)
  function lessonProgress(lesson) {
    const total = lesson.items.length
    const done = lesson.items.filter((i) => state.done[i.id]).length
    return { done, total, pct: total ? Math.round((done * 100) / total) : 0 }
  }
  function overall() {
    let done = 0,
      total = 0
    for (const l of lessons) {
      const p = lessonProgress(l)
      done += p.done
      total += p.total
    }
    return { done, total, pct: total ? Math.round((done * 100) / total) : 0 }
  }
  function status(lesson) {
    const p = lessonProgress(lesson)
    return p.done === 0 ? 'todo' : p.done === p.total ? 'done' : 'doing'
  }
  function setDone(id, on) {
    if (on) {
      if (!state.done[id]) state.done[id] = Date.now()
      touchDay()
    } else delete state.done[id]
    commit()
  }

  // ---------- Chuỗi ngày học (chép từ LearnerService.Streaks) ----------
  function streaks(dayStrings, todayStr = isoDay()) {
    const days = [...new Set(dayStrings)].sort()
    const toDate = (s) => new Date(s + 'T00:00:00')
    let longest = 0,
      run = 0,
      prev = null
    for (const s of days) {
      const d = toDate(s)
      run = prev && Math.round((d - prev) / DAY) === 1 ? run + 1 : 1
      longest = Math.max(longest, run)
      prev = d
    }
    const set = new Set(days)
    const studiedToday = set.has(todayStr)
    const cursor = toDate(todayStr)
    if (!studiedToday) cursor.setDate(cursor.getDate() - 1)
    let current = 0
    while (set.has(isoDay(cursor))) {
      current++
      cursor.setDate(cursor.getDate() - 1)
    }
    return { current, longest, studiedToday }
  }

  // ---------- SM-2 cải biên (chép từ VocabScheduler.cs) ----------
  // C# Math.Round mặc định làm tròn kiểu "banker" (0,5 → số chẵn gần nhất).
  function roundEven(x) {
    const f = Math.floor(x),
      d = x - f
    if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1
    return Math.round(x)
  }
  const dec = (x) => Math.round(x * 100) / 100 // EaseFactor là decimal(4,2)
  const SM = { DefaultEase: 2.5, MinEase: 1.3, MaxEase: 3.0, MaxIntervalDays: 365, MasteredIntervalDays: 21, AgainMinutes: 10, EasyChecks: 2, CheckGapDays: 1 }
  function smNext(e, grade, now) {
    let reps = e?.reps ?? 0,
      interval = e?.interval ?? 0,
      ease = e?.ease ?? SM.DefaultEase,
      lapses = e?.lapses ?? 0,
      next = now
    switch (grade) {
      case 0:
        reps = 0
        interval = 0
        lapses++
        ease = Math.max(SM.MinEase, dec(ease - 0.2))
        next = now + SM.AgainMinutes * 60000
        break
      case 1:
        interval = reps === 0 ? 1 : Math.max(interval + 1, roundEven(interval * 1.2))
        reps = Math.max(reps, 1)
        ease = Math.max(SM.MinEase, dec(ease - 0.15))
        break
      case 2:
        interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(interval + 1, roundEven(interval * ease))
        reps++
        break
      default:
        interval = reps === 0 ? 4 : reps === 1 ? 7 : Math.max(interval + 2, roundEven(interval * ease * 1.3))
        reps++
        ease = Math.min(SM.MaxEase, dec(ease + 0.15))
    }
    if (grade !== 0) {
      interval = Math.min(Math.max(interval, 1), SM.MaxIntervalDays)
      next = now + interval * DAY
    }
    return {
      reps, interval, ease, lapses, pending: 0,
      status: interval >= SM.MasteredIntervalDays ? 'MASTERED' : 'LEARNING',
      total: (e?.total ?? 0) + 1,
      correct: (e?.correct ?? 0) + (grade >= 2 ? 1 : 0),
      lastGrade: grade, first: e?.first ?? now, last: now, next,
    }
  }
  function smRestart(p) {
    return { ...p, status: 'LEARNING', reps: 0, interval: 0, pending: 0 }
  }
  function smEasy(now) {
    return { status: 'LEARNING', reps: 0, interval: 0, ease: SM.DefaultEase, lapses: 0, total: 0, correct: 0, lastGrade: 3, pending: SM.EasyChecks, first: now, last: now, next: now }
  }
  function smKnown(e, now) {
    const interval = Math.max(e?.interval ?? 0, SM.MasteredIntervalDays)
    return { status: 'MASTERED', reps: Math.max(e?.reps ?? 0, 2), interval, ease: e?.ease ?? SM.DefaultEase, lapses: e?.lapses ?? 0, total: e?.total ?? 0, correct: e?.correct ?? 0, lastGrade: 3, pending: 0, first: e?.first ?? now, last: now, next: now + interval * DAY }
  }
  function smCheck(e, grade, now) {
    if (grade >= 1 && e.pending <= 1) {
      const c = smNext(smRestart(e), grade, now)
      c.total = e.total + 1
      c.correct = e.correct + (grade >= 2 ? 1 : 0)
      c.lapses = e.lapses
      return c
    }
    const r = smRestart(e)
    r.total = e.total + 1
    r.correct = e.correct + (grade >= 2 ? 1 : 0)
    r.lastGrade = grade
    r.last = now
    if (grade >= 1) {
      r.pending = e.pending - 1
      r.next = now + SM.CheckGapDays * DAY
    } else {
      r.pending = 0
      r.ease = Math.max(SM.MinEase, dec(e.ease - 0.2))
      r.next = now
    }
    return r
  }
  // Như ReviewAsync: còn lượt kiểm tra lại thì Check, không thì Next
  function smReview(e, grade, now) {
    return e && e.pending > 0 ? smCheck(e, grade, now) : smNext(e, grade, now)
  }
  function humanDelay(ms) {
    const m = Math.round(ms / 60000)
    if (m < 60) return `${m} phút`
    const h = Math.round(m / 60)
    if (h < 24) return `${h} giờ`
    const d = Math.round(m / 1440)
    if (d < 31) return `${d} ngày`
    const mo = Math.round(d / 30)
    return mo < 12 ? `${mo} tháng` : `${(d / 365).toFixed(1)} năm`
  }

  // ---------- Băm SHA-2 / HMAC ----------
  // Dùng WebCrypto khi có; mở file qua địa chỉ không an toàn (vd. http://192.168…) thì WebCrypto không có,
  // khi đó dùng bản thuần JS (BigInt) bên dưới. Hằng số K/H tính bằng căn bậc 2, 3 nguyên của số nguyên tố.
  const utf8 = (s) => new TextEncoder().encode(s)
  const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  const b64url = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  function iroot(n, k) {
    if (n < 2n) return n
    let x = 1n << BigInt(Math.ceil(n.toString(2).length / Number(k)) + 1)
    for (;;) {
      const y = ((k - 1n) * x + n / x ** (k - 1n)) / k
      if (y >= x) return x
      x = y
    }
  }
  const PRIMES = (() => {
    const p = []
    for (let n = 2; p.length < 80; n++) if (p.every((q) => n % q)) p.push(n)
    return p
  })()
  const SHA_CACHE = {}
  function sha2js(bytes, big) {
    const W = big ? 64n : 32n,
      MASK = (1n << W) - 1n,
      rounds = big ? 80 : 64,
      block = big ? 128 : 64,
      wb = Number(W) / 8
    const C = (SHA_CACHE[W] ||= {
      K: PRIMES.slice(0, rounds).map((p) => iroot(BigInt(p) << (3n * W), 3n) & MASK),
      H: PRIMES.slice(0, 8).map((p) => iroot(BigInt(p) << (2n * W), 2n) & MASK),
    })
    const R = big ? [[28, 34, 39], [14, 18, 41], [1, 8, 7], [19, 61, 6]] : [[2, 13, 22], [6, 11, 25], [7, 18, 3], [17, 19, 10]]
    const rotr = (x, n) => ((x >> BigInt(n)) | (x << (W - BigInt(n)))) & MASK
    const len = bytes.length,
      total = Math.ceil((len + 1 + wb * 2) / block) * block
    const m = new Uint8Array(total)
    m.set(bytes)
    m[len] = 0x80
    let bits = BigInt(len) * 8n
    for (let i = total - 1; bits > 0n; i--, bits >>= 8n) m[i] = Number(bits & 255n)
    const word = (i) => {
      let x = 0n
      for (let j = 0; j < wb; j++) x = (x << 8n) | BigInt(m[i + j])
      return x
    }
    let H = C.H.slice()
    for (let off = 0; off < total; off += block) {
      const w = []
      for (let t = 0; t < 16; t++) w[t] = word(off + t * wb)
      for (let t = 16; t < rounds; t++) {
        const s0 = rotr(w[t - 15], R[2][0]) ^ rotr(w[t - 15], R[2][1]) ^ (w[t - 15] >> BigInt(R[2][2]))
        const s1 = rotr(w[t - 2], R[3][0]) ^ rotr(w[t - 2], R[3][1]) ^ (w[t - 2] >> BigInt(R[3][2]))
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) & MASK
      }
      let [a, b, c, d, e, f, g, h] = H
      for (let t = 0; t < rounds; t++) {
        const S1 = rotr(e, R[1][0]) ^ rotr(e, R[1][1]) ^ rotr(e, R[1][2])
        const t1 = (h + S1 + ((e & f) ^ (~e & MASK & g)) + C.K[t] + w[t]) & MASK
        const S0 = rotr(a, R[0][0]) ^ rotr(a, R[0][1]) ^ rotr(a, R[0][2])
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) & MASK
        ;[h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) & MASK, c, b, a, (t1 + t2) & MASK]
      }
      H = [a, b, c, d, e, f, g, h].map((x, j) => (x + H[j]) & MASK)
    }
    const out = new Uint8Array(8 * wb)
    H.forEach((x, j) => {
      for (let k = wb - 1; k >= 0; k--, x >>= 8n) out[j * wb + k] = Number(x & 255n)
    })
    return out
  }
  const subtle = typeof crypto !== 'undefined' && crypto.subtle
  // alg: 'SHA-256' | 'SHA-512'; data: chuỗi hoặc Uint8Array → Promise<Uint8Array>
  async function sha(alg, data) {
    const bytes = typeof data === 'string' ? utf8(data) : data
    if (subtle) return new Uint8Array(await subtle.digest(alg, bytes))
    return sha2js(bytes, alg === 'SHA-512')
  }
  async function hmac(alg, key, msg) {
    const k = typeof key === 'string' ? utf8(key) : key,
      m = typeof msg === 'string' ? utf8(msg) : msg
    if (subtle) {
      const ck = await subtle.importKey('raw', k, { name: 'HMAC', hash: alg }, false, ['sign'])
      return new Uint8Array(await subtle.sign('HMAC', ck, m))
    }
    const block = alg === 'SHA-512' ? 128 : 64
    let kb = k.length > block ? await sha(alg, k) : k
    const pad = (x) => {
      const p = new Uint8Array(block).fill(x)
      kb.forEach((v, i) => (p[i] ^= v))
      return p
    }
    const cat = (a, b) => {
      const r = new Uint8Array(a.length + b.length)
      r.set(a)
      r.set(b, a.length)
      return r
    }
    return sha(alg, cat(pad(0x5c), await sha(alg, cat(pad(0x36), m))))
  }

  // ---------- Tô màu code ----------
  const KW = new Set(
    ('public private protected internal static async await return if else switch case default new var const let function export import from class interface null true false this foreach for while in is not and or try catch finally throw using namespace get set void int bool string byte short long decimal double Task typeof break continue readonly override abstract where select of as await yield ' +
      'SELECT FROM WHERE UPDATE SET INSERT INTO BEGIN COMMIT ROLLBACK AND OR NOT NULL IS EXISTS IF ELSE CREATE TABLE PROCEDURE TRIGGER VIEW ON ALTER ADD CONSTRAINT FOREIGN KEY REFERENCES PRIMARY CHECK DEFAULT UNIQUE INDEX TRANSACTION ISOLATION LEVEL SERIALIZABLE DELETE INSTEAD OF THROW RAISERROR @import @media :root var color-mix'
    ).split(' '),
  )
  function highlight(code, lang) {
    const re =
      lang === 'sql'
        ? /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\n]|'')*')|\b(\d+(?:\.\d+)?)\b|(@?\b[A-Za-z_][\w]*\b)/g
        : lang === 'css'
          ? /(\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(-?\b\d+(?:\.\d+)?(?:px|%|ms|s|fr|rem|em|dvh|svh|vh|vw)?)\b|(@[\w-]+|:root|\bvar\b|\bcolor-mix\b|--[\w-]+)/g
          : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\$"(?:[^"\\\n]|\\.)*")|\b(\d+(?:\.\d+)?m?)\b|(\b[A-Za-z_]\w*\b)/g
    let out = '',
      last = 0,
      m
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index))
      if (m[1]) out += `<span class="c">${esc(m[1])}</span>`
      else if (m[2]) out += `<span class="s">${esc(m[2])}</span>`
      else if (m[3]) out += `<span class="n">${esc(m[3])}</span>`
      else if (m[4]) out += KW.has(m[4]) || lang === 'css' ? `<span class="k">${esc(m[4])}</span>` : esc(m[4])
      last = re.lastIndex
    }
    return out + esc(code.slice(last))
  }
  function renderCodeBlocks(scope = document) {
    scope.querySelectorAll('script[type="text/x-code"]').forEach((s) => {
      let code = s.textContent.replace(/^\n/, '').replace(/\s+$/, '')
      const indent = Math.min(...code.split('\n').filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length))
      if (indent > 0) code = code.split('\n').map((l) => l.slice(indent)).join('\n')
      const wrap = document.createElement('div')
      const cap = s.dataset.src || s.dataset.cap
      wrap.innerHTML =
        (cap ? `<div class="code-cap"><span>${esc(s.dataset.cap || parseSrc(s.dataset.src).path)}</span>${s.dataset.src ? `<a href="${esc(srcHref(s.dataset.src))}">mở trong VS Code ↗</a>` : ''}</div>` : '') +
        `<pre><code>${highlight(code, s.dataset.lang || 'js')}</code></pre>`
      s.replaceWith(...wrap.childNodes)
    })
  }

  // ---------- Thanh trên ----------
  function renderTop(activeFile) {
    const el = document.getElementById('top')
    if (!el) return
    const o = overall()
    el.className = 'topbar'
    el.innerHTML = `
      <a class="brand" href="index.html"><span class="brand-mark">T</span><span>Học code ToeicMind</span></a>
      <select class="lesson-select" aria-label="Chuyển bài học">
        <option value="index.html">— Chọn bài học —</option>
        ${lessons.map((l) => `<option value="${l.file}" ${l.file === activeFile ? 'selected' : ''}>${l.n}. ${esc(l.title)} ${status(l) === 'done' ? '✓' : ''}</option>`).join('')}
      </select>
      <nav class="topnav">
        <a href="index.html" ${activeFile === 'index.html' ? 'aria-current="page"' : ''}>Lộ trình</a>
        <a href="00-doc-code-cap-toc.html" ${activeFile === '00-doc-code-cap-toc.html' ? 'aria-current="page"' : ''}>Cấp tốc 1–2 ngày</a>
        <a href="13-ban-do-api.html" ${activeFile === '13-ban-do-api.html' ? 'aria-current="page"' : ''}>Bản đồ API</a>
        <a href="03-co-so-du-lieu.html#ban-do-bang">Bản đồ bảng</a>
        <a href="14-on-tap.html" ${activeFile === '14-on-tap.html' ? 'aria-current="page"' : ''}>Ôn tập</a>
      </nav>
      <div class="top-progress" title="Tiến độ toàn khóa"><span class="bar"><i style="width:${o.pct}%"></i></span><span>${o.pct}%</span></div>`
    el.querySelector('select').addEventListener('change', (e) => (location.href = e.target.value))
  }

  // ---------- Trang bài học ----------
  function initLesson() {
    const id = document.body.dataset.lesson
    const lesson = lessonById(id)
    if (!lesson) return
    document.title = `${lesson.n}. ${lesson.title} · Học code ToeicMind`
    renderTop(lesson.file)

    const hero = document.getElementById('hero')
    if (hero) {
      const p = lessonProgress(lesson)
      hero.className = 'lesson-hero'
      hero.innerHTML = `<div class="small" style="opacity:.85;font-weight:700">BÀI ${lesson.n} / ${lessons.length}</div>
        <h1>${esc(lesson.title)}</h1><p>${esc(lesson.desc)}</p>
        <div class="meta"><span class="chip">⏱ khoảng ${lesson.minutes} phút</span><span class="chip">☑ ${lesson.items.length} mục cần xong</span><span class="chip" id="hero-progress">${p.pct}% hoàn thành</span></div>`
    }

    // Nút "Đã hiểu phần này" cuối mỗi phần
    for (const item of lesson.items.filter((i) => i.sec)) {
      const sec = document.getElementById(item.sec)
      if (!sec) continue
      const bar = document.createElement('div')
      bar.className = 'sec-done'
      bar.innerHTML = `<button class="btn" type="button" data-item="${item.id}"></button>`
      sec.appendChild(bar)
      bar.querySelector('button').addEventListener('click', () => setDone(item.id, !state.done[item.id]))
    }

    // Mục lục trái
    const toc = document.getElementById('toc')
    const secs = [...document.querySelectorAll('main section.sec[id]')]
    if (toc) {
      toc.innerHTML = `<h4>Trong bài này</h4><ol>${secs.map((s) => `<li><a href="#${s.id}" data-sec="${s.id}">${esc(s.querySelector('h2')?.textContent || s.id)}</a></li>`).join('')}</ol>`
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) toc.querySelectorAll('a').forEach((a) => (a.dataset.active = String(a.dataset.sec === e.target.id)))
          })
        },
        { rootMargin: '-30% 0px -60% 0px' },
      )
      secs.forEach((s) => io.observe(s))
    }

    // Danh sách kiểm bên phải
    const aside = document.getElementById('aside')
    if (aside) {
      aside.innerHTML = `<div class="check-panel">
          <div class="check-head"><span>☑ Danh sách kiểm</span><span id="ck-count"></span></div>
          <span class="bar"><i id="ck-bar"></i></span>
          <ul class="check-list" id="ck-list"></ul>
        </div>
        <div class="check-panel aside-block">
          <h4>Ghi chú của tôi</h4>
          <textarea class="notes" id="notes" placeholder="Ghi lại chỗ còn chưa rõ, câu hỏi muốn hỏi thầy…"></textarea>
          <div class="small muted">Tự lưu trên trình duyệt này.</div>
        </div>`
      const notes = aside.querySelector('#notes')
      notes.value = state.notes[id] || ''
      let t
      notes.addEventListener('input', () => {
        clearTimeout(t)
        t = setTimeout(() => {
          state.notes[id] = notes.value
          commit()
        }, 400)
      })
    }

    // Quiz + điều hướng cuối trang
    document.querySelectorAll('[data-quiz]').forEach((el) => renderQuiz(el, lesson))
    const nav = document.getElementById('footer-nav')
    if (nav) {
      const i = lessons.indexOf(lesson)
      const prev = lessons[i - 1],
        next = lessons[i + 1]
      nav.className = 'footer-nav'
      nav.innerHTML = `${prev ? `<a class="btn" href="${prev.file}">← ${prev.n}. ${esc(prev.title)}</a>` : '<a class="btn" href="index.html">← Lộ trình</a>'}
        ${next ? `<a class="btn btn-primary" href="${next.file}">${next.n}. ${esc(next.title)} →</a>` : '<a class="btn btn-primary" href="index.html">Về lộ trình →</a>'}`
    }

    function refresh() {
      const p = lessonProgress(lesson)
      const list = document.getElementById('ck-list')
      if (list) {
        list.innerHTML = lesson.items
          .map((it) => {
            const done = !!state.done[it.id]
            const kind = it.kind === 'read' ? '📖' : it.kind === 'quiz' ? '📝' : '🛠'
            return `<li><label class="check-item" data-done="${done}"><input type="checkbox" data-id="${it.id}" ${done ? 'checked' : ''}><span><span class="kind">${kind}</span>${esc(it.t)}${it.sec ? ` <a href="#${it.sec}" title="Tới phần này">↗</a>` : ''}</span></label></li>`
          })
          .join('')
        list.querySelectorAll('input').forEach((cb) => cb.addEventListener('change', () => setDone(cb.dataset.id, cb.checked)))
        document.getElementById('ck-count').textContent = `${p.done}/${p.total}`
        document.getElementById('ck-bar').style.width = p.pct + '%'
      }
      document.querySelectorAll('.sec-done button').forEach((b) => {
        const done = !!state.done[b.dataset.item]
        b.className = done ? 'btn btn-ok' : 'btn btn-primary'
        b.textContent = done ? '✓ Đã hiểu phần này (bấm để bỏ)' : 'Đánh dấu: đã hiểu phần này'
        b.closest('section').dataset.done = String(done)
      })
      toc?.querySelectorAll('a').forEach((a) => {
        const it = lesson.items.find((x) => x.sec === a.dataset.sec)
        a.dataset.done = String(!!(it && state.done[it.id]))
      })
      const hp = document.getElementById('hero-progress')
      if (hp) hp.textContent = `${p.pct}% hoàn thành`
      renderTop(lesson.file)
    }
    listeners.add(refresh)
    refresh()
  }

  // ---------- Quiz ----------
  function shuffle(arr, rng = Math.random) {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  // questions: [{q,o,a,w}]; onFinish(score%) ; key để lưu điểm
  function quizRunner(el, questions, { key, itemId, title } = {}) {
    let answered = 0,
      correct = 0
    const order = questions.map((q) => {
      const idx = shuffle(q.o.map((_, i) => i))
      return { ...q, idx }
    })
    const best = key ? state.quiz[key]?.best : undefined
    el.innerHTML =
      (title ? `<p class="muted">${esc(title)}</p>` : '') +
      (best != null ? `<p class="small muted">Điểm cao nhất đã đạt: <b>${best}%</b></p>` : '') +
      order
        .map(
          (q, qi) => `<div class="quiz-q" data-qi="${qi}"><p>${qi + 1}. ${esc(q.q)}</p><div class="quiz-opts">${q.idx
            .map((oi) => `<button type="button" class="quiz-opt" data-oi="${oi}">${esc(q.o[oi])}</button>`)
            .join('')}</div></div>`,
        )
        .join('') +
      `<div class="quiz-score hidden"></div>`
    el.querySelectorAll('.quiz-q').forEach((box) => {
      const q = order[Number(box.dataset.qi)]
      box.querySelectorAll('.quiz-opt').forEach((btn) =>
        btn.addEventListener('click', () => {
          const oi = Number(btn.dataset.oi)
          const ok = oi === q.a
          box.querySelectorAll('.quiz-opt').forEach((b) => {
            b.disabled = true
            if (Number(b.dataset.oi) === q.a) b.dataset.state = 'right'
          })
          if (!ok) btn.dataset.state = 'wrong'
          box.insertAdjacentHTML('beforeend', `<div class="quiz-why">${ok ? '✅ Đúng.' : '❌ Chưa đúng.'} ${esc(q.w || '')}</div>`)
          answered++
          if (ok) correct++
          if (answered === order.length) finish()
        }),
      )
    })
    function finish() {
      const pct = Math.round((correct * 100) / order.length)
      const pass = pct >= C.passPercent
      if (key) {
        const prev = state.quiz[key] || {}
        state.quiz[key] = { best: Math.max(prev.best || 0, pct), last: pct, at: Date.now() }
        touchDay()
      }
      if (pass && itemId) state.done[itemId] ||= Date.now()
      commit()
      const box = el.querySelector('.quiz-score')
      box.classList.remove('hidden')
      box.innerHTML = `<span>Kết quả: ${correct}/${order.length} câu (${pct}%) ${pass ? '🎉 Đạt — đã tự tích vào danh sách kiểm.' : '— chưa đạt 80%, đọc lại phần giải thích rồi làm lại nhé.'}</span><button class="btn btn-primary" type="button">Làm lại (đảo đáp án)</button>`
      box.querySelector('button').addEventListener('click', () => quizRunner(el, questions, { key, itemId, title }))
    }
  }
  function renderQuiz(el, lesson) {
    if (!lesson.quiz?.length) return
    const qItem = lesson.items.find((i) => i.kind === 'quiz')
    quizRunner(el, lesson.quiz, { key: lesson.id, itemId: qItem?.id, title: `${lesson.quiz.length} câu. Đạt từ ${C.passPercent}% sẽ tự tích mục "Kiểm tra nhanh".` })
  }

  // ---------- Sơ đồ tuần tự từng bước ----------
  const flows = {}
  function renderFlow(el, data) {
    const actors = data.actors
    const n = actors.length
    const col = Object.fromEntries(actors.map((a, i) => [a.id, i]))
    let current = 0,
      mode = 'step'
    el.classList.add('flow')
    el.style.setProperty('--n', n)
    el.innerHTML = `<div class="flow-head"><b>${esc(data.title)}</b><div class="btn-row">
        <button class="btn btn-sm" data-act="prev">◀ Trước</button>
        <button class="btn btn-sm btn-primary" data-act="next">Bước tiếp ▶</button>
        <button class="btn btn-sm" data-act="all">Hiện hết</button>
        <button class="btn btn-sm" data-act="quiz" title="Che nhãn các bước, tự nhớ rồi bấm từng dòng để kiểm tra">🧠 Tự nhớ</button></div></div>
      <div class="flow-stage"><div class="flow-actors">${actors.map((a) => `<div class="actor" data-kind="${a.k || a.id}">${esc(a.name)}${a.sub ? `<small>${esc(a.sub)}</small>` : ''}</div>`).join('')}</div>
      <div class="flow-body">${data.steps
        .map((s, i) => {
          const a = col[s.f],
            b = col[s.t]
          const center = (x) => ((x + 0.5) * 100) / n
          let shape, labelLeft
          if (a === b) {
            shape = `<div class="flow-self" style="left:${center(a)}%;width:${30 / n}%"></div>`
            labelLeft = center(a) + 18 / n
          } else {
            const lo = Math.min(a, b),
              hi = Math.max(a, b)
            shape = `<div class="flow-arrow" data-dir="${b > a ? 'r' : 'l'}" data-ret="${!!s.r}" style="left:${center(lo)}%;width:${((hi - lo) * 100) / n}%"></div>`
            labelLeft = (center(lo) + center(hi)) / 2
          }
          return `<div class="flow-row" data-i="${i}">${shape}<div class="flow-label" style="left:${labelLeft}%"><span class="flow-num">${i + 1}</span>${esc(s.l)}</div></div>`
        })
        .join('')}</div></div>
      <div class="flow-note"></div>`
    const rows = [...el.querySelectorAll('.flow-row')]
    const note = el.querySelector('.flow-note')
    function show() {
      rows.forEach((r, i) => {
        r.hidden = mode === 'step' && i > current
        r.dataset.active = String(i === current)
      })
      const s = data.steps[current]
      const actorName = (id) => actors[col[id]].name
      note.innerHTML = `<b>Bước ${current + 1}/${data.steps.length}:</b> ${esc(actorName(s.f))}${s.f !== s.t ? ' → ' + esc(actorName(s.t)) : ''} — ${s.n || esc(s.l)}${s.s?.length ? `<div class="where">${s.s.map((x) => srcLink(x)).join('')}</div>` : ''}`
      el.querySelector('[data-act=prev]').disabled = current === 0
      el.querySelector('[data-act=next]').disabled = current === data.steps.length - 1
    }
    rows.forEach((r) =>
      r.addEventListener('click', () => {
        current = Number(r.dataset.i)
        r.dataset.shown = 'true'
        show()
      }),
    )
    el.querySelector('[data-act=prev]').onclick = () => {
      current = Math.max(0, current - 1)
      show()
    }
    el.querySelector('[data-act=next]').onclick = () => {
      current = Math.min(data.steps.length - 1, current + 1)
      rows[current].dataset.shown = 'true'
      show()
    }
    el.querySelector('[data-act=all]').onclick = () => {
      mode = mode === 'all' ? 'step' : 'all'
      el.dataset.quiz = 'false'
      show()
    }
    el.querySelector('[data-act=quiz]').onclick = () => {
      const on = el.dataset.quiz !== 'true'
      el.dataset.quiz = String(on)
      mode = 'all'
      rows.forEach((r) => (r.dataset.shown = 'false'))
      note.innerHTML = on ? '<b>Chế độ tự nhớ:</b> nhãn các bước đã bị che. Tự nói to bước tiếp theo, rồi bấm vào dòng đó để kiểm tra.' : ''
      if (!on) show()
    }
    show()
  }

  // ---------- Các widget nhỏ ----------
  function initWidgets(scope = document) {
    renderCodeBlocks(scope)
    scope.querySelectorAll('a.src[data-src]').forEach((a) => {
      const { path, line } = parseSrc(a.dataset.src)
      a.href = srcHref(a.dataset.src)
      a.title = `Mở trong VS Code: ${path}${line ? ' (dòng ' + line + ')' : ''}`
      if (!a.textContent.trim()) a.textContent = `${path.split('/').pop()}${line ? ':' + line : ''}`
    })
    scope.querySelectorAll('.reveal').forEach((r) => {
      r.title = 'Bấm để xem'
      r.addEventListener('click', () => (r.dataset.open = r.dataset.open === 'true' ? 'false' : 'true'))
    })
    scope.querySelectorAll('.tabs').forEach((t) => {
      const btns = [...t.querySelectorAll(':scope > .tab-list > button')]
      const panels = [...t.querySelectorAll(':scope > .tab-panel')]
      const pick = (i) => {
        btns.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)))
        panels.forEach((p, j) => (p.hidden = i !== j))
      }
      btns.forEach((b, i) => b.addEventListener('click', () => pick(i)))
      pick(0)
    })
    scope.querySelectorAll('[data-flow]').forEach((el) => {
      const data = flows[el.dataset.flow]
      if (data) renderFlow(el, data)
      else el.textContent = 'Thiếu dữ liệu sơ đồ: ' + el.dataset.flow
    })
  }

  // ---------- Xuất / nhập tiến độ ----------
  function exportProgress() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `tien-do-hoc-code-${isoDay()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  function importProgress(file) {
    return file.text().then((text) => {
      const data = JSON.parse(text)
      if (!data || typeof data !== 'object' || !data.done) throw new Error('File không đúng định dạng tiến độ.')
      state = data
      for (const k of ['done', 'quiz', 'notes', 'cards', 'settings', 'games']) state[k] ||= {}
      state.days ||= []
      commit()
    })
  }
  function resetProgress() {
    state = { done: {}, quiz: {}, notes: {}, cards: {}, settings: state.settings, games: {}, days: [] }
    commit()
  }

  window.TM = {
    C, esc, isoDay, DAY, flows, shuffle,
    get state() {
      return state
    },
    commit, onChange: (fn) => listeners.add(fn), touchDay,
    root, srcHref, srcLink, parseSrc,
    lessonById, lessonProgress, overall, status, setDone,
    isDone: (id) => !!state.done[id],
    streaks, sm: { SM, next: smNext, check: smCheck, easy: smEasy, known: smKnown, review: smReview, roundEven }, humanDelay,
    crypto: { sha, hmac, hex, b64url, utf8, sha2js },
    highlight, renderTop, quizRunner, renderFlow, initWidgets,
    exportProgress, importProgress, resetProgress,
    ready: [],
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (document.body.dataset.lesson) initLesson()
    initWidgets()
    TM.ready.forEach((fn) => {
      try {
        fn()
      } catch (e) {
        console.error(e)
      }
    })
  })
})()
