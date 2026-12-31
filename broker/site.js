const words={"en":["Language","Close","Pause","Play","Route animation","On the road to %","Bishoftu","Mojo","Adama","Addis Ababa","One delivery","Produce fills the open space","Two deliveries","Two new pickups","Menu","Shared cargo on one truck","Dedicated box truck"],"am":["ቋንቋ","ዝጋ","አቁም","አጫውት","የጋራ ጭነት ጉዞ","ወደ % በመጓዝ ላይ","ቢሾፍቱ","ሞጆ","አዳማ","አዲስ አበባ","አንድ ጭነት ወረደ","አትክልት ተጫነ","ሁለት ጭነቶች ወረዱ","ሁለት አዲስ ጭነቶች ተጫኑ","ምናሌ","መኪና ከሌሎች ጋር መጋራት","መላውን መኪና መከራየት"],"om":["Afaan","Cufi","Dhaabi","Itti fufi","Fe’umsa waliin geejjibuu","Gara % deema","Bishooftuu","Moojoo","Adaamaa","Finfinnee","Fe’umsi tokko bu’e","Kuduraan fe’ame","Fe’umsi lama bu’e","Fe’umsi haaraan lama fe’ame","Baafata","Waliin fe’uu","Konkolaataa guutuu kireeffachuu"],"so":["Luqadda","Xir","Haki","Sii wad","Safarka gaari la wadaago","Wuxuu ku sii jeedaa %","Bishoftu","Mojo","Adama","Addis Ababa","Hal rar ayaa la dejiyey","Khudaar ayaa la raray","Laba rar ayaa la dejiyey","Laba rar oo cusub ayaa la qaaday","Liiska","Gaari lala wadaago dad kale","Gaari kuu gaar ah"]}[document.documentElement.lang];
const $=s=>document.querySelector(s),repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const navy='#083559',ink='#08263c',orange='#ff812e',blue='#428cca',gold='#ffb747'
const box=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`,dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const g=(x,y,s,v,cl='')=>`<g class="${cl}" transform="translate(${x} ${y}) scale(${s})">${v}</g>`
const svg=(w,h,v,label)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${v}</svg>`
function pack(type){
if(type===0)return box(0,0,62,49,'#f29446',3)+box(0,0,62,7,'#ffb564')+box(25,0,11,16,'#ffdb9a')+box(6,32,19,10,'#fff1cc')+box(8,35,12,2,navy)+box(8,39,8,1,navy)+box(56,0,6,49,'#da6931')
if(type===1)return repeat(5,i=>dot(8+i*11,10-i%2*5,7,i%2?'#d4502e':'#ff7236'))+box(0,10,62,39,'#288f88',3)+repeat(3,i=>box(0,11+i*13,62,9,'#66c3a6',1))+box(5,10,6,39,'#389c8a')+box(50,10,6,39,'#389c8a')
return box(0,0,62,49,'#4389bd',5)+box(1,1,60,9,'#84c7e9',3)+box(10,0,5,49,'#c7e5f0')+box(47,0,5,49,'#c7e5f0')+box(23,20,16,8,'#d4efff')
}
const stack=(k,n=2)=>repeat(n,i=>g(i*64,0,1,pack(k)))+repeat(n,i=>g(i*64,-51,1,pack(k)))
function wheel(x){return g(x,0,1,g(0,0,1,dot(0,0,37,ink)+dot(0,0,28,'#203f56')+dot(0,0,21,'#b3cada')+dot(0,0,15,'#65889f')+dot(0,0,8,ink)+repeat(6,i=>dot(Math.cos(i*1.047)*12,Math.sin(i*1.047)*12,2,ink)),'rim'))}
const sideRail=box(0,-88,408,44,navy,4)+repeat(3,i=>box(2,-86+13*i,404,10,'#286093',1))+repeat(7,i=>box(i*67,-100,7,54,navy,1))+box(0,-101,409,6,navy,2)+box(0,-54,408,5,orange)
function truck(types=[2,0,1],solid=false){
return box(6,-46,531,48,ink,6)+box(182,-13,111,30,'#53738d',5)+box(189,-10,96,20,'#92adbc',3)+box(205,-13,7,30,navy)+box(263,-13,7,30,navy)+box(14,-9,13,28,ink)+
(solid?box(0,-186,407,144,'#edf6ff',5)+repeat(16,i=>box(6+i*25,-181,3,132,'#c6dcea'))+box(0,-55,408,9,orange):
repeat(3,i=>g(10+i*131,-118,1,types[i]==null?'':g(0,0,1,stack(types[i]),'cargo c'+i)))+
sideRail)+
path('M418 -32V-177Q418 -189 432 -189H512Q528 -189 532 -176L559 -99V-4H540L526 -38H452L436 -8H418Z','#134c80')+
path('M427 -178H515Q520 -178 522 -169L544 -108H427Z','#a5d9ea')+path('M429 -176H495L445 -110H429Z','#daf4f6')+path('M494 -178H517L540 -110H519Z','#77b4d4')+
box(423,-107,129,7,ink)+box(434,-91,22,6,ink,2)+path('M418 -62L559 -87V-73L418 -52Z',orange)+box(546,-65,14,23,'#ffe5a0',3)+box(534,-22,35,18,'#95b6c6',3)+box(519,-151,39,5,ink)+box(550,-156,14,34,ink,4)+box(421,-195,96,7,'#457aa2',3)+box(0,-39,10,17,'#f75432')+wheel(89)+wheel(485)}
const tree=path('M-4 0L-2 -41L-34 -70L0 -48L28 -81L4 -39L4 0Z','#305971')+repeat(6,i=>`<ellipse cx="${i*19-47}" cy="${-68-Math.sin(i*.65)*12}" rx="26" ry="11" fill="#417484"/>`)
const cloud=dot(0,0,17,'white')+dot(25,-7,24,'white')+dot(54,2,15,'white')+box(-19,1,92,16,'white',8)
const person=(c)=>dot(0,-74,11,'#82472d')+box(-12,-86,30,6,navy,3)+path('M-10 -64H9L14 -30H-12Z',c)+path('M-12 -30H14L12 0H4L0 -22L-5 0H-14Z',ink)+path('M3 -53L18 -37L31 -42V-34L15 -28L-3 -47Z','#a35d3a')
const building=i=>box(0,-85,128,85,'#afcddd')+path('M-7 -84L64 -123L135 -84Z',i===0?orange:navy)+box(24,-65,81,65,'#467291')+repeat(4,j=>box(24,-64+j*8,81,3,'#729bb3'))+box(26,-32,77,32,navy)
// One continuous strip of road. Each stop is a fixed point on the strip.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const stops=[
 [words[6],words[10],2.15],
 [words[7],words[11],2.15],
 [words[8],words[12],2.6],
 [words[9],words[13],2.6]
]
const drive=1.55, stride=792, circuit=4*stride
let period=0
for(const stop of stops){stop.push(period+drive);period+=drive+stop[2]}
const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const move=(el,x,y=0)=>el.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')')
const ridge=path('M0 222V162L64 146 116 87 163 87 205 129 244 117 308 165 397 122 439 123 508 76 555 76 593 121 660 162V222Z','#c4e2ef')
const fields=path('M0 263V193Q91 116 177 169T360 178T536 153L660 193V263Z','#93c2d0')+path('M0 262V224Q98 179 253 218T475 216T660 224V262Z','#6096a8')
const tiles=(art,w=660)=>repeat(3,i=>g(i*w,0,1,art))
function village(i){
 const walls=['#f0d1a8','#ecdcbb','#adc7d6','#e9ceac'][i]
 return g(6,254,.92,box(0,-105,145,105,walls)+path('M-10 -104L18 -131H126L155 -104Z',i%2?navy:'#bc5838')+
 box(0,-105,145,6,'#284f66')+box(14,-66,71,66,navy)+box(96,-66,34,37,'#51819b')+
 repeat(3,j=>box(14,-65+j*7,71,4,'#7499ab'))+box(65,-34,43,34,'#c99563')+box(70,-56,33,22,'#f1b16c')+
 '<rect x="2" y="-101" width="141" height="31" rx="3" fill="white"/><text x="72" y="-78" text-anchor="middle" fill="'+navy+'" font-weight="750" style="font-size:21px">'+stops[i][0]+'</text>')+
 g(612,254,1.18,tree)+g(685,254,.68,tree)
}
function worker(shirt,hat){
 return '<ellipse cy="0" rx="28" ry="4" fill="#183b54" opacity=".19"/>'+
 repeat(2,i=>'<g class="leg">'+box(-6,-36,11,36,i?navy:ink,5)+box(-6,-5,17,6,ink,2)+'</g>')+
 box(-5,-74,11,15,'#87472f',3)+dot(1,-81,11,'#975333')+box(8,-83,6,6,'#975333',2)+
 path('M-11 -81V-87Q-8 -97 8 -92L13 -85H0L-5 -76Z',ink)+box(-12,-92,24,9,hat,4)+box(-12,-86,32,4,hat,2)+
 path('M-9 -68Q0 -72 11 -66L14 -34H-13Z',shirt)+box(-12,-47,25,4,'#ffefac')+
 '<path class="sleeve" stroke="'+shirt+'" stroke-width="12" stroke-linecap="round"/><path class="hand" stroke="#925136" stroke-width="8" stroke-linecap="round"/>'
}
const map=$('#map'),playRoute=$('#playRoute'),caption=$('#caption')
map.innerHTML=svg(660,342,
 '<defs><linearGradient id="day" x2="0" y2="1"><stop stop-color="#d8f1ff"/><stop offset="1" stop-color="#fff9e8"/></linearGradient></defs>'+
 box(0,0,660,258,'url(#day)')+dot(521,84,43,'#ffb35d')+g(108,53,.83,cloud)+g(407,79,.55,cloud)+
 repeat(3,i=>g(271+i*28,47-i%2*10,.65,path('M0 0Q12 0 16 6Q23 -1 33 0Q22 3 16 11Q11 4 0 0',navy)))+
 g(0,0,1,tiles(ridge),'ridge')+g(0,0,1,tiles(fields),'fields')+
 g(0,0,1,repeat(6,i=>g(i*stride,0,1,village((i+3)%4))),'villages')+
 box(0,254,660,88,'#7798ab')+box(0,254,660,6,'#c3dbe3')+
 g(0,0,1,repeat(11,i=>box(i*88,318,48,4,'#f3f9f8',2)),'stripes')+
 '<ellipse cx="363" cy="297" rx="222" ry="10" fill="#153953" opacity=".27"/>'+
 g(144,269,.76,truck([]),'rig')+
 repeat(3,k=>g(0,0,1,pack(k),'parcel'))+
 g(144,269,.76,sideRail,'guard')+
 repeat(3,k=>g(0,0,1,pack(k),'inHand'))+
 g(0,0,1,worker('#ed7026',navy),'porter')+g(0,0,1,worker('#24649b',gold),'porter'),
 document.documentElement.lang!=='en'?words[4]:'A shared truck delivers cartons, picks up produce, delivers two orders and collects new freight.')
