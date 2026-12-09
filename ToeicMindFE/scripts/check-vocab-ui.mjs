// Kiểm thử giao diện học từ vựng bằng Chromium thật + backend GIẢ (mock-learner-api.mjs).
// Kiểm: trang chủ chỉ có tiến độ theo bộ/đề; lượt học bắt buộc phân loại từ mới bằng thẻ lật; hệ
// thống xếp Khó (3 câu) / Vừa (2 câu) / Dễ (bỏ qua);
// từ Dễ thành lượt kiểm tra lại ở lần học tới (1 câu), sai thì đánh giá lại bằng 2 câu; grade gửi
// /review khớp nhãn; Xem từ; tùy chọn học; 320px.
import assert from 'node:assert/strict'
import { WEB, launch, login } from './ui-harness.mjs'
import { LABEL_TO_GRADE, byLemma, playSession } from './vocab-driver.mjs'

const h = await launch()
const { page, problems, state } = h

// Đọc bảng độ quen thuộc ở màn kết quả: { lemma, route, label, chips }.
async function summaryRows() {
  const rows = page.locator('.vq-summary table').first().locator('tbody tr')
  const list = []
  for (let i = 0; i < (await rows.count()); i++) {
    const cells = rows.nth(i).locator('td')
    list.push({
      lemma: (await cells.nth(0).locator('b').innerText()).trim(),
      route: (await cells.nth(1).innerText()).trim(),
      label: (await cells.nth(2).locator('.pill').innerText()).trim(),
      chips: (await cells.nth(3).locator('.pill').allInnerTexts()).map((t) => t.trim()),
    })
  }
  return list
}
const reviewsOf = (id, from = 0) => state.reviews.slice(from).filter((r) => r.vocabId === id)

