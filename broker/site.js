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
    notice.hidden = !(navigator.onLine && registration.waiting && workers.controller)
  }
  checkForUpdate()
  addEventListener('online', checkForUpdate)
  addEventListener('offline', checkForUpdate)
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', checkForUpdate)
  })
  $('#update button').onclick = () => {
    if (!navigator.onLine || !registration.waiting) return checkForUpdate()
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


// Keep the original open truck's coordinates for the two people and their
// loads. The new cab and wheels use a 720 × 280 drawing underneath.
function startJourney() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const control = $('#playRoute')
  const transfer = $('#transfer')
  const locations = transfer.dataset
  const rig = $('#rig')
  const stripes = $('.road path')
  const view = $('.vista')
  const copies = (n, render) => Array.from({length:n}, (_, i) => render(i)).join('')
  const rim = (x, y) => `<g transform="translate(${x} ${y})">
    <g class="spokes" fill="#294755">
      <circle r="17"/><circle r="14" stroke-width="5" stroke="#a1bac7" stroke-dasharray="7.33 7.33"/>
      <circle r="10" fill="#dce4db"/><circle r="6"/>
    </g></g>`
  const worker = (shirt, hat) => `
    <g class="porter" fill="none" stroke-linecap="round">
      <ellipse cy="0" rx="28" ry="4" fill="#183b54" opacity=".2"/>
      ${copies(2, i => `<g class="leg">
        <rect x="-6" y="-36" width="11" height="36" rx="5" fill="${i ? '#083559' : '#08263c'}"/>
        <rect x="-6" y="-5" width="17" height="6" rx="2" fill="#08263c"/>
      </g>`)}
      <rect x="-5" y="-74" width="11" height="15" rx="3" fill="#87472f"/>
      <circle cx="1" cy="-81" r="11" fill="#975333"/>
      <rect x="8" y="-83" width="6" height="6" rx="2" fill="#975333"/>
      <path fill="#08263c" d="M-11 -81V-87Q-8 -97 8 -92L13 -85H0L-5 -76Z"/>
      <rect x="-12" y="-92" width="24" height="9" rx="4" fill="${hat}"/>
      <rect x="-12" y="-86" width="32" height="4" rx="2" fill="${hat}"/>
      <path fill="${shirt}" d="M-9 -68Q0 -72 11 -66L14 -34H-13Z"/>
      <path fill="#ffefac" d="M-12-47h25v4h-25Z"/>
      <path class="sleeve" stroke="${shirt}" stroke-width="12"/>
      <path class="hand" stroke="#925136" stroke-width="8"/>
    </g>`

  $('#depot').innerHTML = `<svg viewBox="0 0 720 280">
    <g class="warehouse">
      <path fill="#f5d3a0" d="M-183 213V-60h489v273Z"/>
      <path fill="#d99b5b" d="M-183-58h489v13h-489zm0 255h489v16h-489z"/>
      <path fill="#958165" d="M-193 213h510v16h-510Z"/>
      <path class="roof" fill="#0d364b" d="M-201-49l32-42h443l50 42Z"/>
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
        <rect width="62" height="49" rx="3" fill="#f29446"/>
        <path fill="#ffb564" d="M0 0h62v7H0Z"/>
        <path fill="#ffdb9a" d="M25 0h11v16H25Z"/>
        <path fill="#fff1cc" d="M6 23h19v12H6Z"/>
        <path fill="#083559" d="M8 26h12v2H8Zm0 4h8v1H8Z"/>
        <path fill="#da6931" d="M56 0h6v49h-6Z"/>
      </g>
      <g id="produce">
        ${copies(5, i => `<circle cx="${8+i*11}" cy="${10-i%2*5}" r="7" fill="${i%2?'#d4502e':'#ff7236'}"/>`)}
        <rect y="10" width="62" height="39" rx="3" fill="#288f88"/>
        <path fill="#66c3a6" d="M0 11h62v9H0Zm0 13h62v9H0Zm0 13h62v9H0Z"/>
        <path fill="#389c8a" d="M5 10h6v39H5Zm45 0h6v39h-6Z"/>
      </g>
      <g id="blue">
        <rect width="62" height="49" rx="5" fill="#4389bd"/>
        <rect x="1" y="1" width="60" height="9" rx="3" fill="#84c7e9"/>
        <path fill="#c7e5f0" d="M10 0h5v49h-5Zm37 0h5v49h-5Z"/>
        <path fill="#d4efff" d="M23 20h16v8H23Z"/>
      </g>
      <g id="bundle">
        <rect width="62" height="49" rx="3" fill="#be6327"/>
        <path fill="#efa44e" d="M1 2h58v42H1Z"/>
        <path fill="#ffd88e" d="M1 2h58v9H1Z"/>
        <path fill="#fdeac9" d="M8 0h5v49H8zm38 0h5v49h-5Z"/>
        <path fill="#153953" d="M19 14h21v9H19Z"/>
      </g>
    </defs>
    <g transform="translate(144 134) scale(.6)">
      ${rim(102,225)}${rim(180,225)}${rim(555.3,222.3)}
    </g>
    <g class="packages">${copies(4, () => '<use/>')}</g>
    <g class="guard" transform="translate(148 269) scale(.704 .76)">
      <rect y="-88" width="408" height="44" rx="4" fill="#083559"/>
      ${copies(3, i => `<rect x="2" y="${-86+13*i}" width="404" height="10" rx="1" fill="#286093"/>`)}
      ${copies(7, i => `<rect x="${i*67}" y="-100" width="7" height="54" rx="1" fill="#083559"/>`)}
      <path fill="#083559" d="M0-101h409v6H0Z"/>
      <path fill="#ff812e" d="M0-54h408v5H0Z"/>
    </g>
    <g class="carried"><use/><use/></g>
    ${worker('#ed7026','#083559')}${worker('#24649b','#ffb747')}`

  const depot = $('.warehouse')
  const nameplate = depot.querySelector('text')
  const roof = depot.querySelector('.roof')
  const wheels = transfer.querySelectorAll('.spokes')
  const packages = transfer.querySelectorAll('.packages use')
  const carried = transfer.querySelectorAll('.carried use')
  const crew = Array.from(transfer.querySelectorAll('.porter'), node => ({
    node, legs:node.querySelectorAll('.leg'), arm:node.querySelector('.sleeve'), hand:node.querySelector('.hand')
  }))
  const clamp = x => Math.max(0, Math.min(1, x))
  const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
  function move(item, x, y = 0) {
    item.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
  }

  // Shared loads occupy separate bays. Four matching bundles fill the bed
  // for one customer. The crew works from the outside in when unloading.
  const carton = {kind:'carton', x:225, side:0}
  const blue = {kind:'blue', x:373, side:1}
  const produce = {kind:'produce', x:225, side:0}
  const [left, middleLeft, middleRight, right] = Array.from({length:4}, (_,i) => ({
    kind:'bundle', x:184+72*i, side:i<2 ? 0 : 1
  }))
  const shared = [carton,blue], delivery = [produce,blue]
  const inner = [middleLeft,middleRight], outer = [left,right]
  const stops = [
    {city:locations.bishoftu, steps:[{unload:[carton], stay:[blue]}]},
    {city:locations.mojo, steps:[{load:[produce], stay:[blue]}]},
    {city:locations.adama, steps:[{unload:delivery},{load:inner},{load:outer, stay:inner}]},
    {city:locations.addis, steps:[{unload:outer, stay:inner},{unload:inner},{load:shared}]},
  ]
  const drive = 1.55, stride = 792
  let period = 0
  for (const stop of stops) {
    stop.time = period + drive
    period = stop.time
    for (const step of stop.steps) {
      const moving = step.load || step.unload
      step.time = period
      step.items = [...moving, ...(step.stay || [])]
      period += moving.length === 1 ? 2.15 : 2.6
      step.end = period
    }
    stop.end = period
  }

  // In the original route view the walkers entered from just off screen.
  // In the hero those edges depend on how wide the landscape is.
  const truck = $('.truck')
  const edges = [-120,780]
  function measureApproach() {
    const bounds = truck.getBoundingClientRect()
    if (!bounds.width) return
    const road = view.getBoundingClientRect()
    const units = 432 / bounds.width
    edges[0] = Math.min(-120,144+(road.left-bounds.left)*units-100)
    edges[1] = Math.max(780,144+(road.right-bounds.left)*units+100)
  }
  const geometry = new ResizeObserver(measureApproach)
  geometry.observe(truck)
  geometry.observe(view)
  measureApproach()

  function place(element, item, x=item.x, y=196) {
    const id = '#'+item.kind
    const scale = item.kind === 'bundle' ? 1.1 : 1.28
    if (element.getAttribute('href') !== id) element.setAttribute('href', id)
    element.setAttribute('transform', `translate(${x-31*scale} ${y-24.5*scale}) scale(${scale})`)
    element.style.display = ''
  }

  function handoff(item, slot, time, loading) {
    if (time <= 0 || time >= 2.12) {
      if (loading === (time >= 2.12)) place(slot,item)
      return
    }
    const {side} = item
    const {node,legs,arm,hand} = crew[side]
    const dir = side ? -1 : 1
    const walk = clamp(time/.84) - clamp((time-1.28)/.84)
    const approach = walk*1.5 - .5*walk**3
    const target = item.x-dir*48
    const start = edges[side]
    const x = start+(target-start)*approach
    const step = Math.sin((x-start)*.063)*Math.min(1,(1-walk)*6)
    const bob = Math.abs(step)*3

    // Reverse the same handoff for unloading. Lift over the near rail,
    // then settle into the bed before moving the parcel behind the rail.
    const t = loading ? time : 2.12-time
    const over = ease((t-.67)/.31)
    const settle = ease((t-.98)/.24)
    const reach = 1-ease((t-1.20)/.18)
    const level = (over-.45*settle)*reach
    const height = 239-78*over+35*settle
    node.style.display = ''
    node.setAttribute('transform', `translate(${x} ${310-bob}) scale(${dir*1.18} 1.18)`)
    legs.forEach((leg, j) => leg.setAttribute('transform', `rotate(${step*(j?30:-30)} 0 -35)`))
    const elbowX = 4+reach*12+step*10*(1-reach), elbowY = -39-reach*10-level*31
    arm.setAttribute('d', `M-3 -62L${elbowX} ${elbowY}`)
    hand.setAttribute('d', `M${elbowX} ${elbowY}L${elbowX+reach*19} ${elbowY+14-reach*21-level*12}`)
    if (t < 1.22) place(t < .98 ? carried[side] : slot,item,x+dir*48,height-bob)
    else place(slot,item)
  }

  function draw(t) {
    const index = stops.findIndex(stop => t < stop.end)
    const stop = stops[index]
    const progress = ease(1+(t-stop.time)/drive)
    const speed = 4*progress*(1-progress)
    const distance = (progress + index) * stride
    const previous = progress < .5
    const depotX = (previous ? -progress : 1-progress)*stride/.6
    const town = previous ? (index+stops.length-1)%stops.length : index
    if (nameplate.textContent !== stops[town].city) {
      nameplate.textContent = stops[town].city
      roof.setAttribute('fill',town%2 ? '#0d364b' : '#bc5838')
    }
    depot.style.opacity = clamp(1.6-Math.abs(depotX)/410)
    move(depot, depotX)
    stripes.setAttribute('stroke-dashoffset', (progress*4*205).toFixed(1))
    for (const wheel of wheels) wheel.setAttribute('transform', `rotate(${progress*4.5*360})`)
    const bounce = speed*Math.sin(distance*6*Math.PI/stride)*1.4
    rig.style.transform = `translate(${-27*speed/432*100}%, ${bounce/168*100}%)`
    crew.forEach(({node}) => node.style.display = 'none')
    for (const item of [...packages, ...carried]) item.style.display = 'none'
    const step = stop.steps.find(step => t < step.end)
    const moving = step.load || step.unload
    step.items.forEach((item,i) => {
      if (i < moving.length) handoff(item,packages[i],t-step.time-item.side*.46,!!step.load)
      else place(packages[i],item)
    })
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
