// Small screens: a light version of Atara POS's sale screen, in the app's own Arabic words. Money is in piasters and weight in grams, as in the app.
const PRODUCTS = [
  { code: 1, name: 'كمون حصى', price: 28000 },
  { code: 3, name: 'كزبرة ناشفة مطحونة', price: 14000 },
  { code: 5, name: 'فلفل أسود مطحون', price: 52000 },
  { code: 34, name: 'بن محوج', price: 48000 },
  { code: 51, name: 'أرز أبيض عريض', price: 3400 },
  { code: 84, name: 'سوداني محمص', price: 15000 }
]
const AMOUNTS = [['7', 500], ['8', 1000], ['9', 2000]]
const WEIGHTS = [['4', 250, 'ربع كيلو'], ['5', 500, 'نص كيلو'], ['6', 1000, 'كيلو']]
const NOTES = [20000, 10000, 5000, 2000, 1000, 500]

const gramsFor = (product, amount) => Math.round((amount * 1000) / product.price)
const totalFor = (product, grams) => Math.round((grams * product.price) / 1000)
const suggest = (total) => [...new Set(NOTES.map((note) => Math.ceil(total / note) * note))].sort((a, b) => a - b).slice(0, 3)
const pounds = (piasters) => (piasters / 100).toFixed(piasters % 100 ? 2 : 0)
const weight = (grams) => (grams >= 1000 ? `${grams / 1000} كيلو` : `${grams} جرام`)

const root = document.querySelector('#pos')
let selected = PRODUCTS[2]
let bill = [{ product: PRODUCTS[0], grams: 250, total: 7000 }]
let paid = null

const key = (label) => `<kbd class="absolute top-2 left-2 hidden size-6 items-center justify-center rounded-md border border-current/30 font-sans text-xs font-medium opacity-70 sm:flex md:hidden lg:flex">${label}</kbd>`
const choice = (attributes, digit, title, note, tone) => `
  <button type="button" ${attributes} dir="rtl" class="relative flex min-h-20 flex-col items-center justify-center rounded-[10px] border px-2 transition duration-200 ease-apple active:scale-[0.97] ${tone}">
    ${key(digit)}<span class="text-lg font-bold">${title}</span><span class="text-sm text-[#56616b]">${note}</span>
  </button>`

function render() {
  const focused = document.activeElement?.dataset?.id
  const total = bill.reduce((sum, line) => sum + line.total, 0)
  const plain = 'border-[#cfccc2] bg-[#fdfcfa] hover:border-[#0f766e]'
  root.innerHTML = `
    <div class="grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div class="p-4 sm:p-6">
        <div class="grid grid-cols-2 gap-2 lg:grid-cols-3">
          ${PRODUCTS.map((product) => `
            <button type="button" data-id="p${product.code}" data-product="${product.code}" aria-pressed="${product === selected}"
              class="min-h-14 rounded-[10px] border px-3 py-2 text-start transition duration-200 ease-apple active:scale-[0.97] ${product === selected ? 'border-[#0f766e] bg-[#0f766e] text-[#fdfcfa]' : plain}">
              <span class="block text-[15px] leading-tight font-semibold">${product.name}</span>
              <span class="text-[13px] opacity-80">${pounds(product.price)} ج.م للكيلو</span>
            </button>`).join('')}
        </div>
        <p class="mt-6 mb-2 text-sm font-medium text-[#56616b]">بالمبلغ</p>
        <div class="grid grid-cols-3 gap-2" dir="ltr">
          ${AMOUNTS.map(([digit, amount]) => choice(`data-id="a${amount}" data-amount="${amount}"`, digit, `${pounds(amount)} ج.م`, weight(gramsFor(selected, amount)), 'border-[#0f766e] bg-[#dfeae6]')).join('')}
        </div>
        <p class="mt-4 mb-2 text-sm font-medium text-[#56616b]">بالوزن</p>
        <div class="grid grid-cols-3 gap-2" dir="ltr">
          ${WEIGHTS.map(([digit, grams, label]) => choice(`data-id="w${grams}" data-grams="${grams}"`, digit, label, `${pounds(totalFor(selected, grams))} ج.م`, plain)).join('')}
        </div>
      </div>
      <div class="flex flex-col border-t border-[#dedbd2] bg-[#fdfcfa] p-4 sm:p-6 md:border-t-0 md:border-s">
        <ul class="max-h-56 flex-1 divide-y divide-[#dedbd2] overflow-y-auto md:max-h-64" aria-label="الفاتورة">
          ${bill.map((line, index) => `
            <li class="flex items-center justify-between gap-3 py-2">
              <span class="min-w-0"><span class="block truncate text-[15px] font-semibold">${line.product.name}</span><span class="text-[13px] text-[#56616b]">${weight(line.grams)}</span></span>
              <span class="flex items-center gap-1 font-bold tabular-nums">${pounds(line.total)}
                <button type="button" data-id="r${index}" data-remove="${index}" aria-label="حذف ${line.product.name}" class="flex size-11 items-center justify-center rounded-lg text-xl font-normal text-[#56616b] hover:text-[#a82a1c]">×</button></span>
            </li>`).join('') || '<li class="py-6 text-[15px] text-[#56616b]">الفاتورة فاضية</li>'}
        </ul>
        <div class="mt-4 border-t border-[#dedbd2] pt-4">
          <p class="flex items-baseline justify-between" aria-live="polite"><span class="text-[15px] font-medium">الإجمالي</span><span class="text-4xl font-bold text-[#0f766e] tabular-nums">${pounds(total)} <span class="text-sm font-medium">ج.م</span></span></p>
          ${total ? `
          <p class="mt-4 mb-2 text-sm font-medium text-[#56616b]">المدفوع</p>
          <div class="grid grid-cols-3 gap-2">
            ${suggest(total).map((amount) => `
              <button type="button" data-id="n${amount}" data-pay="${amount}" aria-pressed="${amount === paid}" class="min-h-11 rounded-[10px] border font-semibold transition duration-200 ease-apple active:scale-[0.97] ${amount === paid ? 'border-[#0f766e] bg-[#dfeae6]' : plain}">${pounds(amount)}</button>`).join('')}
          </div>` : ''}
          <p class="mt-3 min-h-6 text-[15px]" aria-live="polite">${paid === null || !total ? '' : paid === total ? 'مفيش باقي' : `الباقي للعميل: <strong>${pounds(paid - total)} ج.م</strong>`}</p>
        </div>
      </div>
    </div>`
  if (focused) root.querySelector(`[data-id="${focused}"]`)?.focus({ preventScroll: true })
}