try {
  await login(page)

  // Trang chủ: không còn thống kê gộp; tiến độ theo bộ và theo đề.
  await page.getByRole('link', { name: 'Từ vựng' }).first().click()
  await page.locator('.vh-exam').first().waitFor()
  assert.equal(
    await page.getByText('Từ đến hạn ôn', { exact: true }).count(),
    0,
    'không còn ô thống kê gộp',
  )
  assert.equal(
    await page.locator('.stat-grid, .vh-set').count(),
    0,
    'không còn thẻ tiến độ chung của bộ',
  )
  assert.match(await page.locator('.vh-exam').first().innerText(), /đã học/)

  // Lượt 1 (Thông minh, 10 từ): 4 từ đến hạn + 1 từ chờ kiểm tra + 5 từ mới.
  await page.locator('.vh-exam').first().getByRole('link', { name: 'Học' }).click()
  await page.locator('.sort-actions').waitFor()
  assert.match(await page.locator('.lc-stepper li[data-state=current]').innerText(), /Phân loại/)
  const plan1 = ['unknown', 'known', 'known', 'unknown', 'known-slow']
  const first = await playSession(page, {
    sort: (_lemma, i) => plan1[i],
    wrongWhen: (q) => q.kind !== 'CHECK' && q.kind !== 'GROUP' && q.asked % 4 === 3,
  })
  await page.locator('.vq-summary').waitFor()
  await page.waitForFunction(() => !document.body.innerText.includes('Đang lưu…'))
  assert.equal(first.sorted.length, 5, 'phân loại đủ 5 từ mới')
  const easy1 = first.sorted
    .filter((d) => d.choice === 'known')
    .map((d) => byLemma.get(d.lemma).vocabId)
  const hard1 = first.sorted.filter((d) => d.choice === 'unknown').map((d) => d.lemma)
  const medium1 = first.sorted.filter((d) => d.choice === 'known-slow').map((d) => d.lemma)

  const rows1 = await summaryRows()
  assert.equal(
    rows1.length,
    8,
    `4 ôn + 1 kiểm tra + 3 từ mới không Dễ: ${rows1.map((r) => r.lemma)}`,
  )
  for (const row of rows1) {
    assert.equal(
      new Set(row.chips).size,
      row.chips.length,
      `${row.lemma}: các dạng phải khác nhau (${row.chips})`,
    )
    assert.ok(row.label in LABEL_TO_GRADE, row.label)
    if (hard1.includes(row.lemma)) {
      assert.match(row.route, /Phân loại: Khó/)
      assert.equal(row.chips.length, 3, `${row.lemma} (Khó)`)
    } else if (medium1.includes(row.lemma)) {
      assert.match(row.route, /Phân loại: Vừa/)
      assert.equal(row.chips.length, 2, `${row.lemma} (Vừa)`)
    } else if (byLemma.get(row.lemma).vocabId === 7) {
      assert.match(row.route, /Kiểm tra lại: đạt/)
      assert.equal(row.chips.length, 1)
    } else {
      assert.match(row.route, /Ôn tập/)
      assert.ok(
        row.chips.length >= 2 && row.chips.length <= 3,
        `${row.lemma}: ${row.chips.length} câu`,
      )
    }
    const sent = reviewsOf(byLemma.get(row.lemma).vocabId)
    assert.equal(sent.length, 1, `${row.lemma} được báo đúng một lần`)
    assert.equal(sent[0].grade, LABEL_TO_GRADE[row.label], `grade của ${row.lemma}`)
  }
  assert.ok(reviewsOf(7)[0].check, 'từ chờ kiểm tra được chấm như lượt kiểm tra')
  // Từ Dễ: không có câu hỏi, gửi kind EASY, hiện trong danh sách chờ kiểm tra lại.
  assert.equal(easy1.length, 2)
  for (const id of easy1) {
    assert.deepEqual(
      reviewsOf(id).map((r) => r.kind),
      ['EASY'],
    )
    assert.ok(!first.kinds.some((q) => q.word === id), 'từ Dễ không vào bước luyện tập')
  }
  assert.match(await page.locator('.vq-easy').innerText(), /kiểm tra lại ở 2 lần học tới \(2\)/)
  console.log(
    'lượt 1 ✓ câu hỏi:',
    first.asked,
    '· Khó:',
    hard1.join(', '),
    '· Vừa:',
    medium1.join(', '),
    '· Dễ:',
    easy1.join(', '),
  )

  // Lượt 2 ("Học tiếp"): 2 từ Dễ thành lượt kiểm tra lại (1 câu, không dùng thẻ tự chấm /
  // đúng-sai). Cố ý sai 1 từ → đánh giá lại bằng 2 câu.
  const before = state.reviews.length
  await page.getByRole('button', { name: 'Học tiếp' }).click()
  const [failId, passId] = easy1
  let failedOnce = false
  const second = await playSession(page, {
    sort: () => 'unknown',
    wrongWhen: (q) => {
      if (q.word === failId && !failedOnce) {
        failedOnce = true
        return true
      }
      return false
    },
  })
  await page.locator('.vq-summary').waitFor()
  await page.waitForFunction(() => !document.body.innerText.includes('Đang lưu…'))
  const checkQs = (id) => second.kinds.filter((q) => q.word === id)
  assert.equal(checkQs(passId).length, 1, 'từ Dễ đạt: đúng 1 câu kiểm tra')
  assert.ok(
    checkQs(passId).every((q) => q.kind === 'CHECK' && !['flash', 'tf', 'match'].includes(q.mode)),
  )
  assert.equal(checkQs(failId).length, 3, 'kiểm tra sai → thêm 2 câu đánh giá lại')
  assert.equal(
    new Set(checkQs(failId).map((q) => q.mode)).size,
    3,
    'câu đánh giá lại khác dạng câu kiểm tra',
  )
  const rows2 = await summaryRows()
  const failRow = rows2.find((r) => byLemma.get(r.lemma).vocabId === failId)
  assert.match(failRow.route, /đánh giá lại/)
  assert.deepEqual(
    reviewsOf(failId, before).map((r) => [r.grade, r.check]),
    [
      [0, true],
      [LABEL_TO_GRADE[failRow.label], false],
    ],
    'sai kiểm tra → về đầu chu kỳ rồi lưu điểm đánh giá lại',
  )
  assert.match(
    rows2.find((r) => byLemma.get(r.lemma).vocabId === passId).route,
    /Kiểm tra lại: đạt/,
  )
  assert.equal(state.progress.get(passId).pendingChecks, 1, 'còn 1 lượt kiểm tra sau 1 ngày')
  assert.equal(state.progress.get(failId).pendingChecks, 0)
  console.log('lượt 2 ✓ câu hỏi:', second.asked, '· kiểm tra lại: 1 đạt, 1 sai → đánh giá lại')

  // Xem từ: thẻ lật + danh sách thuật ngữ, có câu ví dụ, nhãn chờ kiểm tra.
  await page.locator('.vq-summary').getByRole('link', { name: 'Xem từ' }).click()
  await page.locator('.fc').waitFor()
  assert.match(await page.locator('.wv-nav b').innerText(), /^1 \/ \d+$/)
  await page.keyboard.press('Space')
  await page.locator('.fc[data-flipped=true]').waitFor()
  await page.keyboard.press('ArrowRight')
  assert.match(await page.locator('.wv-nav b').innerText(), /^2 \//)
  assert.ok((await page.locator('.term').count()) > 10)
  assert.ok((await page.locator('.term-example').count()) > 0, 'có câu ví dụ trong danh sách')
  assert.ok((await page.getByText('Chờ kiểm tra').count()) >= 1)
  assert.equal(await page.locator('.term img').count(), 0, 'không có ảnh')

  // Bộ từ riêng: lưu từ từ "Xem từ" vào bộ tự tạo → mở bộ → Xem từ / Học chỉ trong bộ đó → đổi tên,
  // xóa bộ.
  await page
    .locator('.term', { hasText: 'invoice' })
    .getByRole('button', { name: /Lưu invoice/ })
    .click()
  await page.locator('dialog').getByLabel('Hoặc tạo bộ mới').fill('Bộ thử')
  await page.locator('dialog').getByRole('button', { name: 'Tạo và lưu' }).click()
  await page.getByText('Đã lưu “invoice” vào bộ “Bộ thử”.').waitFor()
  await page
    .locator('.term', { hasText: 'budget' })
    .getByRole('button', { name: /Lưu budget/ })
    .click()
  await page.locator('dialog').getByRole('button', { name: 'Lưu vào bộ này' }).click()
  await page.getByText('Đã lưu “budget” vào bộ “Bộ thử”.').waitFor()
  await page
    .locator('.term', { hasText: 'budget' })
    .getByRole('button', { name: /Lưu budget/ })
    .click()
  await page.locator('dialog').getByRole('button', { name: 'Lưu vào bộ này' }).click()
  await page.getByText('“budget” đã có trong bộ “Bộ thử”.').waitFor()
  await page.goto(`${WEB}/vocab/mine`)
  const card = page.locator('.set-card', { hasText: 'Bộ thử' })
  await card.getByText('2 từ').waitFor()
  await card.getByRole('link', { name: 'Xem từ' }).click()
  await page.waitForURL(/userSetId=/)
  await page.locator('.term').first().waitFor()
  assert.deepEqual(
    (await page.locator('.term .word-lemma').allInnerTexts()).sort(),
    ['budget', 'invoice'],
    'Xem từ chỉ hiện từ trong bộ',
  )
  await page.getByRole('link', { name: 'Học', exact: true }).click()
  // Hai từ đều đã học, chưa đến hạn → không có gì để học theo lịch; luyện tự do vẫn giới hạn trong
  // bộ.
  await page.getByRole('link', { name: 'Luyện tự do phạm vi này' }).click()
  await page.locator('.lc-card').first().waitFor()
  assert.match(page.url(), /userSetId=.*src=PRACTICE|src=PRACTICE.*userSetId=/)
  await page.goto(`${WEB}/vocab/mine`)
  await page
    .locator('.set-card', { hasText: 'Bộ thử' })
    .getByRole('link', { name: 'Mở bộ' })
    .click()
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  await page.locator('dialog').getByLabel('Tên bộ từ').fill('Bộ thử 2')
  await page.locator('dialog').getByRole('button', { name: 'Lưu tên' }).click()
  await page.getByRole('heading', { name: /Bộ thử 2/ }).waitFor()
  await page.getByRole('button', { name: 'Xóa bộ' }).click()
  await page.locator('dialog').getByRole('button', { name: 'Xóa bộ' }).click()
  await page.waitForURL(`${WEB}/vocab/mine`)
  assert.equal(state.sets.length, 0)
  assert.ok(!state.mine.some((m) => m.word === 'invoice'), 'xóa bộ xóa cả từ trong bộ')
  console.log('bộ từ riêng ✓ lưu vào bộ, chống trùng trong bộ, Xem từ/Học theo bộ, đổi tên, xóa')

  // Tùy chọn học: phân loại khóa bật, không tắt dưới 2 dạng, đổi số từ mở lượt mới.
  await page.goto(`${WEB}/vocab/play?src=PRACTICE`)
  await page.getByRole('button', { name: 'Tùy chọn học' }).click()
  const dialog = page.locator('dialog.dialog')
  await dialog.getByText('Phân loại bằng thẻ lật').waitFor()
  const switches = dialog.locator('.ls-steps [role=switch]')
  assert.equal(await switches.count(), 7)
  for (let i = 0; i < 5; i++) {
    await dialog.locator('.ls-steps [role=switch][aria-checked=true]').first().click()
  }
  assert.equal(await dialog.locator('.ls-steps [role=switch][aria-checked=true]').count(), 2)
  assert.equal(
    await dialog.locator('.ls-steps [role=switch][aria-checked=true]:disabled').count(),
    2,
    'không tắt dưới 2 dạng',
  )
  await dialog.getByRole('button', { name: '5 từ' }).click()
  await dialog.getByRole('button', { name: 'Xong' }).click()
  await page.waitForURL(/n=5/)
  assert.match(decodeURIComponent(page.url()), /modes=[a-z]+,[a-z]+&/)

  // Trang cũ /vocab/learn mở thẳng lượt học, giữ phạm vi.
  await page.goto(`${WEB}/vocab/learn?examSetId=1`)
  await page.waitForURL(/\/vocab\/play\?examSetId=1/)

  // Màn hình hẹp 320px: không tràn ngang.
  await page.setViewportSize({ width: 320, height: 640 })
  for (const url of ['/vocab', '/vocab/words', '/vocab/mine', '/vocab/play?src=NEW&n=5']) {
    await page.goto(`${WEB}${url}`)
    await page.locator('.learner-main').waitFor()
    await page.waitForTimeout(300)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      `${url} tràn ngang ở 320px`,
    )
  }

  assert.deepEqual(problems, [], problems.join('\n'))
  console.log('check-vocab-ui: ĐẠT (backend giả, Chromium thật)')
} catch (error) {
  console.error(error)
  await page.screenshot({ path: 'scripts/.last-failure.png', fullPage: true }).catch(() => {})
  process.exitCode = 1
} finally {
  await h.close()
}