const part=s=>map.querySelector('.'+s),all=s=>Array.from(map.querySelectorAll('.'+s))
const scenery=['ridge','fields','villages','stripes','rig'].map(part)
const guard=part('guard'),hands=all('inHand'),parcels=all('parcel'),wheels=all('rim')
const crew=all('porter').map(node=>({node,legs:node.querySelectorAll('.leg'),arm:node.querySelector('.sleeve'),hand:node.querySelector('.hand')}))
// The two bays are accessed from the side. Cargo changes hands only at a standstill.
function draw(t){
 const i=stops.findIndex(([, ,duration,start])=>t<start+duration)
 const [town,action,duration,start]=stops[i], u=t-start
 const f=smooth(1+u/drive), dist=(i+f)*stride
 const speed=4*f*(1-f), offset=-27*speed
 const [back,near,towns,road,rig]=scenery
 move(back,-dist*660/circuit)
 move(near,-dist*1320/circuit)
 move(towns,-dist)
 move(road,-dist%88)
 const bounce=speed*Math.sin(dist*6*Math.PI/stride)*1.4
 const pose='translate('+(144+offset)+' '+(269+bounce)+') scale(.76)'
 rig.setAttribute('transform',pose)
 guard.setAttribute('transform',pose)
 for(const wheel of wheels)wheel.setAttribute('transform','rotate('+dist*18*360/circuit+')')
 const text=u<-.12?words[5].replace('%',town):town+' · '+action
 if(caption.textContent!==text)caption.textContent=text
 hands.forEach(el=>el.style.display='none')
 parcels.forEach(el=>el.style.display='none')
 // Orange cartons, green produce and blue wrapped goods retain their identities.
 function bay(side,k,exchange){
  const {node,legs,arm,hand}=crew[side],dir=side?-1:1
  const cx=144+offset+(side?301:107)*.76
  let x=cx,y=196+bounce
  let carried=false
  node.style.display='none'
  if(exchange){
   const time=u-(side ? .46 : 0)
   const loading=exchange==='in'
   if(time<=0 && loading || time>=2.12 && !loading)return
   if(time>0 && time<2.12){
    const walk=clamp(time/.84)-clamp((time-1.28)/.84)
    const approach=walk*1.5-.5*walk**3
    const target=cx-dir*48,off=side?780:-120
    const px=off+(target-off)*approach
    const phase=(px-off)*.063,step=Math.sin(phase)*Math.min(1,(1-walk)*6)
    const bob=Math.abs(step)*3
    // Reverse the same handoff for unloading. Lift over the rail, then settle.
    const transfer=loading?time:2.12-time
    const over=smooth((transfer-.67)/.31)
    const settle=smooth((transfer-.98)/.24)
    const reach=1-smooth((transfer-1.20)/.18)
    const level=(over-.45*settle)*reach
    const height=239-78*over+35*settle
    node.style.display=''
    node.setAttribute('transform','translate('+px+' '+(310-bob)+') scale('+dir*1.18+' 1.18)')
    legs.forEach((leg,j)=>leg.setAttribute('transform','rotate('+(step*(j?30:-30))+' 0 -35)'))
    const ex=4+reach*12+step*10*(1-reach), ey=-39-reach*10-level*31
    arm.setAttribute('d','M-3 -62L'+ex+' '+ey)
    hand.setAttribute('d','M'+ex+' '+ey+'L'+(ex+reach*19)+' '+(ey+14-reach*21-level*12))
    carried=transfer<.98
    if(transfer<1.22){x=px+dir*48;y=height-bob}
   }
  }
  const el=carried?hands[k]:parcels[k]
  el.style.display=''
  el.setAttribute('transform','translate('+(x-39.68)+' '+(y-31.36)+') scale(1.28)')
 }
 bay(0,i===0||i===3?0:1,['out','in','out','in'][i])
 bay(1,2,[null,null,'out','in'][i])
}
let elapsed=.78,previous,frame,visible=false,stopped=false
function tick(now){
 if(previous!==undefined)elapsed=(elapsed+Math.min(.08,(now-previous)/1000))%period
 previous=now
 draw(elapsed)
 frame=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(frame)
 previous=undefined
 if(visible&&!stopped&&!document.hidden)frame=requestAnimationFrame(tick)
}
function stopRoute(value){
 stopped=value
 playRoute.textContent=value?'▶':'Ⅱ'
 playRoute.setAttribute('aria-label',(value?words[3]:words[2])+' · '+words[4])
 sync()
}
function preference(){
 if(motion.matches)elapsed=stops[1][3]+2.13
 draw(elapsed)
 stopRoute(motion.matches)
}
playRoute.onclick=()=>stopRoute(!stopped)
preference()
motion.addEventListener('change',preference)
new IntersectionObserver(([entry])=>{
 visible=entry.intersectionRatio>=.35
 sync()
},{threshold:[0,.35]}).observe(map)
document.addEventListener('visibilitychange',sync)
document.querySelectorAll('.mini').forEach((e,i)=>e.innerHTML=svg(600,250,g(12,200,1,truck([0,1,2],!!i)),i?words[16]:words[15]))
// Both illustrations use the same freight symbols as the route animation.
const supplier=g(40,145,.95,building(0))+g(182,145,1.08,person(navy))+g(221,103,.83,stack(0))+g(333,103,.83,pack(1))
const haulier=g(42,145,.78,tree)+g(93,129,.42,truck([1,0]))+g(375,145,1.05,person(orange))
document.querySelectorAll('.art').forEach((el,i)=>{
 el.innerHTML=svg(420,164,dot(280,84,71,'#d2ecfa')+g(317,44,.57,cloud)+
 path('M12 145Q78 91 171 122T401 145Z','#c0dfec')+box(10,145,400,5,'#96becf',2)+(i?haulier:supplier),'')
})

