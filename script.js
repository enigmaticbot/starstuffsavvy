// =============================================
// UTILITIES
// =============================================
const $ = id => document.getElementById(id);

function escapeHtml(text) {
  const d = document.createElement('div');
  d.textContent = text ?? '';
  return d.innerHTML;
}

function debounce(fn, delay = 250) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

function truncate(text, max = 120) {
  if (!text) return '';
  return text.length <= max ? text : `${text.slice(0, max).trim()}…`;
}

const FALLBACK_IMAGE = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Messier_83_-_Hubble_WFC3.jpg/640px-Messier_83_-_Hubble_WFC3.jpg';

function bindImageFallback(img) {
  img.addEventListener('error', () => {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = 'true';
    img.src = FALLBACK_IMAGE;
  }, { once: true });
}

// =============================================
// CUSTOM CURSOR TRAIL
// =============================================
function initCursorTrail() {
  if (window.innerWidth <= 700) return;
  const trail = $('cursor-trail');
  const dots = [];
  const NUM = 12;

  for (let i = 0; i < NUM; i++) {
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    const size = Math.max(2, 10 - i * 0.7);
    const alpha = (1 - i / NUM) * 0.7;
    const hue = i < 4 ? `rgba(103,232,249,${alpha})` : i < 8 ? `rgba(167,139,250,${alpha})` : `rgba(244,114,182,${alpha})`;
    dot.style.cssText = `width:${size}px;height:${size}px;background:${hue}`;
    trail.appendChild(dot);
    dots.push({ el: dot, x: 0, y: 0 });
  }

  let mx = 0, my = 0;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  function animateTrail() {
    let px = mx, py = my;
    dots.forEach((dot, i) => {
      dot.x += (px - dot.x) * (0.35 - i * 0.02);
      dot.y += (py - dot.y) * (0.35 - i * 0.02);
      dot.el.style.left = dot.x + 'px';
      dot.el.style.top = dot.y + 'px';
      px = dot.x; py = dot.y;
    });
    requestAnimationFrame(animateTrail);
  }
  animateTrail();
}

// =============================================
// TYPING EFFECT
// =============================================
function initTypingEffect() {
  const el = $('typingLogo');
  const text = 'STARSTUFF SAVVY';
  let i = 0;
  function type() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      i++;
      setTimeout(type, 80 + Math.random() * 40);
    }
  }
  setTimeout(type, 400);
}

// =============================================
// CARD TILT PARALLAX
// =============================================
function initCardTilt() {
  document.addEventListener('mousemove', e => {
    document.querySelectorAll('.cosmic-card, .event-card').forEach(card => {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (window.innerWidth * 0.5);
      const dy = (e.clientY - cy) / (window.innerHeight * 0.5);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.6) {
        const rx = dy * -6;
        const ry = dx * 6;
        card.style.transform = `translateY(-8px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.02)`;
        card.style.transition = 'transform 0.1s ease';
      } else {
        card.style.transform = '';
        card.style.transition = 'transform 0.4s ease';
      }
    });
  });
}

// =============================================
// STARFIELD CANVAS
// =============================================
const canvas = $('starfield');
const ctx = canvas.getContext('2d');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let stars = [], meteors = [], starfieldFrame = null, starfieldRunning = false;

