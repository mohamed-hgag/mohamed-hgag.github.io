// Smooth scrolling starts after the first jump, so a link to a section on another page lands there at once.
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('smooth'), 100))

// Sections ease in as they arrive. Whatever a fast scroll or a jump went past is shown too.
let waiting = [...document.querySelectorAll('[data-reveal]')]
function reveal() {
  waiting = waiting.filter((element) => {
    if (element.getBoundingClientRect().top > innerHeight * 0.92) return true
    element.classList.add('in')
    return false
  })
}

// On the home page the hero photo shrinks with the scroll and lands in the navigation, and the name fades as it
// reaches the bar. On a touch screen the page moves ahead of any script, so a photo that follows the scroll shakes:
// there it simply leaves with the page, and the small one fades in where the home icon was.
const holder = document.querySelector('.hero-photo')
const photo = holder?.querySelector('img')
const title = document.querySelector('.hero-title')
const slot = document.querySelector('.nav-swap')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const touch = matchMedia('(width < 48rem), (hover: none) and (pointer: coarse)')
const clamp = (value) => Math.min(1, Math.max(0, value))
function movePhoto() {
  if (!holder) return
  const from = holder.getBoundingClientRect()
  const to = slot.lastElementChild.getBoundingClientRect()
  const icon = slot.firstElementChild
  const edge = title.getBoundingClientRect()
  const bar = slot.parentElement.getBoundingClientRect()
  if (touch.matches) {
    slot.classList.toggle('landed', from.bottom <= bar.bottom)
    photo.style.visibility = photo.style.transform = icon.style.opacity = ''
    title.style.opacity = calm.matches ? '' : clamp((edge.bottom - bar.bottom) / edge.height)
    return
  }
  // The page itself carries the photo up; 1 is the moment it is level with the slot.
  const done = clamp(scrollY / (from.top + from.height / 2 + scrollY - to.top - to.height / 2))
  const landed = done === 1
  slot.classList.toggle('landed', landed)
  photo.style.visibility = landed && !calm.matches ? 'hidden' : ''
  if (calm.matches) {
    photo.style.transform = title.style.opacity = icon.style.opacity = ''
    return
  }
  const shift = done * (to.left + to.width / 2 - from.left - from.width / 2)
  photo.style.transform = `translateX(${shift}px) scale(${1 - done * (1 - to.width / from.width)})`
  icon.style.opacity = landed ? '' : 1 - clamp((done - 0.5) * 2)
  title.style.opacity = clamp((edge.bottom - bar.bottom) / edge.height)
}

// The gray pill in the navigation follows the pointer or the keyboard, and rests on the current page.
const nav = document.querySelector('.nav')
let current = nav?.querySelector('[aria-current]')
let markSection = () => {}
if (current) {
  const pill = document.createElement('span')
  pill.className = 'nav-pill'
  current.parentElement.prepend(pill)
  const slide = (link) => {
    pill.style.width = `${link.offsetWidth}px`
    pill.style.transform = `translateX(${link.offsetLeft}px)`
  }
  // Used when sizes change, so the pill is simply in place, with no slide.
  const restPill = () => {
    pill.classList.remove('ready')
    slide(current)
    pill.offsetWidth
    pill.classList.add('ready')
  }
  const follow = (event) => slide(event.target.closest('.nav-link') ?? current)
  nav.addEventListener('pointerover', (event) => event.pointerType === 'mouse' && follow(event))
  nav.addEventListener('pointerleave', () => slide(current))
  nav.addEventListener('focusin', (event) => event.target.matches(':focus-visible') && follow(event))
  nav.addEventListener('focusout', () => slide(current))
  restPill()
  document.fonts.ready.then(restPill)
  addEventListener('resize', restPill)

  // On a project page the links are the page's own sections, and the pill follows the reading.
  const tabs = nav.querySelector('.nav-tabs')
  if (tabs) {
    const links = [...tabs.querySelectorAll('.nav-link')]
    const parts = links.map((link) => document.querySelector(link.hash))
    // Fade the edge while there are more sections to scroll to.
    const more = () => tabs.toggleAttribute('data-more', tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 4)
    tabs.addEventListener('scroll', more, { passive: true })
    addEventListener('resize', more)
    document.fonts.ready.then(more)
    markSection = () => {
      const at = Math.max(0, parts.findLastIndex((part) => part.getBoundingClientRect().top < innerHeight * 0.4))
      if (links[at] === current) return
      current.removeAttribute('aria-current')
      current = links[at]
      current.setAttribute('aria-current', 'true')
      if (!nav.matches(':hover')) slide(current)
      tabs.scrollTo({ left: current.offsetLeft - (tabs.clientWidth - current.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' })
    }
  }
}

// Before and after: drag anywhere on the picture, or use the arrow keys.
for (const box of document.querySelectorAll('[data-compare]')) {
  const range = box.querySelector('input')
  const show = () => box.style.setProperty('--at', `${range.value}%`)
  const drag = (event) => {
    const area = box.getBoundingClientRect()
    range.value = ((event.clientX - area.left) / area.width) * 100
    show()
  }
  // The first time it is seen, the new page slides in over the old one. Touching it stops that.
  let intro = 0
  const stop = () => cancelAnimationFrame(intro)
  if (!calm.matches) {
    range.value = 100
    show()
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      const from = performance.now() + 700
      const step = (now) => {
        const t = Math.min(Math.max((now - from) / 1600, 0), 1)
        range.value = 100 - 72 * (1 - (1 - t) ** 3)
        show()
        if (t < 1) intro = requestAnimationFrame(step)
      }
      intro = requestAnimationFrame(step)
    }, { threshold: 0.6 })
    seen.observe(box)
    range.addEventListener('input', () => seen.disconnect())
    box.addEventListener('pointerdown', () => { seen.disconnect(); stop() })
    range.addEventListener('input', stop)
  }
  box.addEventListener('pointerdown', (event) => { box.setPointerCapture(event.pointerId); drag(event) })
  box.addEventListener('pointermove', (event) => box.hasPointerCapture(event.pointerId) && drag(event))
  range.addEventListener('input', show)
}

// Testimonials: the button opens the rest, and closing them brings the button back into view.
const moreButton = document.querySelector('.quotes-toggle')
moreButton?.addEventListener('click', () => {
  const more = document.getElementById('more-quotes')
  const label = moreButton.querySelector('.quotes-label')
  label.dataset.more ??= label.innerHTML
  const open = more.classList.toggle('open')
  moreButton.setAttribute('aria-expanded', open)
  label.innerHTML = open ? 'See <b>less</b>' : label.dataset.more
  if (!open) document.querySelector('#testimonials').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' })
})

// Footer: copy the email address, and show the time where Mohamed works.
for (const button of document.querySelectorAll('[data-copy]')) {
  const note = button.nextElementSibling
  let timer
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      button.classList.add('done')
      note.textContent = 'Copied'
    } catch {
      note.textContent = 'Select the address to copy it'
    }
    clearTimeout(timer)
    timer = setTimeout(() => { button.classList.remove('done'); note.textContent = '' }, 2500)
  })
}
const clock = document.querySelector('[data-clock]')
if (clock) {
  const [line, gap, hour, minute] = ['b', 'span', '.clock-hour', '.clock-minute'].map((part) => clock.querySelector(part))
  const tick = () => {
    const now = new Date()
    const cairo = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }))
    // Minutes between Cairo and the visitor. Every time zone sits on a quarter of an hour.
    const ahead = Math.round((cairo - now) / 9e5) * 15
    const [h, m] = [Math.floor(Math.abs(ahead) / 60), Math.abs(ahead) % 60]
    const size = [h && `${h} ${h === 1 ? 'hour' : 'hours'}`, m && `${m} min`].filter(Boolean).join(' ')
    // The day is only worth saying when it is not the visitor's day.
    const day = cairo.getDate() === now.getDate() ? '' : ` on ${cairo.toLocaleDateString('en-US', { weekday: 'long' })}`
    const text = `It’s ${cairo.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}${day} here in Cairo`
    if (line.textContent === text) return
    line.textContent = text
    gap.textContent = ahead ? `${size} ${ahead > 0 ? 'ahead of' : 'behind'} you` : 'Same time as yours'
    hour.style.rotate = `${(cairo.getHours() % 12) * 30 + cairo.getMinutes() / 2}deg`
    minute.style.rotate = `${cairo.getMinutes() * 6}deg`
  }
  tick()
  setInterval(tick, 1000)
}

