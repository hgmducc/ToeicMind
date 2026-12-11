// Kiểm số dòng của trang "Đọc code cấp tốc" sau khi code thay đổi.
// Chạy từ thư mục gốc dự án:  node HuongDanHocCode/tools/check-cap-toc.mjs
// - Mỗi bước có f: dòng được trỏ tới phải chứa chữ f. Nếu lệch, in ra dòng mới tìm thấy chữ đó.
// - Mọi link khác (bản đồ 1 trang, khuôn mẫu trong HTML): file phải tồn tại, dòng phải có thật.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const guide = resolve(here, '..')
const root = resolve(process.argv[2] || join(guide, '..'))

const sandbox = { window: {}, TM: { ready: [] } }
vm.runInNewContext(readFileSync(join(guide, 'assets/cap-toc.js'), 'utf8'), sandbox)
const { stations, flows } = sandbox.window.FAST

const cache = new Map()
const linesOf = (path) => {
  if (!cache.has(path)) cache.set(path, existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8').split(/\r?\n/) : null)
  return cache.get(path)
}
const parse = (spec) => {
  const m = String(spec).match(/^(.*?)(?::(\d+))?$/)
  return { path: m[1], line: m[2] ? Number(m[2]) : null }
}

let bad = 0,
  checked = 0
function check(spec, find, where) {
  checked++
  const { path, line } = parse(spec)
  const lines = linesOf(path)
  if (!lines) {
    bad++
    return console.log(`✗ ${where}: không có file ${path}`)
  }
  if (line && line > lines.length) {
    bad++
    return console.log(`✗ ${where}: ${path} chỉ có ${lines.length} dòng, link trỏ tới dòng ${line}`)
  }
  if (find && line && !lines[line - 1].includes(find)) {
    bad++
    const at = lines.map((l, i) => (l.includes(find) ? i + 1 : 0)).filter(Boolean)
    console.log(`✗ ${where}: ${path}:${line} không chứa "${find}"${at.length ? ` → thấy ở dòng ${at.join(', ')}` : ' (không còn trong file)'}`)
  }
}

for (const st of stations) st.steps.forEach((s, i) => s.s && check(s.s, s.f, `${st.n} bước ${i + 1}`))
for (const f of flows) {
  check(f.ui[0], null, `Bản đồ "${f.n}"`)
  f.be.forEach(([s]) => check(s, null, `Bản đồ "${f.n}"`))
}
const html = readFileSync(join(guide, '00-doc-code-cap-toc.html'), 'utf8')
for (const m of html.matchAll(/data-src="([^"]+)"/g)) check(m[1], null, 'HTML')

console.log(bad ? `\n${bad}/${checked} link cần sửa.` : `Tất cả ${checked} link khớp với code.`)
process.exit(bad ? 1 : 0)
