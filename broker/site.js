const $ = selector => document.querySelector(selector)
const menu = $('.menu')
const nav = $('nav')
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? menu.dataset.close : menu.dataset.menu)
  menu.querySelector('path').setAttribute('d', open ? 'M5 5l14 14M19 5 5 19' : 'M3 6h18M3 12h18M3 18h18')
  nav.classList.toggle('open', open)
}
menu.onclick = () => toggle(!nav.classList.contains('open'))
nav.onclick = () => toggle(false)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggle(false)
    menu.focus()
  }
})
document.addEventListener('click', event => {
  if (!event.target.closest('header')) toggle(false)
})
$('header').addEventListener('focusout', event => {
  if (event.relatedTarget && !$('header').contains(event.relatedTarget)) toggle(false)
})
matchMedia('(max-width: 1080px)').addEventListener('change', () => toggle(false))

const languagePicker = $('.language select')
languagePicker.addEventListener('change', () => {
  const current = [...document.querySelectorAll('main section[id]')]
    .filter(section => section.getBoundingClientRect().top < innerHeight * .35).pop()
  const target = current ? '#' + current.id : (location.hash === '#shipment' ? '#shipment' : '')
  location.assign(languagePicker.value + target)
})
addEventListener('pageshow', () => languagePicker.value = location.pathname.replace('index.html', ''))

const install = $('.install')
const guide = $('#install-guide')
const confirmInstall = $('#install-now')
const standalone = matchMedia('(display-mode: standalone)')
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let installEvent
function installOptions() {
  install.hidden = !window.isSecureContext || standalone.matches || !!navigator.standalone ||
    !('serviceWorker' in navigator) || !guide.showModal
  $('#install-ios').hidden = !isIOS || !!installEvent
  $('#install-browser').hidden = isIOS || !!installEvent
  confirmInstall.hidden = !installEvent
}
installOptions()
standalone.addEventListener('change', installOptions)
addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  installEvent = event
  installOptions()
})
install.onclick = () => {
  toggle(false)
  guide.showModal()
}
confirmInstall.onclick = async () => {
  const event = installEvent
  if (!event) return
  installEvent = null
  guide.close()
  try {
    await event.prompt()
  } finally {
    installOptions()
  }
}
addEventListener('appinstalled', () => {
  guide.close()
  installEvent = null
  install.hidden = true
})