function add(grams, total) {
  bill.push({ product: selected, grams, total })
  paid = null
  render()
  const list = root.querySelector('ul')
  list.scrollTop = list.scrollHeight
}

root.addEventListener('click', ({ target }) => {
  const button = target.closest('button')
  if (!button) return
  const { product, amount, grams, remove, pay } = button.dataset
  if (amount) return add(gramsFor(selected, +amount), +amount) // the total stays what the customer asked for
  if (grams) return add(+grams, totalFor(selected, +grams))
  if (product) selected = PRODUCTS.find((item) => item.code === +product)
  if (remove) { bill.splice(+remove, 1); paid = null }
  if (pay) paid = +pay
  render()
})

// The number pad works while the demo is on screen.
addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || !root.offsetParent) return
  const box = root.getBoundingClientRect()
  if (box.top > innerHeight * 0.7 || box.bottom < innerHeight * 0.3) return
  const amount = AMOUNTS.find(([digit]) => digit === event.key)
  const grams = WEIGHTS.find(([digit]) => digit === event.key)
  if (amount) add(gramsFor(selected, amount[1]), amount[1])
  if (grams) add(grams[1], totalFor(selected, grams[1]))
})

render()

// Wider screens: three of the app's own pages, built into work/atara-demo (see demo/build.mjs).
{
  const HINTS = {
    dashboard: 'Today against the same hour yesterday, what sells most, and what is about to run out.',
    pos: 'Pick a product, tap green to sell by money or white by weight, then press Enter to take the payment.',
    expiry: 'What has expired, what expires next, and how much money is in it.'
  }
  const CLOSED = 'This page is part of the full version. Ask me for a full demo and I’ll walk you through it.'
  const frame = document.querySelector('.demo-frame')
  const hint = document.querySelector('.demo-hint')
  const tabs = [...document.querySelectorAll('[data-open]')]
  let app

  const show = (page) => {
    hint.textContent = HINTS[page] ?? CLOSED
    for (const tab of tabs) tab.setAttribute('aria-pressed', tab.dataset.open === page)
  }
  const start = () => {
    if (app) return
    app = document.createElement('iframe')
    app.title = 'Atara POS, three of its pages with sample data'
    app.src = `./atara-demo/index.html?theme=${document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'}`
    frame.append(app)
  }
  // The app needs a computer's width. On a tablet the whole window is drawn smaller.
  new ResizeObserver(() => frame.style.setProperty('--fit', Math.min(1, frame.clientWidth / 1100))).observe(frame)
  // It loads only when someone gets near it.
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    start()
  }, { rootMargin: '600px' }).observe(frame)

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      if (!app) return start()
      app.contentWindow.postMessage({ open: tab.dataset.open }, '*')
      if (tab.dataset.open === 'pos') app.contentWindow.focus() // ready for typing and scanning
    })
  }
  addEventListener('message', ({ source, data }) => {
    if (!app || source !== app.contentWindow) return
    if (data?.page) show(data.page)
    if (data?.theme) frame.parentElement.dataset.theme = data.theme === 'dark' ? 'dark' : 'light'
  })
  // The site's menu steps aside while someone works in the app.
  let inside = false
  const sync = () => document.body.classList.toggle('in-app', inside && !!app && document.activeElement === app)
  frame.addEventListener('pointerenter', () => { inside = true; sync() })
  frame.addEventListener('pointerleave', () => { inside = false; sync() })
  addEventListener('blur', () => setTimeout(sync))
  addEventListener('focus', () => setTimeout(sync))
  show('dashboard')
}