const menu = $('.menu')
const nav = $('nav')
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? words[1] : words[14])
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

// An existing frame can hold an unsent draft. Never reload it on reconnect.
const offline = $('#offline')
const retry = $('#offline button')
const cachedPage = document.documentElement.hasAttribute('data-offline')
const hasWorkspace = () => !!$('#shipment iframe:not([inert])')
function connectionChanged() {
  offline.hidden = navigator.onLine && (!cachedPage || hasWorkspace())
  retry.hidden = hasWorkspace()
}
function reconnect() {
  if (hasWorkspace()) connectionChanged()
  else location.reload()
}
retry.onclick = reconnect
addEventListener('online', reconnect)
addEventListener('offline', connectionChanged)
addEventListener('pageshow', connectionChanged)
connectionChanged()

// Some devices report “online” through an outage and emit no reconnect event.
// Check only the public page, with a bounded backoff and no cookies.
async function checkConnection() {
  if (document.hidden || !navigator.onLine || hasWorkspace()) return
  try {
    const response = await fetch(location.pathname, {
      method: 'HEAD', cache: 'no-store', credentials: 'omit', redirect: 'error'
    })
    if (response.ok && !hasWorkspace()) reconnect()
  } catch {
    // Keep the manual retry control available.
  }
}
if (cachedPage) {
  for (const delay of [4000, 12000, 30000]) setTimeout(checkConnection, delay)
  document.addEventListener('visibilitychange', checkConnection)
}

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