// The host only owns loading the script. Once a frame exists its loader
// handles in-place retry. Never replace a ready workspace or an open form.
function initWorkspace() {
  const slot = $('#shipment')
  const offline = $('#offline')
  const placeholder = slot.querySelector('.placeholder')
  const retry = slot.querySelector('[data-cc-retry]')
  const frame = () => slot.querySelector('iframe')
  const ready = () => !!slot.querySelector('iframe:not([inert])')
  let script = $('#cc-loader')
  let deadline
  let retryLater
  let pending = true
  let autoRetry = true

  function state() {
    const active = ready()
    const disconnected = !navigator.onLine || document.documentElement.hasAttribute('data-offline')
    offline.hidden = !active || navigator.onLine
    slot.toggleAttribute('data-offline', !active && disconnected)
    // The loader manages its own retry timer as soon as it inserts a frame.
    if (frame()) {
      clearTimeout(deadline)
      clearTimeout(retryLater)
    }
    if (active) {
      delete slot.dataset.failed
      delete document.documentElement.dataset.offline
      placeholder.hidden = true
    }
  }
  function failed() {
    if (ready()) return
    clearTimeout(deadline)
    pending = false
    placeholder.hidden = false
    slot.dataset.failed = ''
    state()
    if (autoRetry && !frame() && navigator.onLine) {
      autoRetry = false
      retryLater = setTimeout(() => {
        if (!frame() && !pending && navigator.onLine) reloadScript()
      }, 3000)
    }
  }
  function begin(initial = false) {
    clearTimeout(retryLater)
    clearTimeout(deadline)
    if (!initial && navigator.onLine) delete document.documentElement.dataset.offline
    pending = true
    delete slot.dataset.failed
    if (!frame()) deadline = setTimeout(failed, 15000)
    state()
  }
  function handleScriptError(event) {
    if (script === event.target && !frame()) failed()
  }
  function reloadScript() {
    if (frame()) return
    begin()
    const next = document.createElement('script')
    next.id = script.id
    next.src = script.src
    next.addEventListener('error', handleScriptError)
    script.replaceWith(next)
    script = next
  }
  retry.addEventListener('click', () => {
    if (ready() || !navigator.onLine) return
    if (frame()) begin()
    else reloadScript()
  })
  script.addEventListener('error', handleScriptError)
  slot.addEventListener('cc-unavailable', failed)
  new MutationObserver(state).observe(slot, {childList:true, subtree:true, attributes:true, attributeFilter:['inert']})
  begin(true)

  function reconnect() {
    if (navigator.onLine && !frame() && !pending) reloadScript()
    else state()
  }
  addEventListener('online', reconnect)
  addEventListener('offline', state)
  addEventListener('pageshow', state)

  // A cached public page can be served even when the OS reports "online".
  // Probe the public page only. A restored connection boots the loader in place.
  if (document.documentElement.hasAttribute('data-offline')) {
    async function checkConnection() {
      if (document.hidden || !navigator.onLine || frame() || pending) return
      try {
        const result = await fetch(location.pathname, {
          method:'HEAD', cache:'no-store', credentials:'omit', redirect:'error'
        })
        if (result.ok) reconnect()
      } catch {
        // Manual retry remains available.
      }
    }
    for (const delay of [4000, 12000, 30000]) setTimeout(checkConnection, delay)
    document.addEventListener('visibilitychange', checkConnection)
  }
}
initWorkspace()

async function enableOfflinePages() {
  const workers = navigator.serviceWorker
  const registration = await workers.register('/sw.js', { updateViaCache: 'none' })
  const notice = $('#update')
  let requested = false
  function checkForUpdate() {
    notice.hidden = !(registration.waiting && workers.controller)
  }
  checkForUpdate()
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', checkForUpdate)
  })
  $('#update button').onclick = () => {
    if (!registration.waiting) return checkForUpdate()
    requested = true
    registration.waiting.postMessage('activate-update')
  }
  workers.addEventListener('controllerchange', () => {
    if (requested) location.reload()
    else checkForUpdate()
  })
}
if ('serviceWorker' in navigator && window.isSecureContext) {
  enableOfflinePages().catch(() => {
    // Private browsing or a failed precache must not block online requests.
    install.hidden = true
  })
}