// Color mode: the site follows the system until the button in the navigation is used. Each page's head applies the
// saved mode before the first paint.
const page = document.documentElement
const systemDark = matchMedia('(prefers-color-scheme: dark)')
const modeButton = document.querySelector('.mode')
function applyMode(mode) {
  page.dataset.mode = mode
  page.dataset.theme = mode === 'system' ? (systemDark.matches ? 'dark' : 'light') : mode
  modeButton?.setAttribute('aria-label', page.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(page).getPropertyValue('--color-canvas').trim())
}
modeButton?.addEventListener('click', () => {
  const dark = page.dataset.theme !== 'dark'
  // Choosing what the system already uses goes back to following it.
  const mode = dark === systemDark.matches ? 'system' : dark ? 'dark' : 'light'
  try { localStorage.setItem('mode', mode) } catch {}
  if (!document.startViewTransition || calm.matches) return applyMode(mode)

  // Dark spreads out from the button, and light draws it back in.
  const button = modeButton.getBoundingClientRect()
  const x = button.left + button.width / 2
  const y = button.top + button.height / 2
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const circles = [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`]
  page.classList.add('switching')
  page.classList.toggle('to-light', !dark)
  const change = document.startViewTransition(() => applyMode(mode))
  let motion
  change.ready.then(() => { motion = page.animate({ clipPath: dark ? circles : circles.reverse() }, {
    duration: 700,
    easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
    fill: 'forwards',
    pseudoElement: `::view-transition-${dark ? 'new' : 'old'}(root)`
  }) }).catch(() => {}) // a hidden tab skips the motion, the mode still changes
  change.finished.finally(() => {
    motion?.cancel() // a finished motion would still clip the next change
    page.classList.remove('switching', 'to-light')
  })
})
systemDark.addEventListener('change', () => applyMode(page.dataset.mode))
addEventListener('storage', (event) => event.key === 'mode' && applyMode(event.newValue ?? 'system'))
applyMode(page.dataset.mode)

// Once the dark part of the footer reaches the navigation, the bar turns solid and keeps its colour.
const footer = document.querySelector('.footer')
function markFooter() {
  if (!nav || !footer) return
  const edge = parseFloat(getComputedStyle(footer, '::before').height)
  nav.classList.toggle('over-footer', footer.getBoundingClientRect().top + edge < nav.getBoundingClientRect().bottom)
}

function update() {
  movePhoto()
  markFooter()
  reveal()
  markSection()
}
addEventListener('scroll', update, { passive: true })
addEventListener('resize', update)
addEventListener('load', update)
update()

// The footer year moves on by itself every January.
for (const year of document.querySelectorAll('[data-year]')) year.textContent = Math.max(2026, new Date().getFullYear())
