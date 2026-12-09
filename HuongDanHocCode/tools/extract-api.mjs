// Trích endpoint từ Controllers + tìm hàm FE/Admin gọi tới + màn hình dùng hàm đó.
import fs from 'node:fs'
import path from 'node:path'

const root = process.argv[2]
const out = process.argv[3]
const ctrlDir = path.join(root, 'ToeicMind/Controllers')

function walk(dir, exts, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, exts, acc)
    else if (exts.some((x) => e.name.endsWith(x))) acc.push(p)
  }
  return acc
}

const norm = (p) =>
  ('/' + p.replace(/\$\{qs\(.*$/, '').replace(/\$\{[^}]*\}/g, '{}'))
    .replace(/\/+/g, '/')
    .replace(/\{[^}]+\}/g, '{}')
    .replace(/\$\{[^}]+\}/g, '{}')
    .replace(/\?.*$/, '')
    .replace(/\/$/, '')
    .toLowerCase()

const endpoints = []
for (const file of fs.readdirSync(ctrlDir).filter((f) => f.endsWith('Controller.cs'))) {
  const src = fs.readFileSync(path.join(ctrlDir, file), 'utf8')
  const ctrlName = file.replace('Controller.cs', '').toLowerCase()
  const lines = src.split(/\r?\n/)
  const classIdx = lines.findIndex((l) => /\bclass\s+\w+Controller\b/.test(l))
  const head = lines.slice(0, classIdx + 1).join('\n')
  const baseRoute = (head.match(/\[Route\("([^"]+)"\)\]/) || [])[1] || ''
  const classAuth = /\[Authorize\(Roles\s*=\s*"ADMIN"\)\]/.test(head)
    ? 'ADMIN'
    : /\[AllowAnonymous\]/.test(head)
      ? 'Công khai'
      : /\[Authorize\]/.test(head)
        ? 'Đăng nhập'
        : 'Công khai'
  const classComment = lines
    .slice(0, classIdx)
    .filter((l) => l.trim().startsWith('//'))
    .map((l) => l.trim().replace(/^\/\/\s?/, ''))
    .join(' ')
  // Dò từng attribute HTTP
  for (let i = classIdx + 1; i < lines.length; i++) {
    const m = lines[i].match(/[\[,]\s*Http(Get|Post|Put|Delete|Patch)\b(?:\("([^"]*)"[^)]*\))?/)
    if (!m || !lines[i].trim().startsWith('[')) continue
    const verb = m[1].toUpperCase()
    const sub = m[2] || ''
    // comment phía trên (bỏ qua các attribute khác)
    const comments = []
    let auth = classAuth
    if (/AllowAnonymous/.test(lines[i])) auth = 'Công khai'
    for (let k = i - 1; k > classIdx; k--) {
      const t = lines[k].trim()
      if (t.startsWith('//')) comments.unshift(t.replace(/^\/\/\s?/, ''))
      else if (t.startsWith('[')) {
        if (/AllowAnonymous/.test(t)) auth = 'Công khai'
        if (/Authorize\(Roles\s*=\s*"ADMIN"\)/.test(t)) auth = 'ADMIN'
        else if (/\[Authorize\]/.test(t) && auth === 'Công khai') auth = 'Đăng nhập'
        continue
      } else if (t === '' || t === '}' || t.endsWith(';') || t.endsWith('}')) break
      else break
    }
    // attribute nằm dưới (AllowAnonymous sau Http...)
    let j = i + 1
    while (j < lines.length && lines[j].trim().startsWith('[')) {
      // attribute trải nhiều dòng: "[" ... "]"
      const multi = !lines[j].includes(']')
      do {
        if (/AllowAnonymous/.test(lines[j])) auth = 'Công khai'
        if (/Authorize\(Roles\s*=\s*"ADMIN"\)/.test(lines[j])) auth = 'ADMIN'
        j++
      } while (multi && j < lines.length && !lines[j - 1].trim().startsWith(']'))
    }
    // khai báo method + thân (tối đa 25 dòng)
    const sig = lines[j] || ''
    const methodName = (sig.match(/\s(\w+)\s*\(/) || [])[1] || '?'
    const bodyLines = [lines[j]]
    for (let k = j + 1; k < lines.length; k++) {
      const t = lines[k].trim()
      if (t === '' || (t.startsWith('[') && !/\]\s*\w/.test(t)) || t.startsWith('//') || /^(public|private)\s/.test(t)) break
      bodyLines.push(lines[k])
    }
    const body = bodyLines.join('\n')
    const svcCalls = [...new Set([...body.matchAll(/_(\w+)\.(\w+Async)\b/g)].map((x) => `${x[1]}.${x[2]}`))]
    const route = sub.startsWith('~/') ? sub.slice(2) : `${baseRoute}${sub ? '/' + sub : ''}`
    endpoints.push({
      verb,
      route: '/' + route.replace(/^\//, '').replace('[controller]', ctrlName),
      key: verb + ' ' + norm(route.replace(/^\/?api\//, '').replace('[controller]', ctrlName)),
      controller: file.replace('.cs', ''),
      action: methodName,
      auth,
      note: comments.join(' '),
      classNote: classComment,
      services: svcCalls.slice(0, 3),
      line: j + 1,
    })
  }
}

// ---- FE / Admin callers
const callers = {}
const verbOf = { get: 'GET', post: 'POST', put: 'PUT', del: 'DELETE', delete: 'DELETE', patch: 'PATCH' }
const fnVerb = { getJson: 'GET', postJson: 'POST', putJson: 'PUT', deleteJson: 'DELETE', uploadMultipart: 'POST' }

function scanApp(app) {
  const files = walk(path.join(root, app, 'src'), ['.js', '.jsx'])
  const exportsByFile = {}
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8')
    const rel = path.relative(root, f).replace(/\\/g, '/')
    const re =
      /\b(?:api\.(get|post|put|del|delete|patch)|(getJson|postJson|putJson|deleteJson|uploadMultipart)|request|fetchJson|requestJson)\(\s*(`[^`]*`|'[^']*'|"[^"]*")/g
    let m
    while ((m = re.exec(src))) {
      let verb = m[1] ? verbOf[m[1]] : m[2] ? fnVerb[m[2]] : null
      let p = m[3].slice(1, -1)
      if (!p.startsWith('/')) continue
      if (!verb) {
        // request('/x', { method: 'POST' })
        const tail = src.slice(m.index, m.index + 200)
        verb = ((tail.match(/method:\s*'(\w+)'/) || [])[1] || 'GET').toUpperCase()
      }
      // tên hàm chứa lời gọi
      const before = src.slice(0, m.index)
      const fnMatch = [
        ...before.matchAll(/export\s+(?:async\s+)?(?:function\s+(\w+)|const\s+(\w+)\s*=)/g),
      ].pop()
      const fn = fnMatch ? fnMatch[1] || fnMatch[2] : '?'
      const key = verb + ' ' + norm(p)
      ;(callers[key] ||= []).push({ app, file: rel, fn })
      ;(exportsByFile[rel] ||= new Set()).add(fn)
    }
  }
  // màn hình dùng hàm
  const usage = {}
  for (const [file, fns] of Object.entries(exportsByFile)) {
    for (const fn of fns) {
      for (const f of files) {
        const rel = path.relative(root, f).replace(/\\/g, '/')
        if (rel === file) continue
        const src = fs.readFileSync(f, 'utf8')
        // chỉ tính file thật sự import hàm từ đúng file service (tránh khớp nhầm chữ như icon "refresh")
        const base = file.split('/').pop().replace(/\.jsx?$/, '')
        const imp = new RegExp(`import\\s*\\{[^}]*\\b${fn}\\b[^}]*\\}\\s*from\\s*['"][^'"]*/${base}(?:\\.jsx?)?['"]`)
        if (imp.test(src)) (usage[file + '#' + fn] ||= []).push(rel.split('/').pop())
      }
    }
  }
  return usage
}
const usageFE = scanApp('ToeicMindFE')
const usageAdmin = scanApp('ToeicMindAdmin')
const usage = { ...usageFE, ...usageAdmin }

for (const e of endpoints) {
  const c = callers[e.key] || []
  e.callers = c.map((x) => ({
    app: x.app === 'ToeicMindFE' ? 'FE' : 'Admin',
    file: x.file,
    fn: x.fn,
    usedIn: [...new Set(usage[x.file + '#' + x.fn] || [])].slice(0, 5),
  }))
}
const unmatched = Object.keys(callers).filter((k) => !endpoints.some((e) => e.key === k))
fs.writeFileSync(out, JSON.stringify(endpoints, null, 1))
console.log('endpoints', endpoints.length, 'no caller', endpoints.filter((e) => !e.callers.length).length)
console.log('no-caller list:', endpoints.filter((e) => !e.callers.length).map((e) => e.key).join('\n  '))
console.log('caller paths not matched:', unmatched.join('\n  '))