// The chassis, cargo and lift all use freight.svg's 720 × 280 coordinates.
// Artwork stays independent of the workspace. Nothing in this loop measures,
// moves or replaces the frame, even while a form grows or the keyboard opens.
function startJourney() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const control = $('#playRoute')
  const transfer = $('#transfer')
  const locations = transfer.dataset
  const rig = $('#rig')
  const stripes = $('.road path')
  const view = $('.vista')
  const copies = (n, render) => Array.from({length:n}, (_, i) => render(i)).join('')
  const use = (id, x, y) => `<use href="#${id}" x="${x}" y="${y}"/>`
  const shipment = kind =>
    copies(2, x => copies(2, y => use(kind, x * 62, y * 58)))
  const rim = (x, y) => `<g transform="translate(${x} ${y})">
    <g class="spokes" fill="#294755">
      <circle r="17"/><circle r="14" stroke-width="5" stroke="#a1bac7" stroke-dasharray="7.33 7.33"/>
      <circle r="10" fill="#dce4db"/><circle r="6"/>
    </g></g>`

  $('#depot').innerHTML = `<svg viewBox="0 0 720 280">
    <g class="warehouse">
      <path fill="#f5d3a0" d="M-183 213V-60h489v273Z"/>
      <path fill="#d99b5b" d="M-183-58h489v13h-489zm0 255h489v16h-489z"/>
      <path fill="#958165" d="M-193 213h510v16h-510Z"/>
      <path fill="#0d364b" d="M-201-49l32-42h443l50 42Z"/>
      <path fill="#174e63" d="M-182-69l12-19h443l16 14Z"/>
      <path fill="#173243" d="M-155 212V-17H-22v229Z"/>
      <path stroke="#477083" stroke-width="10" d="M-155-9h133m-133 14h133m-133 14h133"/>
      <path fill="#ac7348" d="M-149 212v-91h67v91zm70 0v-58h48v58Z"/>
      <rect x="-98" y="-82" width="338" height="66" rx="8" fill="#fffaf1" stroke="#0b3145" stroke-width="6"/>
      <text x="71" y="-36" font-size="42" text-anchor="middle" font-weight="770" fill="#073453"></text>
    </g>
  </svg>`
  transfer.innerHTML = `
    <defs>
      <g id="carton">
        <rect width="59" height="55" rx="3" fill="#e07b36"/>
        <path fill="#ffaf52" d="M0 0h52v52H0Z"/>
        <path fill="#ffdc8a" d="M19 0h11v20H19Z"/>
        <path fill="#fff0ce" d="M5 31h20v13H5Z"/>
        <path stroke="#623d2f" stroke-width="2" d="M8 35h13m-13 4h8"/>
      </g>
      <g id="produce">
        <path fill="#d24525" d="M3 23a8 8 0 1 1 15-5A8 8 0 1 1 30 9a11 11 0 1 1 12 9 8 8 0 1 1 14 8Z"/>
        <path fill="#156f61" d="M0 15h59v40H0Z"/>
        <path stroke="#68c3a7" stroke-width="9" d="M0 20h59M0 34h59M0 48h59"/>
        <path fill="#3a978b" d="M6 15h7v40H6zm40 0h7v40h-7z"/>
      </g>
      <g id="blue">
        <rect width="59" height="55" rx="4" fill="#368bc5"/>
        <path fill="#6db9ec" d="M1 2h57v10H1Z"/>
        <path fill="#cef2f5" d="M6 0h5v54H6zm40 0h5v54h-5zM18 18h20v11H18Z"/>
      </g>
      <g id="crate">
        <path fill="#b86b30" d="M0 0h121v113H0Z"/>
        <path stroke="#d58b40" stroke-width="17" d="M0 13h121M0 34h121M0 55h121M0 76h121M0 97h121"/>
        <path fill="none" stroke="#ffc977" stroke-width="9" d="M5 5h111v103H5zM6 106 115 6"/>
        <path fill="#ffefd1" d="M20 21h36v26H20Z"/>
        <path stroke="#754321" stroke-width="4" d="M25 29h26M25 37h18"/>
      </g>
      <g id="pallet">
        <path fill="#9e6842" d="M6 117h18v12H6zm48 0h16v12H54zm46 0h18v12h-18z"/>
        <path fill="#eaba73" d="M0 114h122v8H0Z"/>
      </g>
      ${['carton','produce','blue','crate'].map((kind, i) => `
        <g id="lot${i}">${kind === 'crate' ? use(kind,0,0) : shipment(kind)}${use('pallet',0,0)}</g>
      `).join('')}
      <clipPath id="door"><rect x="10" y="13" width="426" height="154"/></clipPath>
      <g id="lift-tire"><circle r="24" fill="#062135"/><circle r="14" fill="#7f9aa6"/><circle r="8" fill="#1d4152"/></g>
    </defs>
    ${rim(102,225)}${rim(180,225)}${rim(555.3,222.3)}
    <g class="dock">
      <g clip-path="url(#door)">
        <rect x="10" y="13" width="426" height="154" fill="#0c293c"/>
        <path fill="#365365" d="M15 20H430V161H15Z"/>
        ${copies(11, i => `<path d="M${20+i*39} 20v141" stroke="#224154" stroke-width="5"/>`)}
        <path d="M10 161h426" stroke="#c4d0cc" stroke-width="8"/>
      </g>
      <g class="lift">
        <ellipse cx="-94" cy="270" rx="97" ry="7" fill="#011a2b" opacity=".5"/>
        <path d="M-150 177l12-95h71l22 96" fill="none" stroke="#062b40" stroke-width="9"/>
        <path fill="#f69425" d="M-149 74h87v13h-87Z"/>
        <path stroke="#092d47" stroke-width="12" d="M-133 131v41h41"/>
        <path fill="#0a547c" d="M-128 162v-35q1-20 20-12l14 35h18l9 29h-12l-7-16Z"/>
        <path d="M-116 126l18 17 21-10" stroke-width="10" fill="none" stroke="#a96039"/>
        <circle fill="#ae663f" cx="-115" cy="103" r="13"/>
        <path fill="#ffba47" d="M-130 103q0-25 29-10l2 5h6v5Z"/>
        <path fill="#ffac35" d="M-178 240v-54q2-16 17-16h67l14 27h30v-34h16v77Z"/>
        <path fill="#db6d13" d="M-178 202h90v22h-90z"/>
        <path fill="#082c43" d="M-178 224h149v31h-149zm144-165h16v194h-16Z"/>
        <path fill="#7894a1" d="M-28 65h5v166h-5Z"/>
        ${use('lift-tire',-141,246)}${use('lift-tire',-60,246)}
        <path class="forks" fill="#08243b" d="M-26-49h12v49h151v7H-26Z"/>
      </g>
      <g class="pallets">${copies(3, () => '<use class="load"/>')}</g>
    </g>`

  const depot = $('.warehouse')
  const nameplate = depot.querySelector('text')
  const wheels = transfer.querySelectorAll('.spokes')
  const dock = $('.dock')
  const door = $('#door rect')
  const lift = $('.lift')
  const forks = $('.forks')
  const palletGroup = $('.pallets')
  const pallets = palletGroup.querySelectorAll('.load')
  const clamp = x => Math.max(0, Math.min(1, x))
  const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
  function move(item, x, y = 0) {
    item.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
  }

  // Dispatch first-out pallets closest to the rear door. One dedicated load
  // occupies all three slots and is completely discharged at its destination.
  const stops = [
    { city: locations.bishoftu, arrive: [0,1,2], leave: [null,1,2] },
    { city: locations.adama, arrive: [null,1,2], leave: [3,3,3] },
    { city: locations.addis, arrive: [3,3,3], leave: [0,1,2] },
  ]
  const drive = 3.4
  const exchange = 2.05
  const doorTime = .55
  let period = 0
  for (const stop of stops) {
    stop.moves = []
    for (const bay of [0,1,2]) {
      if (stop.arrive[bay] !== null && stop.arrive[bay] !== stop.leave[bay]) {
        stop.moves.push({bay, pickup:false})
      }
    }
    for (const bay of [2,1,0]) {
      if (stop.leave[bay] !== null && stop.arrive[bay] !== stop.leave[bay]) {
        stop.moves.push({bay, pickup:true})
      }
    }
    stop.time = period + drive
    period = stop.end = stop.time + 2*doorTime + exchange*stop.moves.length
  }

  // On wide displays the space behind the truck can exceed its length.
  // Start beyond the left edge so the forklift always enters smoothly.
  const truck = $('.truck')
  let approachDistance = 410
  function measureApproach() {
    const bounds = truck.getBoundingClientRect()
    if (!bounds.width) return
    const rearSpace = bounds.left - view.getBoundingClientRect().left
    approachDistance = Math.max(410, rearSpace * 720 / bounds.width + 150)
  }
  const geometry = new ResizeObserver(measureApproach)
  geometry.observe(truck)
  geometry.observe(view)
  measureApproach()

  // Run the same handoff backward for an unload. Forks rise before reaching
  // the loading deck, then the pallet rolls into the open bay.
  function handoff(progress, bay, pickup) {
    const t = pickup ? progress : 1-progress
    const height = 222 - 64*ease((t-.1)/.29)
    const x = -approachDistance * (1 - ease(t/.39) + ease((t-.65)/.35))
    move(lift, x)
    move(forks, 0, height + 60*ease((t-.75)/.24))
    const into = ease((t-.39)/.24)
    move(pallets[bay], x * (1-into) + 11 + (20+bay*137)*into, height-129)
  }
  function dockAt(stop, elapsed) {
    const reveal = ease(Math.min(elapsed, stop.end-stop.time-elapsed)/doorTime)
    const top = 167 - reveal*154
    door.setAttribute('y',top)
    const position = (elapsed-doorTime)/exchange
    const index = Math.floor(position)
    const active = stop.moves[index]
    const contents = [...stop.arrive]
    for (let i=0; i<index && i<stop.moves.length; i++) {
      const move = stop.moves[i]
      contents[move.bay] = move.pickup ? stop.leave[move.bay] : null
    }
    if (active?.pickup) contents[active.bay] = stop.leave[active.bay]
    palletGroup.setAttribute('clip-path', reveal < 1 ? 'url(#door)' : 'none')
    pallets.forEach((el, bay) => {
      const kind = contents[bay]
      el.style.display = kind === null ? 'none' : ''
      if (kind === null) return
      const cargo = '#lot'+kind
      if (el.getAttribute('href') !== cargo) el.setAttribute('href', cargo)
      move(el, 31+137*bay, 29)
    })
    lift.style.display = active ? '' : 'none'
    if (active) handoff(position-index, active.bay, active.pickup)
  }

  function draw(t) {
    const index = stops.findIndex(stop => t < stop.end)
    const stop = stops[index]
    const time = t-stop.time
    const progress = ease(1 + time/drive)
    const speed = 4*progress*(1-progress)
    const distance = (progress + index) * 2400
    const previous = progress < .5
    const depotX = (previous ? -progress : 1-progress)*2400
    const town = previous ? stops[(index+2)%3].city : stop.city
    if (nameplate.textContent !== town) nameplate.textContent = town
    depot.style.opacity = clamp(1.5-Math.abs(depotX)/750)
    move(depot, depotX)
    stripes.setAttribute('stroke-dashoffset', (progress*8*205).toFixed(1))
    for (const wheel of wheels) wheel.setAttribute('transform', `rotate(${progress*3600})`)
    rig.style.transform = `translate(${-3*speed}%, ${Math.sin(distance/40)*speed*.45}%)`
    dock.style.display = time < 0 ? 'none' : ''
    if (time >= 0) dockAt(stop, time)
  }

  let elapsed = drive/2, previous, frame, visible = false, stopped
  function tick(now) {
    if (previous !== undefined) elapsed = (elapsed + Math.min(.08,(now-previous)/1000)) % period
    previous = now
    draw(elapsed)
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    previous = undefined
    if (visible && !stopped && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function pause(value) {
    stopped = value
    control.querySelector('path').setAttribute('d', stopped ? 'M5 3l12 7-12 7Z' : 'M5 4h3v12H5zM12 4h3v12h-3z')
    control.setAttribute('aria-label', value ? control.dataset.play : control.dataset.pause)
    sync()
  }
  function preference() {
    if (motion.matches) elapsed = drive/2
    draw(elapsed)
    pause(motion.matches)
  }
  control.hidden = false
  control.onclick = () => pause(!stopped)
  preference()
  motion.addEventListener('change', preference)
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .15
    sync()
  }, {threshold:[0,.15]}).observe(view)
  document.addEventListener('visibilitychange', sync)
}
startJourney()