function spawnMeteor() {
  meteors.push({
    x: Math.random() * window.innerWidth * 0.8,
    y: Math.random() * window.innerHeight * 0.3,
    len: Math.random() * 100 + 60,
    speed: Math.random() * 7 + 7,
    angle: Math.PI / 4 + Math.random() * 0.15,
    life: 1,
    color: Math.random() > 0.5 ? '103,232,249' : '167,139,250'
  });
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createStars(count = 220) {
  const w = window.innerWidth, h = window.innerHeight;
  const density = Math.round((w * h) / 10000);
  stars = Array.from({ length: Math.min(count, density) }, () => {
    const sz = Math.random();
    return {
      x: Math.random() * w, y: Math.random() * h,
      radius: sz < 0.55 ? Math.random() * 0.7 + 0.3 : sz < 0.88 ? Math.random() * 1.3 + 0.8 : Math.random() * 2.4 + 1.5,
      baseAlpha: Math.random() * 0.55 + 0.25,
      twinkleSpeed: Math.random() * 0.009 + 0.002,
      twinkleOffset: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.18 ? '255,220,170' : Math.random() < 0.36 ? '180,210,255' : '255,255,255',
    };
  });
}

function drawStar(star, t) {
  const a = Math.max(0.04, Math.min(1, star.baseAlpha + Math.sin(t * star.twinkleSpeed + star.twinkleOffset) * 0.25));
  if (star.radius > 1.5) {
    ctx.beginPath();
    const g = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.radius * 5);
    g.addColorStop(0, `rgba(${star.hue},${a})`);
    g.addColorStop(0.4, `rgba(${star.hue},${a * 0.35})`);
    g.addColorStop(1, `rgba(${star.hue},0)`);
    ctx.fillStyle = g;
    ctx.arc(star.x, star.y, star.radius * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(${star.hue},${a})`;
  ctx.fill();
}

function drawMeteors() {
  meteors = meteors.filter(m => m.life > 0);
  meteors.forEach(m => {
    const tx = m.x - Math.cos(m.angle) * m.len, ty = m.y - Math.sin(m.angle) * m.len;
    const g = ctx.createLinearGradient(tx, ty, m.x, m.y);
    g.addColorStop(0, `rgba(${m.color},0)`);
    g.addColorStop(0.6, `rgba(${m.color},${m.life * 0.45})`);
    g.addColorStop(1, `rgba(255,255,255,${m.life * 0.85})`);
    ctx.strokeStyle = g; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(m.x, m.y); ctx.stroke();
    m.x += Math.cos(m.angle) * m.speed;
    m.y += Math.sin(m.angle) * m.speed;
    m.life -= 0.017;
  });
}

function drawStars(ts) {
  if (!starfieldRunning) return;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  stars.forEach(s => drawStar(s, ts));
  drawMeteors();
  if (!prefersReducedMotion && Math.random() < 0.004) spawnMeteor();
  starfieldFrame = requestAnimationFrame(drawStars);
}

function startStarfield() { if (starfieldRunning || prefersReducedMotion) return; starfieldRunning = true; starfieldFrame = requestAnimationFrame(drawStars); }
function stopStarfield() { starfieldRunning = false; if (starfieldFrame) cancelAnimationFrame(starfieldFrame); }

function initStarfield() {
  resizeCanvas(); createStars();
  if (prefersReducedMotion) { stars.forEach(s => drawStar(s, 0)); return; }
  startStarfield();
  document.addEventListener('visibilitychange', () => document.hidden ? stopStarfield() : startStarfield());
}

window.addEventListener('resize', debounce(() => {
  resizeCanvas(); createStars(); meteors = [];
  if (prefersReducedMotion) { ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); stars.forEach(s => drawStar(s, 0)); }
}, 150));

// =============================================
// TAB SWITCHING
// =============================================
function switchTab(tabName, trigger) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.toggle('active', t.id === tabName));
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  if (tabName === 'news' && !allNews.length) loadNews();
  if (tabName === 'events') renderEvents();
  if (tabName === 'scale') initScale();
}

// =============================================
// COSMIC OBJECTS — Real NASA/ESA images
// =============================================
const cosmicObjects = [
  {
    name: 'Black Hole',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Black_hole_-_Messier_87_crop_max_res.jpg/640px-Black_hole_-_Messier_87_crop_max_res.jpg',
    description: 'The first-ever image of a black hole — M87*, 6.5 billion solar masses, captured by the Event Horizon Telescope in 2019.',
    link: 'https://en.wikipedia.org/wiki/Black_hole',
    credit: 'EHT Collaboration'
  },
  {
    name: 'Neutron Star',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Chandra_image_of_Cassiopeia_A.jpg/640px-Chandra_image_of_Cassiopeia_A.jpg',
    description: 'The neutron star in Cassiopeia A, remnant of a supernova explosion, imaged in X-ray by NASA\'s Chandra Observatory.',
    link: 'https://en.wikipedia.org/wiki/Neutron_star',
    credit: 'NASA/CXC'
  },
  {
    name: 'Nebula',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Pillars_of_creation_2014_HST_WFC3-UVIS_full-res_denoised.jpg/480px-Pillars_of_creation_2014_HST_WFC3-UVIS_full-res_denoised.jpg',
    description: 'The Pillars of Creation in the Eagle Nebula — stellar nurseries where new stars are actively forming from gas and dust.',
    link: 'https://en.wikipedia.org/wiki/Pillars_of_Creation',
    credit: 'NASA/ESA/Hubble'
  },
  {
    name: 'Quasar',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Illustration_of_a_quasar.jpg/640px-Illustration_of_a_quasar.jpg',
    description: 'Quasi-stellar objects powered by supermassive black holes, outshining entire galaxies. Some are 100 trillion times brighter than the Sun.',
    link: 'https://en.wikipedia.org/wiki/Quasar',
    credit: 'ESA/Hubble'
  },
  {
    name: 'Dark Matter',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/HST-SM4.jpeg/640px-HST-SM4.jpeg',
    description: 'Invisible matter making up ~27% of the universe. Detected only through gravitational lensing effects on light from distant galaxies.',
    link: 'https://en.wikipedia.org/wiki/Dark_matter',
    credit: 'NASA/ESA'
  },
  {
    name: 'Pulsar',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Vela_Pulsar_jet.jpg/640px-Vela_Pulsar_jet.jpg',
    description: 'The Vela Pulsar — a rapidly spinning neutron star firing a beam of X-rays, imaged by NASA\'s Chandra X-ray Observatory.',
    link: 'https://en.wikipedia.org/wiki/Pulsar',
    credit: 'NASA/CXC/PSU'
  },
  {
    name: 'Event Horizon',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Black_hole_-_Messier_87_crop_max_res.jpg/640px-Black_hole_-_Messier_87_crop_max_res.jpg',
    description: 'The luminous ring around M87* is photons orbiting the event horizon — the point of no return where escape velocity exceeds light speed.',
    link: 'https://en.wikipedia.org/wiki/Event_horizon',
    credit: 'EHT Collaboration'
  },
  {
    name: 'Supernova',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Crab_Nebula.jpg/600px-Crab_Nebula.jpg',
    description: 'The Crab Nebula — debris from a supernova explosion observed in 1054 AD, now spanning 11 light-years and expanding at 1,500 km/s.',
    link: 'https://en.wikipedia.org/wiki/Crab_Nebula',
    credit: 'NASA/ESA/Hubble'
  },
  {
    name: 'Gamma-Ray Burst',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Artist%27s_impression_of_a_gamma-ray_burst.jpg/640px-Artist%27s_impression_of_a_gamma-ray_burst.jpg',
    description: 'The most energetic explosions in the universe — releasing more energy in seconds than the Sun will in its entire 10-billion-year lifetime.',
    link: 'https://en.wikipedia.org/wiki/Gamma-ray_burst',
    credit: 'ESO/A. Roquette'
  },
  {
    name: 'Magnetar',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Magnetar_Soft_Gamma_Repeater_illustration.jpg/640px-Magnetar_Soft_Gamma_Repeater_illustration.jpg',
    description: 'A neutron star with an extraordinarily powerful magnetic field — 1,000 times stronger than an ordinary neutron star and quadrillions times Earth\'s.',
    link: 'https://en.wikipedia.org/wiki/Magnetar',
    credit: 'NASA/Goddard'
  },
  {
    name: 'Exoplanet',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Exoplanet_Comparison_55_Cancri_e.png/640px-Exoplanet_Comparison_55_Cancri_e.png',
    description: 'Over 5,500 confirmed exoplanets orbit other stars. TRAPPIST-1 hosts 7 Earth-sized worlds, three within the habitable zone.',
    link: 'https://en.wikipedia.org/wiki/Exoplanet',
    credit: 'NASA/JPL-Caltech'
  },
  {
    name: 'Dark Energy',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/CMB_Timeline300_no_WMAP.jpg/640px-CMB_Timeline300_no_WMAP.jpg',
    description: 'An unknown repulsive force driving the accelerating expansion of the universe, comprising ~68% of all energy in existence.',
    link: 'https://en.wikipedia.org/wiki/Dark_energy',
    credit: 'NASA/WMAP'
  }
];

function loadCosmicObjects() {
  const grid = $('cosmicGrid');
  grid.innerHTML = cosmicObjects.map((obj, i) => `
    <article class="cosmic-card glass-card" style="animation-delay:${i * 55}ms" role="listitem">
      <div class="cosmic-image">
        <img src="${escapeHtml(obj.image)}" alt="${escapeHtml(obj.name)}" loading="lazy">
        <span class="nasa-badge">${escapeHtml(obj.credit)}</span>
      </div>
      <div class="cosmic-content">
        <h3>${escapeHtml(obj.name)}</h3>
        <p>${escapeHtml(obj.description)}</p>
        <a href="${escapeHtml(obj.link)}" target="_blank" rel="noopener noreferrer" class="learn-link">Explore More →</a>
      </div>
    </article>
  `).join('');
  grid.querySelectorAll('img').forEach(bindImageFallback);
}

function randomHeroObject() {
  const pick = cosmicObjects[Math.floor(Math.random() * cosmicObjects.length)];
  const n = $('heroObjectName'), d = $('heroObjectDesc');
  n.classList.add('hero-updating'); d.classList.add('hero-updating');
  setTimeout(() => {
    n.textContent = pick.name; d.textContent = pick.description;
    n.classList.remove('hero-updating'); d.classList.remove('hero-updating');
  }, 200);
}

// =============================================
// PLANETS — Real NASA/Wikipedia images
// =============================================
const planets = {
  Earth: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/The_Earth_seen_from_Apollo_17.jpg/600px-The_Earth_seen_from_Apollo_17.jpg',
    gravity:'1g (9.8 m/s²)',moons:'1',atmosphere:'Nitrogen & Oxygen',
    day:'24 Hours',year:'365 Earth Days',temperature:'15°C avg',
    fact:'Earth is the only known planet capable of supporting life — and it has liquid water on the surface, unique in our solar system.',
    tag:'HOME WORLD',credit:'NASA/Apollo 17'
  },
  Mercury: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Mercury_in_color_-_Prockter07-edit1.jpg/600px-Mercury_in_color_-_Prockter07-edit1.jpg',
    gravity:'0.38g (3.7 m/s²)',moons:'0',atmosphere:'Negligible',
    day:'59 Earth Days',year:'88 Earth Days',temperature:'167°C avg',
    fact:'A single day on Mercury (sunrise to sunrise) lasts 176 Earth days — longer than its entire year of 88 days.',
    tag:'FASTEST ORBIT',credit:'NASA/MESSENGER'
  },
  Venus: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Venus-real_color.jpg/600px-Venus-real_color.jpg',
    gravity:'0.91g (8.9 m/s²)',moons:'0',atmosphere:'Dense CO₂',
    day:'243 Earth Days',year:'225 Earth Days',temperature:'464°C avg',
    fact:'Venus rotates backwards (retrograde) and its atmospheric pressure is 92× Earth\'s — enough to crush an unprotected spacecraft.',
    tag:'HOTTEST PLANET',credit:'NASA/Mariner 10'
  },
  Mars: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/OSIRIS_Mars_true_color.jpg/600px-OSIRIS_Mars_true_color.jpg',
    gravity:'0.38g (3.7 m/s²)',moons:'2',atmosphere:'Mostly CO₂',
    day:'24.6 Hours',year:'687 Earth Days',temperature:'-63°C avg',
    fact:'Olympus Mons on Mars is 22 km tall — nearly 3× Mount Everest\'s height and the largest volcano in the solar system.',
    tag:'THE RED PLANET',credit:'ESA/OSIRIS'
  },
  Jupiter: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Jupiter_and_its_shrunken_Great_Red_Spot.jpg/600px-Jupiter_and_its_shrunken_Great_Red_Spot.jpg',
    gravity:'2.36g (24.8 m/s²)',moons:'95+',atmosphere:'Hydrogen & Helium',
    day:'10 Hours',year:'12 Earth Years',temperature:'-145°C avg',
    fact:'Jupiter\'s Great Red Spot is a storm that has raged for over 350 years — though it has been shrinking, it\'s still wider than Earth.',
    tag:'LARGEST PLANET',credit:'NASA/Hubble'
  },
  Saturn: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Saturn_during_Equinox.jpg/600px-Saturn_during_Equinox.jpg',
    gravity:'0.91g (10.4 m/s²)',moons:'146+',atmosphere:'Hydrogen Rich',
    day:'10.7 Hours',year:'29 Earth Years',temperature:'-178°C avg',
    fact:'Saturn\'s rings are 282,000 km wide but only ~10m to 1km thick. The planet is less dense than water — it would float.',
    tag:'RINGED GIANT',credit:'NASA/Cassini'
  },
  Uranus: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Uranus2.jpg/600px-Uranus2.jpg',
    gravity:'0.89g (8.7 m/s²)',moons:'27+',atmosphere:'Methane Rich',
    day:'17 Hours',year:'84 Earth Years',temperature:'-224°C avg',
    fact:'Uranus rotates on its side at 98° — possibly knocked over by a planet-sized impactor early in the solar system\'s history.',
    tag:'SIDEWAYS WORLD',credit:'NASA/Voyager 2'
  },
  Neptune: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Neptune_Full.jpg/600px-Neptune_Full.jpg',
    gravity:'1.12g (11.2 m/s²)',moons:'14+',atmosphere:'Hydrogen & Methane',
    day:'16 Hours',year:'165 Earth Years',temperature:'-214°C avg',
    fact:'Neptune\'s winds reach 2,100 km/h — the fastest in the solar system. Its moon Triton orbits backwards and is slowly spiraling inward.',
    tag:'STRONGEST WINDS',credit:'NASA/Voyager 2'
  },
  Pluto: {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Pluto_in_True_Color_-_High-Res.jpg/600px-Pluto_in_True_Color_-_High-Res.jpg',
    gravity:'0.06g (0.6 m/s²)',moons:'5',atmosphere:'Thin Nitrogen',
    day:'6.4 Earth Days',year:'248 Earth Years',temperature:'-229°C avg',
    fact:'Pluto has a heart-shaped nitrogen ice plain called Tombaugh Regio. New Horizons revealed mountains of water ice 3,500m tall.',
    tag:'DWARF PLANET',credit:'NASA/New Horizons'
  }
};

function renderPlanetPanel(name, data) {
  const stats = [['Gravity',data.gravity],['Moons',data.moons],['Atmosphere',data.atmosphere],['Day Length',data.day],['Year Length',data.year],['Temperature',data.temperature]];
  return `
    <article class="planet-panel glass-card">
      <img src="${escapeHtml(data.image)}" alt="${escapeHtml(name)}" loading="lazy">
      <div class="planet-info">
        <h2>${escapeHtml(name)}</h2>
        ${stats.map(([l,v]) => `<div class="planet-stat"><strong>${l}:</strong> ${escapeHtml(v)}</div>`).join('')}
        <div class="planet-tag">${escapeHtml(data.tag)}</div>
        <div class="fact-box"><h4>FUN FACT</h4><p>${escapeHtml(data.fact)}</p></div>
        <div style="margin-top:10px;font-family:var(--font-mono);font-size:.65rem;color:rgba(103,232,249,0.4);letter-spacing:1px">${escapeHtml(data.credit)}</div>
      </div>
    </article>`;
}

function comparePlanet(selected, trigger) {
  document.querySelectorAll('.planet-pill').forEach(b => b.classList.toggle('active', b.dataset.planet === selected));
  const display = $('comparisonDisplay');
  const other = planets[selected];
  if (!other) return;
  display.classList.add('updating');
  requestAnimationFrame(() => {
    display.innerHTML = renderPlanetPanel('Earth', planets.Earth) + renderPlanetPanel(selected, other);
    display.querySelectorAll('img').forEach(bindImageFallback);
    requestAnimationFrame(() => display.classList.remove('updating'));
  });
}

// =============================================
// QUIZ — Real constellation images
// =============================================
const quizData = [
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Orion_constellation_map.svg/640px-Orion_constellation_map.svg.png',
    question: 'Which constellation is known as "The Hunter," featuring the famous three-star belt?',
    options: ['Orion', 'Pegasus', 'Lyra', 'Cygnus'],
    correct: 0,
    info: 'Orion is one of the most recognizable constellations. His three-star belt (Alnitak, Alnilam, Mintaka) has been used for navigation for thousands of years.'
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/CassiopeiaStarMap.png/640px-CassiopeiaStarMap.png',
    question: 'Which constellation forms a distinctive W shape in the northern sky?',
    options: ['Cassiopeia', 'Draco', 'Hydra', 'Phoenix'],
    correct: 0,
    info: 'Cassiopeia is a circumpolar constellation — visible year-round from the Northern Hemisphere. Its W shape represents a queen sitting on her throne.'
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Ursa_Minor_constellation_map.svg/640px-Ursa_Minor_constellation_map.svg.png',
    question: 'Which constellation contains Polaris, the North Star, at the tip of its tail?',
    options: ['Ursa Minor', 'Ursa Major', 'Lyra', 'Draco'],
    correct: 0,
    info: 'Polaris sits almost directly above Earth\'s north pole, appearing nearly stationary while other stars rotate around it — invaluable for navigation for millennia.'
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f4/Scorpius_constellation_map.svg/640px-Scorpius_constellation_map.svg.png',
    question: 'Which zodiac constellation resembles a scorpion, marked by the red supergiant Antares?',
    options: ['Scorpius', 'Gemini', 'Virgo', 'Aquila'],
    correct: 0,
    info: 'Scorpius is one of the most vivid constellations. Antares (its "heart") is a red supergiant 700× the Sun\'s diameter — it would engulf Mars if placed at our Sun\'s position.'
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Lyra_constellation_map.svg/640px-Lyra_constellation_map.svg.png',
    question: 'Which small but bright constellation contains Vega, the 5th brightest star in the night sky?',
    options: ['Lyra', 'Cygnus', 'Aquila', 'Corona Borealis'],
    correct: 0,
    info: 'Lyra represents the harp of Orpheus. Vega was Earth\'s north pole star 14,000 years ago and will be again in 12,000 years due to axial precession.'
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Andromeda_constellation_map.svg/640px-Andromeda_constellation_map.svg.png',
    question: 'Which constellation houses the Andromeda Galaxy — the most distant object visible to the naked eye?',
    options: ['Andromeda', 'Perseus', 'Triangulum', 'Aries'],
    correct: 0,
    info: 'The Andromeda Galaxy (M31) is 2.537 million light-years away. It\'s on a collision course with the Milky Way, set to merge in ~4.5 billion years.'
  }
];

let currentQuestion = 0, score = 0, streak = 0, quizFinished = false;

function updateQuizScoreboard() {
  $('scoreValue').textContent = score;
  $('streakValue').textContent = streak;
  $('questionNumber').textContent = Math.min(currentQuestion + 1, quizData.length);
}

function resetQuiz() {
  currentQuestion = 0; score = 0; streak = 0; quizFinished = false;
  const btn = $('nextBtn');
  btn.textContent = 'Next Question'; btn.hidden = true;
  $('quizResult').classList.remove('visible');
  updateQuizScoreboard(); loadQuiz();
}

function loadQuiz() {
  const q = quizData[currentQuestion];
  $('quizImage').innerHTML = `<img src="${escapeHtml(q.image)}" alt="Star map" loading="lazy">`;
  bindImageFallback($('quizImage').querySelector('img'));
  $('quizQuestion').textContent = q.question;
  const opts = $('quizOptions');
  opts.innerHTML = q.options.map((o,i) => `<button type="button" class="option-btn" data-index="${i}">${escapeHtml(o)}</button>`).join('');
  opts.querySelectorAll('.option-btn').forEach(btn => {
    btn.addEventListener('click', () => selectAnswer(Number(btn.dataset.index), q.correct, q.info));
  });
  $('nextBtn').hidden = true;
}

function selectAnswer(selected, correct, info) {
  if (quizFinished) return;
  document.querySelectorAll('.option-btn').forEach((btn, i) => {
    btn.disabled = true;
    btn.classList.toggle('selected', i === selected);
    btn.classList.toggle('correct', i === correct);
    btn.classList.toggle('incorrect', i === selected && selected !== correct);
  });
  const isCorrect = selected === correct;
  streak = isCorrect ? streak + 1 : 0;
  score += isCorrect ? 1 : 0;
  updateQuizScoreboard();
  const result = $('quizResult');
  result.innerHTML = isCorrect
    ? `✅ Correct! <br><br>${escapeHtml(info)}`
    : `❌ Incorrect — the answer was <strong>${escapeHtml(quizData[currentQuestion].options[correct])}</strong>.<br><br>${escapeHtml(info)}`;
  result.classList.add('visible');
  const btn = $('nextBtn');
  btn.textContent = currentQuestion >= quizData.length - 1 ? 'See Results' : 'Next Question';
  btn.hidden = false;
}

function showQuizResults() {
  quizFinished = true;
  let rank = 'Space Cadet 🚀';
  if (score === quizData.length) rank = 'Cosmic Commander 🌌';
  else if (score >= 4) rank = 'Orbital Explorer 🛸';
  else if (score >= 2) rank = 'Star Navigator 🌟';
  $('quizImage').innerHTML = '';
  $('quizQuestion').textContent = `Final Score: ${score} / ${quizData.length}`;
  $('quizOptions').innerHTML = `<h2 class="quiz-rank">${rank}</h2>`;
  $('quizResult').innerHTML = score === quizData.length ? '🎉 Perfect score — you truly know your constellations!' : `You got ${score} right. Hit restart to beat your score!`;
  $('quizResult').classList.add('visible');
  const btn = $('nextBtn');
  btn.textContent = 'Restart Quiz'; btn.hidden = false;
}

function loadNextQuestion() {
  if (quizFinished) { resetQuiz(); return; }
  if (currentQuestion >= quizData.length - 1) { showQuizResults(); return; }
  currentQuestion++;
  $('quizResult').classList.remove('visible');
  updateQuizScoreboard(); loadQuiz();
}

// =============================================
// NEWS
// =============================================
let allNews = [], newsLoading = false;

function renderNewsSkeleton(count = 6) {
  return Array.from({length:count}, () => `
    <div class="news-card glass-card skeleton-card">
      <div class="skeleton skeleton-image"></div>
      <div class="news-content"><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line short"></div></div>
    </div>`).join('');
}

async function loadNews() {
  if (newsLoading) return;
  const grid = $('newsGrid');
  newsLoading = true; grid.innerHTML = renderNewsSkeleton();
  try {
    const res = await fetch('https://api.spaceflightnewsapi.net/v4/articles?limit=9');
    if (!res.ok) throw new Error('failed');
    const data = await res.json();
    allNews = data.results ?? [];
    displayNews(allNews);
  } catch {
    grid.innerHTML = `<p class="empty-state">Failed to load news feed. <button type="button" class="text-btn" onclick="loadNews()">Try again</button></p>`;
  } finally { newsLoading = false; }
}

function displayNews(news) {
  const grid = $('newsGrid');
  if (!news.length) { grid.innerHTML = '<p class="empty-state">No articles match your search.</p>'; return; }
  grid.innerHTML = news.map((a, i) => `
    <article class="news-card glass-card" style="animation-delay:${i * 50}ms">
      <img src="${escapeHtml(a.image_url || FALLBACK_IMAGE)}" alt="" loading="lazy">
      <div class="news-content">
        <h3>${escapeHtml(a.title)}</h3>
        <p>${escapeHtml(truncate(a.summary, 120))}</p>
        <a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer" class="learn-link">Read More →</a>
      </div>
    </article>`).join('');
  grid.querySelectorAll('img').forEach(bindImageFallback);
}

function filterNews() {
  const kw = $('newsFilter').value.trim().toLowerCase();
  if (!allNews.length) return;
  displayNews(allNews.filter(a => `${a.title} ${a.summary ?? ''}`.toLowerCase().includes(kw)));
}
const debouncedFilterNews = debounce(filterNews, 200);

// =============================================
// SIMULATIONS
// =============================================
const gravityData = {Mercury:0.376,Venus:0.904,Earth:1.000,Mars:0.379,Jupiter:2.528,Saturn:1.065,Uranus:0.886,Neptune:1.137};
const G = 6.674e-11, c = 2.998e8, SOLAR_MASS = 1.989e30;

function calculateWeight() {
  const w = parseFloat($('earthWeight').value);
  const r = $('weightResults');
  if (isNaN(w) || w <= 0) { r.innerHTML = '<p class="sim-hint">Enter a positive weight in kg.</p>'; return; }
  r.innerHTML = Object.entries(gravityData).map(([p, g]) => `
    <div class="result-item"><span>${escapeHtml(p)}</span><span>${(w * g).toFixed(1)} kg</span></div>`).join('');
}

function schwarzschildRadius(sm) { return (2 * G * sm * SOLAR_MASS) / (c * c) / 1000; }
function hawkingTemperature(sm) {
  const hbar = 1.055e-34, kB = 1.381e-23, M = sm * SOLAR_MASS;
  const T = (hbar * Math.pow(c, 3)) / (8 * Math.PI * G * M * kB);
  if (T < 1e-6) return `${(T * 1e9).toExponential(2)} nK`;
  if (T < 1e-3) return `${(T * 1e6).toExponential(2)} μK`;
  return `${T.toExponential(2)} K`;
}
function timeDilationFactor(sm) {
  const rf = 1 + 0.6 / Math.log10(sm + 2);
  return (1 / Math.sqrt(Math.max(1 - 1/rf, 1e-9))).toFixed(2);
}

function simulateBlackHole() {
  const mass = parseFloat($('blackHoleMass').value);
  const r = $('blackHoleResults');
  if (isNaN(mass) || mass <= 0) { r.innerHTML = '<p class="sim-hint">Enter a positive mass in solar masses.</p>'; return; }
  const rs = schwarzschildRadius(mass);
  const rsD = rs < 1 ? `${(rs * 1000).toFixed(1)} m` : `${rs.toFixed(2)} km`;
  const type = mass < 10 ? 'Stellar Black Hole' : mass < 1000 ? 'Intermediate Black Hole' : 'Supermassive Black Hole';
  const rows = [
    ['Classification', type],
    ['Schwarzschild Radius', rsD],
    ['Escape Velocity (at 2×rs)', `${Math.round(c / Math.sqrt(2) / 1000).toLocaleString()} km/s`],
    ['Time Dilation Factor', `${timeDilationFactor(mass)}×`],
    ['Hawking Temperature', hawkingTemperature(mass)],
  ];
  r.innerHTML = rows.map(([l,v]) => `<div class="result-item"><span>${escapeHtml(l)}</span><span>${escapeHtml(String(v))}</span></div>`).join('');
}

// ── Moon Phase ──────────────────────────────
function getMoonPhase() {
  const now = new Date();
  const known = new Date(2000, 0, 6, 18, 14); // known new moon
  const synodic = 29.53058867;
  const days = (now - known) / 86400000;
  const phase = ((days % synodic) + synodic) % synodic;
  const illumination = Math.round((1 - Math.cos((phase / synodic) * 2 * Math.PI)) / 2 * 100);

  let name, emoji;
  if (phase < 1.85) { name = 'New Moon'; emoji = '🌑'; }
  else if (phase < 7.38) { name = 'Waxing Crescent'; emoji = '🌒'; }
  else if (phase < 9.22) { name = 'First Quarter'; emoji = '🌓'; }
  else if (phase < 14.77) { name = 'Waxing Gibbous'; emoji = '🌔'; }
  else if (phase < 16.61) { name = 'Full Moon'; emoji = '🌕'; }
  else if (phase < 22.15) { name = 'Waning Gibbous'; emoji = '🌖'; }
  else if (phase < 23.99) { name = 'Last Quarter'; emoji = '🌗'; }
  else { name = 'Waning Crescent'; emoji = '🌘'; }

  return { name, emoji, illumination, age: Math.round(phase) };
}

function renderMoon() {
  const { name, emoji, illumination, age } = getMoonPhase();
  const moonVis = $('moonVisual');
  // Draw moon illumination visually
  const dark = 1 - illumination / 100;
  moonVis.style.background = `radial-gradient(circle at ${30 + dark * 40}% 30%,#e8e0d0,#b0a898)`;
  moonVis.style.boxShadow = illumination > 50 ? `0 0 30px rgba(232,224,208,0.35)` : `0 0 8px rgba(232,224,208,0.1)`;
  $('moonResults').innerHTML = `
    <div style="font-size:3rem;margin-bottom:8px">${emoji}</div>
    <div class="moon-phase-name">${escapeHtml(name)}</div>
    <div class="moon-illumination">${illumination}% Illuminated · Day ${age} of cycle</div>
    <div class="result-item" style="margin-top:16px"><span>Next Full Moon</span><span>${getNextFullMoon()}</span></div>
    <div class="result-item"><span>Lunar Cycle</span><span>29.53 days</span></div>
  `;
}

function getNextFullMoon() {
  const known = new Date(2000, 0, 6, 18, 14);
  const synodic = 29.53058867 * 86400000;
  let next = new Date(known.getTime() + 14.77 * 86400000);
  while (next < new Date()) next = new Date(next.getTime() + synodic);
  return next.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Light Travel Time ──────────────────────
const AU_KM = 149597870.7;
const C_KM_S = 299792.458;

function calculateLightTime() {
  const au = parseFloat($('lightDist').value);
  const r = $('lightResults');
  if (isNaN(au) || au <= 0) { r.innerHTML = '<p class="sim-hint">Enter a distance in AU.</p>'; return; }
  const km = au * AU_KM;
  const seconds = km / C_KM_S;
  let timeStr;
  if (seconds < 60) timeStr = `${seconds.toFixed(2)} seconds`;
  else if (seconds < 3600) timeStr = `${(seconds / 60).toFixed(2)} minutes`;
  else if (seconds < 86400) timeStr = `${(seconds / 3600).toFixed(2)} hours`;
  else if (seconds < 31557600) timeStr = `${(seconds / 86400).toFixed(2)} days`;
  else timeStr = `${(seconds / 31557600).toFixed(4)} years`;

  r.innerHTML = `
    <div class="result-item"><span>Distance</span><span>${km.toExponential(3)} km</span></div>
    <div class="result-item"><span>Light Travel Time</span><span>${timeStr}</span></div>
    <div class="result-item"><span>In AU</span><span>${au.toFixed(4)} AU</span></div>
  `;
}

function setAU(val) {
  $('lightDist').value = val;
  calculateLightTime();
}

// =============================================
// COSMIC SCALE COMPARATOR
// =============================================
const scaleObjects = {
  'Electron': { radius: 2.82e-15, color: '#67e8f9', desc: 'Classical electron radius' },
  'Proton': { radius: 8.5e-16, color: '#a78bfa', desc: 'Proton radius (~0.85 fm)' },
  'DNA strand': { radius: 1e-9, color: '#4ade80', desc: 'About 2nm wide' },
  'Bacterium': { radius: 1e-6, color: '#86efac', desc: 'Typical bacterial cell' },
  'Human': { radius: 0.9, color: '#fbbf24', desc: 'Average adult height ~1.8m' },
  'Mount Everest': { radius: 4440, color: '#f97316', desc: '8,849m above sea level' },
  'Earth': { radius: 6371000, color: '#3b82f6', desc: '6,371 km radius' },
  'Moon': { radius: 1737000, color: '#cbd5e1', desc: '1,737 km radius' },
  'Mars': { radius: 3390000, color: '#ef4444', desc: '3,390 km radius' },
  'Jupiter': { radius: 71492000, color: '#f59e0b', desc: '71,492 km radius' },
  'Sun': { radius: 696340000, color: '#fde68a', desc: '696,340 km radius' },
  'Sirius': { radius: 1.19e9, color: '#e0f2fe', desc: '1.7× Sun\'s radius' },
  'Rigel': { radius: 5.6e10, color: '#bae6fd', desc: '~79× Sun\'s radius' },
  'Betelgeuse': { radius: 8.7e11, color: '#fca5a5', desc: '~764× Sun\'s radius' },
  'Canis Majoris (VY)': { radius: 9.88e11, color: '#f87171', desc: 'One of the largest known stars' },
  'Milky Way': { radius: 4.73e20, color: '#c4b5fd', desc: '~100,000 light-years across' },
  'Observable Universe': { radius: 4.4e26, color: '#e879f9', desc: '46.5 billion light-years' },
};

let scaleInitialized = false;

function initScale() {
  if (scaleInitialized) return;
  scaleInitialized = true;
  const keys = Object.keys(scaleObjects);
  ['scaleA', 'scaleB'].forEach((id, idx) => {
    const sel = $(id);
    keys.forEach(k => {
      const opt = document.createElement('option');
      opt.value = k; opt.textContent = k;
      sel.appendChild(opt);
    });
    sel.value = idx === 0 ? 'Earth' : 'Sun';
  });
  updateScale();
}

function updateScale() {
  const a = scaleObjects[$('scaleA').value];
  const b = scaleObjects[$('scaleB').value];
  if (!a || !b) return;

  const bigger = a.radius > b.radius ? a : b;
  const smaller = a.radius < b.radius ? a : b;
  const ratio = bigger.radius / smaller.radius;

  const MAX_PX = 180, MIN_PX = 4;
  const bigPx = MAX_PX;
  const smallPx = Math.max(MIN_PX, Math.min(MAX_PX, bigPx / Math.pow(ratio, 0.4)));

  const aIsA = a.radius >= b.radius;
  const pxA = aIsA ? bigPx : smallPx;
  const pxB = aIsA ? smallPx : bigPx;

  $('scaleVisual').innerHTML = `
    <div class="scale-circle-wrap">
      <div class="scale-circle" id="circA" style="width:${pxA}px;height:${pxA}px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,0.3) 0%,${escapeHtml(a.color)} 40%,rgba(0,0,0,0.5) 100%)"></div>
      <span class="scale-label">${escapeHtml($('scaleA').value)}</span>
    </div>
    <div class="scale-circle-wrap">
      <div class="scale-circle" id="circB" style="width:${pxB}px;height:${pxB}px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,0.3) 0%,${escapeHtml(b.color)} 40%,rgba(0,0,0,0.5) 100%)"></div>
      <span class="scale-label">${escapeHtml($('scaleB').value)}</span>
    </div>
  `;

  const ratioStr = ratio >= 1e6 ? ratio.toExponential(2) : ratio >= 1000 ? Math.round(ratio).toLocaleString() : ratio.toFixed(2);
  const bigName = a.radius > b.radius ? $('scaleA').value : $('scaleB').value;
  const smallName = a.radius < b.radius ? $('scaleA').value : $('scaleB').value;

  $('scaleFacts').innerHTML = `
    <strong>${escapeHtml(bigName)}</strong> is <strong style="color:var(--accent)">${ratioStr}×</strong> larger than <strong>${escapeHtml(smallName)}</strong><br>
    <span style="font-size:.82rem;color:var(--text-secondary);font-family:var(--font-mono)">${escapeHtml($('scaleA').value)}: ${escapeHtml(a.desc)} &nbsp;|&nbsp; ${escapeHtml($('scaleB').value)}: ${escapeHtml(b.desc)}</span>
  `;
}

// =============================================
// UPCOMING SPACE EVENTS (real 2025-2026 dates)
// =============================================
const spaceEvents = [
  {
    title: 'Perseid Meteor Shower Peak',
    date: new Date('2025-08-12T02:00:00'),
    type: 'METEOR SHOWER',
    desc: 'Up to 100 meteors per hour at peak. Debris from Comet Swift-Tuttle burns up in Earth\'s atmosphere at 59 km/s.',
    color: '#67e8f9'
  },
  {
    title: 'Total Lunar Eclipse',
    date: new Date('2025-09-07T18:11:00'),
    type: 'LUNAR EVENT',
    desc: 'The Moon passes completely through Earth\'s shadow, turning red-orange — the "Blood Moon" effect from refracted sunlight.',
    color: '#f87171'
  },
  {
    title: 'Geminid Meteor Shower',
    date: new Date('2025-12-14T02:00:00'),
    type: 'METEOR SHOWER',
    desc: 'The most prolific meteor shower — 120+ meteors/hour from asteroid 3200 Phaethon, not a comet like most showers.',
    color: '#a78bfa'
  },
  {
    title: 'Mars at Opposition',
    date: new Date('2025-01-16T00:00:00'),
    type: 'PLANETARY EVENT',
    desc: 'Mars closest to Earth and fully illuminated by the Sun. Best viewing opportunity until 2027.',
    color: '#ef4444'
  },
  {
    title: 'Saturn at Opposition',
    date: new Date('2025-09-21T00:00:00'),
    type: 'PLANETARY EVENT',
    desc: 'Saturn at its closest and brightest, rings tilted favorably. Best time to observe through a telescope.',
    color: '#fbbf24'
  },
  {
    title: 'Quadrantid Meteor Shower',
    date: new Date('2026-01-03T14:00:00'),
    type: 'METEOR SHOWER',
    desc: 'Short but intense shower — peak lasts only 6 hours. Originates from asteroid 2003 EH1.',
    color: '#4ade80'
  },
  {
    title: 'Total Solar Eclipse (Atlantic)',
    date: new Date('2026-08-12T17:30:00'),
    type: 'SOLAR ECLIPSE',
    desc: 'Totality visible from Greenland, Iceland, Spain and North Africa. Duration up to 2 minutes 18 seconds.',
    color: '#fb923c'
  },
  {
    title: 'Leonid Meteor Shower',
    date: new Date('2025-11-17T05:00:00'),
    type: 'METEOR SHOWER',
    desc: 'Debris from Comet Tempel-Tuttle. Leonids are the fastest meteors — hitting the atmosphere at 71 km/s.',
    color: '#c4b5fd'
  }
];

let eventTimers = [];

function renderEvents() {
  eventTimers.forEach(t => clearInterval(t));
  eventTimers = [];

  const now = new Date();
  const sorted = [...spaceEvents].sort((a, b) => {
    const aDiff = Math.abs(a.date - now);
    const bDiff = Math.abs(b.date - now);
    return aDiff - bDiff;
  });

  const grid = $('eventsGrid');
  grid.innerHTML = sorted.map((ev, i) => {
    const past = ev.date < now;
    return `
      <div class="event-card glass-card ${past ? 'event-past' : ''}" style="animation-delay:${i * 60}ms">
        <div class="event-type" style="color:${escapeHtml(ev.color)}">${escapeHtml(ev.type)}</div>
        <div class="event-title">${escapeHtml(ev.title)}</div>
        <div class="event-desc">${escapeHtml(ev.desc)}</div>
        <div class="event-countdown" id="countdown-${i}">
          ${past ? '<span style="color:var(--text-secondary);font-family:var(--font-mono);font-size:.85rem">Event passed</span>' : renderCountdown(ev.date, true)}
        </div>
        <div style="margin-top:12px;font-family:var(--font-mono);font-size:.72rem;color:rgba(103,232,249,0.4)">
          ${ev.date.toLocaleDateString('en-US', {month:'long',day:'numeric',year:'numeric'})}
        </div>
      </div>`;
  }).join('');

  sorted.forEach((ev, i) => {
    if (ev.date > now) {
      const t = setInterval(() => {
        const el = $(`countdown-${i}`);
        if (el) el.innerHTML = renderCountdown(ev.date, false);
      }, 1000);
      eventTimers.push(t);
    }
  });
}

function renderCountdown(targetDate, isStatic) {
  const diff = targetDate - new Date();
  if (diff <= 0) return '<span style="color:var(--text-secondary);font-family:var(--font-mono);font-size:.85rem">Event passed</span>';

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  return `
    <div class="countdown-unit"><span class="countdown-num">${String(days).padStart(2,'0')}</span><span class="countdown-label">Days</span></div>
    <div class="countdown-unit"><span class="countdown-num">${String(hours).padStart(2,'0')}</span><span class="countdown-label">Hrs</span></div>
    <div class="countdown-unit"><span class="countdown-num">${String(mins).padStart(2,'0')}</span><span class="countdown-label">Min</span></div>
    <div class="countdown-unit"><span class="countdown-num">${String(secs).padStart(2,'0')}</span><span class="countdown-label">Sec</span></div>
  `;
}

// =============================================
// INIT
// =============================================
function initApp() {
  initStarfield();
  initTypingEffect();
  initCursorTrail();
  loadCosmicObjects();
  randomHeroObject();
  comparePlanet('Mercury');
  resetQuiz();
  calculateWeight();
  simulateBlackHole();
  renderMoon();
  calculateLightTime();

  $('newsFilter')?.addEventListener('input', debouncedFilterNews);

  // Init card tilt after DOM is ready
  setTimeout(initCardTilt, 500);
}

initApp();
