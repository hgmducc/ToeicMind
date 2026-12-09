// Giữ quy ước CSS (xem src/styles/README.md): màu chỉ khai báo trong token, mọi file được nạp, phần
// dùng chung đồng bộ với ToeicMindFE.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const styles = path.join(root, 'src/styles')
const cssFiles = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory()
        ? cssFiles(path.join(dir, e.name))
        : e.name.endsWith('.css')
          ? [path.join(dir, e.name)]
          : [],
    )
const rel = (file) => path.relative(styles, file).replaceAll(path.sep, '/')
// File nạp riêng trong component (không qua index.css).
const LOADED_ELSEWHERE = ['exam-preview.css']

test('mã màu (hex, rgb) chỉ nằm trong shared/00-tokens.css', () => {
  for (const file of cssFiles(styles)) {
    if (rel(file) === 'shared/00-tokens.css') continue
    const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(
      css,
      /#[0-9a-f]{3,8}\b|rgba?\(/i,
      `${rel(file)}: dùng token var(--color-…) thay cho mã màu`,
    )
  }
})

test('index.css nạp đúng mọi file CSS, không thiếu, không thừa', () => {
  const imported = [
    ...fs
      .readFileSync(path.join(root, 'src/index.css'), 'utf8')
      .matchAll(/@import '\.\/styles\/([^']+)'/g),
  ].map((m) => m[1])
  for (const file of imported) {
    assert.ok(fs.existsSync(path.join(styles, file)), `index.css nạp file không tồn tại: ${file}`)
  }
  const orphans = cssFiles(styles)
    .map(rel)
    .filter((file) => !imported.includes(file) && !LOADED_ELSEWHERE.includes(file))
  assert.deepEqual(orphans, [], 'file CSS chưa được nạp trong index.css')
})

test('thư mục styles/shared giống hệt ở ToeicMindFE (khi có trong cùng monorepo)', (t) => {
  const twin = path.resolve(root, '../ToeicMindFE/src/styles/shared')
  if (!fs.existsSync(twin)) return t.skip('không thấy ToeicMindFE cạnh dự án')
  const mine = cssFiles(path.join(styles, 'shared'))
    .map((f) => path.basename(f))
    .sort()
  assert.deepEqual(
    cssFiles(twin)
      .map((f) => path.basename(f))
      .sort(),
    mine,
    'danh sách file shared khác nhau',
  )
  for (const name of mine) {
    assert.equal(
      fs.readFileSync(path.join(twin, name), 'utf8'),
      fs.readFileSync(path.join(styles, 'shared', name), 'utf8'),
      `shared/${name} khác giữa hai ứng dụng: sửa một bên thì chép sang bên kia`,
    )
  }
})
