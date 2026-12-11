(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------
  // The little train follows one continuous SVG railway as the
  // visitor scrolls. Its artwork stays the same size on every
  // screen; only the rail path is stretched to fit the page.
  // ------------------------------------------------------------
  const main = $('#main');
  const railSvg = $('#railSvg');
  const railShadow = $('#railShadow');
  const railSleepers = $('#railSleepers');
  const railLeft = $('#railLeft');
  const railRight = $('#railRight');
  const railLine = $('#railLine');
  const pageTrain = $('#pageTrain');
  let railPath = null;
  let railLength = 0;
  let railAnchors = [];
  let stopDistances = [];
  let scrollFrame = 0;
  let railFrame = 0;
  let trainMotionFrame = 0;
  let trainDistance = null;
  let targetTrainDistance = 0;
  let lastTrainFrameTime = 0;

  function absoluteTop(element) {
    return element.getBoundingClientRect().top - main.getBoundingClientRect().top;
  }

  // Position the little elves beside the corresponding point on the route.
  // Their placement is recalculated when the page reflows or the viewport changes.
  const railElves = $$('.rail-elf');

  function positionRailElves() {
    if (!main || !railElves.length) return;
    const xScale = main.clientWidth / 1440;

    railElves.forEach((elf) => {
      const target = document.getElementById(elf.dataset.railTarget);
      if (!target) {
        elf.classList.remove('is-positioned');
        return;
      }

      const routeX = Number(elf.dataset.railX);
      const fraction = Number(elf.dataset.railFraction || 0.53);
      const width = elf.getBoundingClientRect().width || elf.offsetWidth || 72;
      const height = elf.getBoundingClientRect().height || elf.offsetHeight || width * 1.25;
      const side = elf.dataset.railSide || 'left';
      const gap = Number(elf.dataset.railGap || 18);
      const railX = routeX * xScale;
      const left = side === 'right' ? railX + gap : railX - width - gap;
      const anchorY = absoluteTop(target) + target.offsetHeight * fraction;

      // Let their feet sit just below the route line, like little trackside helpers.
      elf.style.left = `${Math.max(6, Math.min(main.clientWidth - width - 6, left))}px`;
      elf.style.top = `${Math.max(0, anchorY - height + 12)}px`;
      elf.classList.add('is-positioned');
    });
  }

  // Reposition the larger Stock illustrations after their intrinsic dimensions load.
  railElves.forEach((elf) => {
    if (!elf.complete || !elf.naturalWidth) {
      elf.addEventListener('load', positionRailElves, { once: true });
    }
  });

  function distanceAtRailY(targetY) {
    if (!railPath || !railLength || !railAnchors.length) return 0;
    if (targetY <= railAnchors[0].y) return 0;
    if (targetY >= railAnchors[railAnchors.length - 1].y) return railLength;

    // The rail is built with a steadily increasing Y coordinate, so a
    // binary search keeps the locomotive aligned with the page as it scrolls.
    let low = 0;
    let high = railLength;
    for (let i = 0; i < 25; i += 1) {
      const middle = (low + high) / 2;
      if (railPath.getPointAtLength(middle).y < targetY) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  function buildRail() {
    if (!main || !railSvg || !railLine || !pageTrain) return;

    const pageHeight = Math.max(main.scrollHeight, 1);
    const nodes = [];
    const addAnchor = (element, x, fraction) => {
      if (!element) return;
      const y = absoluteTop(element) + element.offsetHeight * fraction;
      nodes.push({ x, y: Math.max(90, Math.min(pageHeight - 65, y)) });
    };

    // The railway begins beside the snowfall chapter heading.
    // There are no rail segments or train artwork in the forest station scene.
    const routeStart = $('#routeMapTitle');
    addAnchor(routeStart, 965, 0.55);

    // Build the route from the stop rows that actually exist in the HTML.
    // Removed stops therefore cannot leave ghost bends in the railway.
    const stopRows = $$('#stops .stop-row');
    const stopRailX = [1135, 1280, 1125, 1280, 1125];
    stopRows.forEach((row, index) => {
      addAnchor(row, stopRailX[index % stopRailX.length], 0.53);
    });

    // Optional story chapters are included only when they are present.
    addAnchor($('#almanac'), 1270, 0.58);
    addAnchor($('#wonderland'), 1125, 0.56);

   // FINAL DESTINATION — THE NORTH POLE
// End the railway at Stop 05.
// The train stays parked here during the final Santa scene.
    // Sort by page position and remove any coincident anchors. This avoids
    // backwards loops when chapters or stops have been deleted or reordered.
    nodes.sort((a, b) => a.y - b.y);
    railAnchors = nodes.filter((node, index) =>
      index === 0 || node.y - nodes[index - 1].y > 1
    );

    if (railAnchors.length < 2) {
      railPath = null;
      railLength = 0;
      return;
    }

    // Smooth horizontal curves with monotonic vertical movement. The train
    // always travels down the page, even when the track bends from side to side.
    let d = `M ${railAnchors[0].x} ${railAnchors[0].y}`;
    for (let i = 0; i < railAnchors.length - 1; i += 1) {
      const p0 = railAnchors[Math.max(0, i - 1)];
      const p1 = railAnchors[i];
      const p2 = railAnchors[i + 1];
      const p3 = railAnchors[Math.min(railAnchors.length - 1, i + 2)];
      const dy = p2.y - p1.y;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c1y = p1.y + dy / 3;
      const c2y = p1.y + (2 * dy) / 3;
      d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
    }

    railSvg.setAttribute('viewBox', `0 0 1440 ${pageHeight}`);
    railSvg.setAttribute('preserveAspectRatio', 'none');
    railSvg.style.height = `${pageHeight}px`;
    railLine.setAttribute('d', d);
    railPath = railLine;

    try {
      railLength = railPath.getTotalLength();
    } catch (error) {
      railLength = 0;
    }

    // Rebuild the two rails and wooden sleepers from the same centerline.
    const pointAndNormal = (distance) => {
      const point = railPath.getPointAtLength(distance);
      const before = railPath.getPointAtLength(Math.max(0, distance - 2));
      const after = railPath.getPointAtLength(Math.min(railLength, distance + 2));
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const magnitude = Math.hypot(dx, dy) || 1;
      return { point, nx: -dy / magnitude, ny: dx / magnitude };
    };

    const offsetRailPath = (offset) => {
      const commands = [];
      for (let distance = 0; distance <= railLength; distance += 5) {
        const { point, nx, ny } = pointAndNormal(distance);
        const x = point.x + nx * offset;
        const y = point.y + ny * offset;
        commands.push(`${commands.length ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`);
      }
      return commands.join(' ');
    };

    const tieCommands = [];
    for (let distance = 0; distance <= railLength; distance += 35) {
      const { point, nx, ny } = pointAndNormal(distance);
      const halfTie = 23;
      tieCommands.push(
        `M ${(point.x - nx * halfTie).toFixed(2)} ${(point.y - ny * halfTie).toFixed(2)} L ${(point.x + nx * halfTie).toFixed(2)} ${(point.y + ny * halfTie).toFixed(2)}`
      );
    }

    if (railShadow) railShadow.setAttribute('d', d);
    if (railSleepers) railSleepers.setAttribute('d', tieCommands.join(' '));
    if (railLeft) railLeft.setAttribute('d', offsetRailPath(-14));
    if (railRight) railRight.setAttribute('d', offsetRailPath(14));

    // Stop slowdown points are based only on the stop rows still on the page.
    stopDistances = stopRows.map((row) => {
      const stopY = absoluteTop(row) + row.offsetHeight * 0.53;
      return distanceAtRailY(stopY);
    });

    positionRailElves();
    updateTrainPosition();
    if (!buildRail._readyLogged) {
      buildRail._readyLogged = true;
      console.info('[Christmas Express] Scroll-controlled train ready.');
    }
  }

  function placeTrainAtDistance(distance) {
    if (!railPath || !railLength || !pageTrain || !railAnchors.length) return;

    const xScale = main.clientWidth / 1440;
    const point = railPath.getPointAtLength(distance);

    if (prefersReducedMotion) {
      pageTrain.style.left = `${point.x * xScale}px`;
      pageTrain.style.top = `${point.y}px`;
      pageTrain.style.transform = 'translate(-50%, -50%)';
      pageTrain.classList.remove('is-at-stop');
      return;
    }

    const nextPoint = railPath.getPointAtLength(Math.min(railLength, distance + 6));
    const dx = (nextPoint.x - point.x) * xScale;
    const dy = nextPoint.y - point.y;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;

    pageTrain.style.left = `${point.x * xScale}px`;
    pageTrain.style.top = `${point.y}px`;
    pageTrain.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;

    const atStop = stopDistances.some(
      (stopDistance) => Math.abs(distance - stopDistance) < Math.max(22, railLength * 0.003)
    );
    pageTrain.classList.toggle('is-at-stop', atStop);
  }

  // Ease the locomotive toward the scroll position instead of snapping it
  // directly to each new position. Time-based smoothing stays consistent
  // on 60 Hz and high-refresh-rate screens.
  function animateTrainPosition(timestamp) {
    trainMotionFrame = 0;
    if (!railPath || !railLength || trainDistance === null) return;

    const elapsed = lastTrainFrameTime
      ? Math.min(timestamp - lastTrainFrameTime, 64)
      : 16;
    lastTrainFrameTime = timestamp;

    const easing = 1 - Math.exp(-elapsed / 230);
    trainDistance += (targetTrainDistance - trainDistance) * easing;

    const remaining = Math.abs(targetTrainDistance - trainDistance);
    if (remaining < 0.35) trainDistance = targetTrainDistance;

    placeTrainAtDistance(trainDistance);

    if (remaining >= 0.35) {
      trainMotionFrame = window.requestAnimationFrame(animateTrainPosition);
    } else {
      lastTrainFrameTime = 0;
    }
  }

  function updateTrainPosition(immediate = false) {
    if (!railPath || !railLength || !pageTrain || !railAnchors.length) return;

    const mainRect = main.getBoundingClientRect();
    const targetY = -mainRect.top + window.innerHeight * 0.53;
    // The train must follow the page even when the visitor has Reduce Motion enabled.
    // Reduce Motion only removes the locomotive's rotation; it must not freeze its position.
    targetTrainDistance = distanceAtRailY(targetY);

    // Place the train immediately on first layout. After that, gently ease
    // toward the new route position whenever the visitor scrolls.
    if (trainDistance === null || immediate) {
      trainDistance = targetTrainDistance;
      lastTrainFrameTime = 0;
      placeTrainAtDistance(trainDistance);
      return;
    }

    if (!trainMotionFrame) {
      trainMotionFrame = window.requestAnimationFrame(animateTrainPosition);
    }
  }

  function requestTrainUpdate() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      updateTrainPosition();
    });
  }

  function requestRailRebuild() {
    if (railFrame) cancelAnimationFrame(railFrame);
    railFrame = requestAnimationFrame(() => {
      railFrame = 0;
      buildRail();
    });
  }

  window.addEventListener('scroll', requestTrainUpdate, { passive: true });
  window.addEventListener('resize', requestRailRebuild, { passive: true });
  window.addEventListener('load', requestRailRebuild, { once: true });
  if ('ResizeObserver' in window && main) {
    const mainObserver = new ResizeObserver(requestRailRebuild);
    mainObserver.observe(main);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestRailRebuild).catch(() => {});
  requestRailRebuild();

  // ------------------------------------------------------------
  // Gentle snow: canvas particles only, with a static alternative
  // when the visitor asks the browser to reduce motion.
  // ------------------------------------------------------------
  const snowCanvas = $('#snowCanvas');
  const snowContext = snowCanvas ? snowCanvas.getContext('2d') : null;
  let snowflakes = [];
  let snowFrame = 0;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let pixelRatio = 1;

  function resizeSnow() {
    if (!snowCanvas || !snowContext || prefersReducedMotion) return;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.7);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    snowCanvas.width = Math.round(canvasWidth * pixelRatio);
    snowCanvas.height = Math.round(canvasHeight * pixelRatio);
    snowContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const count = Math.min(58, Math.max(28, Math.round(canvasWidth / 17)));
    snowflakes = Array.from({ length: count }, () => ({
      x: Math.random() * canvasWidth,
      y: Math.random() * canvasHeight,
      radius: 0.7 + Math.random() * 2,
      speed: 0.25 + Math.random() * 0.75,
      drift: -0.28 + Math.random() * 0.56,
      alpha: 0.25 + Math.random() * 0.5
    }));
  }

  function drawSnow() {
    if (!snowContext || prefersReducedMotion) return;
    snowContext.clearRect(0, 0, canvasWidth, canvasHeight);
    snowflakes.forEach((flake) => {
      snowContext.beginPath();
      snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      snowContext.fillStyle = `rgba(164, 184, 197, ${flake.alpha})`;
      snowContext.fill();
      flake.y += flake.speed;
      flake.x += flake.drift + Math.sin(flake.y * 0.008) * 0.12;
      if (flake.y > canvasHeight + 5) { flake.y = -8; flake.x = Math.random() * canvasWidth; }
      if (flake.x < -8) flake.x = canvasWidth + 8;
      if (flake.x > canvasWidth + 8) flake.x = -8;
    });
    snowFrame = requestAnimationFrame(drawSnow);
  }

  if (!prefersReducedMotion) {
    resizeSnow();
    drawSnow();
    window.addEventListener('resize', resizeSnow, { passive: true });
  }

  // ------------------------------------------------------------
  // Small, scroll-linked parallax on selected paper-cut layers.
  // ------------------------------------------------------------
  const parallaxLayers = [
    { element: $('.forest-mountains'), speed: 0.055 },
    { element: $('.forest-art'), speed: -0.075 },
    { element: $('.forest-woodland-deer'), speed: -0.12 },
    { element: $('.almanac-illustration'), speed: -0.08 },
    { element: $('.wonderland-tree'), speed: -0.09 }
  ].filter((item) => item.element);
  let parallaxFrame = 0;

  function updateParallax() {
    parallaxFrame = 0;
    if (prefersReducedMotion) return;
    const viewportMiddle = window.innerHeight / 2;
    parallaxLayers.forEach(({ element, speed }) => {
      const parent = element.closest('.chapter') || element.parentElement;
      const rect = parent.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - viewportMiddle) * speed;
      element.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  }

  function requestParallax() {
    if (parallaxFrame || prefersReducedMotion) return;
    parallaxFrame = requestAnimationFrame(updateParallax);
  }
  window.addEventListener('scroll', requestParallax, { passive: true });
  window.addEventListener('resize', requestParallax, { passive: true });
  requestParallax();

  // ------------------------------------------------------------
  // Ticket interaction — a small souvenir that starts the story.
  // ------------------------------------------------------------
  const ticketToggle = $('#unfoldTicket');
  const boardingTicket = $('#boardingTicket');
  const ticketCoach = $('#ticketCoach');
  const ticketSeat = $('#ticketSeat');
  const ticketMessage = $('#ticketMessage');
  const ticketPhrases = [
    'One little ticket. A thousand winter wonders.',
    'Keep this close. The snow has stories to tell.',
    'A window seat, a warm light, and nowhere else to be.',
    'Somewhere ahead, the whole world is sparkling.'
  ];
  let ticketData = { coach: '03', seat: '12A', phrase: ticketPhrases[0] };

  function drawTicket() {
    ticketData = {
      coach: String(1 + Math.floor(Math.random() * 8)).padStart(2, '0'),
      seat: `${1 + Math.floor(Math.random() * 24)}${['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)]}`,
      phrase: ticketPhrases[Math.floor(Math.random() * ticketPhrases.length)]
    };
    if (ticketCoach) ticketCoach.textContent = ticketData.coach;
    if (ticketSeat) ticketSeat.textContent = ticketData.seat;
    if (ticketMessage) ticketMessage.textContent = ticketData.phrase;
  }

  if (ticketToggle && boardingTicket) {
    ticketToggle.addEventListener('click', () => {
      const willOpen = boardingTicket.hidden;
      boardingTicket.hidden = !willOpen;
      ticketToggle.setAttribute('aria-expanded', String(willOpen));
      ticketToggle.querySelector('span:nth-child(2)').textContent = willOpen ? 'Fold your ticket' : 'Unfold your ticket';
      if (willOpen) drawTicket();
      playChime();
      requestRailRebuild();
    });
  }

  const drawTicketButton = $('#drawTicket');
  if (drawTicketButton) drawTicketButton.addEventListener('click', () => { drawTicket(); playChime(); });

  const startJourney = $('#startJourney');
  if (startJourney) startJourney.addEventListener('click', () => {
    const destination = $('#forest');
    if (destination) destination.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  });

  const downloadTicket = $('#downloadTicket');
  if (downloadTicket) downloadTicket.addEventListener('click', () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="390" viewBox="0 0 900 390"><rect x="10" y="10" width="880" height="370" rx="12" fill="#FBF7F0" stroke="#A52432" stroke-width="3" stroke-dasharray="7 7"/><text x="55" y="76" fill="#A52432" font-family="Georgia,serif" font-size="24" letter-spacing="4">THE COLORADO CHRISTMAS EXPRESS</text><text x="55" y="165" fill="#334B35" font-family="Georgia,serif" font-size="60">Your winter ticket</text><text x="55" y="222" fill="#96745C" font-family="Arial,sans-serif" font-size="20">CHRISTMAS EVE · ONE LITTLE JOURNEY</text><text x="55" y="300" fill="#96745C" font-family="Arial,sans-serif" font-size="18">COACH ${ticketData.coach}　 SEAT ${ticketData.seat}</text><text x="840" y="300" text-anchor="end" fill="#A52432" font-family="Georgia,serif" font-size="24">✳</text><text x="55" y="345" fill="#6C5A49" font-family="Georgia,serif" font-size="18">${ticketData.phrase.replace(/[&<>"']/g, '')}</text></svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `colorado-christmas-ticket-${ticketData.coach}-${ticketData.seat}.svg`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  });

  // ------------------------------------------------------------
  // Stop notes: short, keyboard-friendly story reveals.
  // ------------------------------------------------------------
  $$('.stop-unfold').forEach((button) => {
    const labelNode = Array.from(button.childNodes).find((node) => node.nodeType === Node.TEXT_NODE);
    if (labelNode) button.dataset.closedLabel = labelNode.textContent.trim();
    button.addEventListener('click', () => {
      const note = document.getElementById(button.getAttribute('aria-controls'));
      if (!note) return;
      const open = note.hidden;
      note.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      const label = button.firstChild;
      if (label && label.nodeType === Node.TEXT_NODE) label.textContent = open ? 'Fold the note ' : `${button.dataset.closedLabel || 'Unfold the note'} `;
      const sign = $('span', button);
      if (sign) sign.textContent = open ? '−' : '＋';
      playChime();
      requestRailRebuild();
    });
  });

 
  // ------------------------------------------------------------
  // CHAPTER 04 — OBSERVABLE PLOT BOLLINGER SNOWFALL CHART
  // NOAA GHCN-Daily observations for Durango, Colorado.
  // ------------------------------------------------------------

  const bollingerContainer = $('#snowfallBollinger');
  const bollingerYear = $('#bollingerYear');
  const bollingerValue = $('#bollingerValue');
  const bollingerDescription = $('#bollingerDescription');

  const NOAA_STATION = 'USC00052441';
  const NOAA_URL =
  `https://www.ncei.noaa.gov/pub/data/ghcn/daily/by_station/${NOAA_STATION}.csv.gz`;
  let annualSnowfall = [];
  let bollingerResizeTimer = null;

  function parseCsvLine(line) {
    const fields = [];
    let field = '';
    let quoted = false;

    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"' && quoted && line[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === ',' && !quoted) {
        fields.push(field);
        field = '';
      } else {
        field += char;
      }
    }
    fields.push(field);
    return fields;
  }

  function showSnowfallError(message) {
    if (bollingerContainer) {
      bollingerContainer.innerHTML = `<p class="chart-loading">${message}</p>`;
    }
    if (bollingerValue) bollingerValue.textContent = 'Data unavailable';
    if (bollingerDescription) {
      bollingerDescription.textContent =
        'The NOAA station record could not be loaded. Please try again later.';
    }
  }

  


async function loadDurangoSnowfall() {
  if (!bollingerContainer) return;

  if (!window.Plot || typeof window.Plot.bollingerY !== 'function') {
    showSnowfallError('The chart library could not be loaded.');
    return;
  }

  try {
    const response = await fetch(NOAA_URL);

    if (!response.ok) {
      throw new Error(`NOAA returned ${response.status}`);
    }

    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser cannot decompress the NOAA file.');
    }

    // NOAA provides the station file compressed as GZIP.
    const compressed = await response.arrayBuffer();

    const decompressedStream = new Blob([compressed])
      .stream()
      .pipeThrough(new DecompressionStream('gzip'));

    const csv = await new Response(decompressedStream).text();
    const lines = csv.trim().split(/\r?\n/);

    const totals = new Map();

    lines.forEach(line => {
      if (!line.trim()) return;

      const columns = parseCsvLine(line);

      const station = (columns[0] || '').trim();
      const date = (columns[1] || '').trim();
      const element = (columns[2] || '').trim();
      const rawText = (columns[3] || '').trim();
      const qualityFlag = (columns[5] || '').trim();

      // Keep only Durango daily snowfall observations.
      if (station !== NOAA_STATION || element !== 'SNOW') return;
      if (!/^\d{8}$/.test(date) || rawText === '') return;

      // Exclude observations that failed NOAA quality checks.
      if (qualityFlag !== '') return;

      const rawSnow = Number(rawText);
      if (!Number.isFinite(rawSnow) || rawSnow < 0) return;

      const year = Number(date.slice(0, 4));
      if (year < 1991 || year > 2020) return;

      const entry = totals.get(year) || {
        year,
        inches: 0,
        observedDays: 0
      };

      // GHCN-Daily snowfall is in millimeters.
      entry.inches += rawSnow / 25.4;
      entry.observedDays += 1;

      totals.set(year, entry);
    });

    // Keep years with at least 180 reported snowfall observations.
    annualSnowfall = Array.from(totals.values())
      .filter(entry => entry.observedDays >= 180)
      .sort((a, b) => a.year - b.year)
      .map(entry => ({
        ...entry,
        date: new Date(Date.UTC(entry.year, 0, 1))
      }));

    console.log('Durango annual snowfall records:', annualSnowfall);

    if (annualSnowfall.length < 6) {
      throw new Error(
        `Only ${annualSnowfall.length} complete years were found.`
      );
    }

    renderBollingerChart();

  } catch (error) {
    console.error('Durango snowfall chart:', error);
    showSnowfallError(
      `Snowfall data could not be loaded: ${error.message}`
    );
  }
}

  function renderBollingerChart() {
    if (!bollingerContainer || !annualSnowfall.length || !window.Plot) return;

    const width = Math.max(280, Math.min(bollingerContainer.clientWidth || 650, 850));
    const chart = Plot.plot({
      width,
      height: width < 420 ? 285 : 340,
      marginTop: 18,
      marginRight: 22,
      marginBottom: 43,
      marginLeft: 58,
      style: {
        background: 'transparent',
        color: '#897C6F',
        fontFamily: '"DM Sans", Arial, sans-serif',
        fontSize: '10px'
      },
      x: {
        label: 'Year',
        tickFormat: (date) => date.getUTCFullYear(),
        ticks: width < 420 ? 5 : 7
      },
      y: {
        label: 'Annual snowfall (inches)',
        grid: true,
        nice: true
      },
      marks: [
        Plot.bollingerY(annualSnowfall, {
          x: 'date',
          y: 'inches',
          n: 5,
          k: 2,
          fill: '#AFC4CF',
          fillOpacity: 0.34,
          stroke: '#A52432',
          strokeWidth: 2
        }),
        Plot.dot(annualSnowfall, {
          x: 'date',
          y: 'inches',
          r: 3.8,
          fill: '#334B35',
          stroke: '#FFFFFF',
          strokeWidth: 1,
          title: (d) => `${d.year}: ${d.inches.toFixed(1)} inches\n${d.observedDays} reported days`
        }),
        Plot.ruleY([0], { stroke: '#CDBCA9' })
      ]
    });

    bollingerContainer.replaceChildren(chart);

    // Pointer position selects the nearest year on the time axis.
    chart.addEventListener('pointermove', (event) => {
      const bounds = chart.getBoundingClientRect();
      const xScale = chart.scale('x');
      if (!xScale || typeof xScale.invert !== 'function') return;

      const hoveredDate = xScale.invert(event.clientX - bounds.left);
      if (!(hoveredDate instanceof Date) || Number.isNaN(+hoveredDate)) return;

      const point = annualSnowfall.reduce((closest, current) =>
        Math.abs(+current.date - +hoveredDate) < Math.abs(+closest.date - +hoveredDate)
          ? current : closest, annualSnowfall[0]);

      if (bollingerYear) bollingerYear.textContent = `YEAR ${point.year}`;
      if (bollingerValue) bollingerValue.textContent = `${point.inches.toFixed(1)} inches`;
      if (bollingerDescription) {
        bollingerDescription.textContent =
          `${point.observedDays} reported snowfall-observation days in the NOAA station record.`;
      }
    });

    if (bollingerYear) bollingerYear.textContent = 'DURANGO, COLORADO';
    if (bollingerValue) bollingerValue.textContent = `${annualSnowfall.length} years`;
    if (bollingerDescription) {
      bollingerDescription.textContent =
        'Move across the chart to explore each year’s recorded snowfall.';
    }
  }

  loadDurangoSnowfall();

  window.addEventListener('resize', () => {
    window.clearTimeout(bollingerResizeTimer);
    bollingerResizeTimer = window.setTimeout(renderBollingerChart, 180);
  });

  // ------------------------------------------------------------
  // Clickable illustrations hold tiny notes for curious visitors.
  // ------------------------------------------------------------
  const discoveryMessage = $('#discoveryMessage');
  $$('.discovery-illustration').forEach((button) => {
    button.addEventListener('click', () => {
      if (discoveryMessage) discoveryMessage.textContent = button.dataset.message || 'A little Christmas surprise is waiting here.';
      playChime();
    });
  });

  // ------------------------------------------------------------
  // Wish: the form never sends data anywhere; it lights a local
  // illustrated message on the page only.
  // ------------------------------------------------------------
  const wishForm = $('#wishForm');
  const wishInput = $('#wishInput');
  const wishResult = $('#wishResult');
  if (wishForm && wishInput && wishResult) {
    wishForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const wish = wishInput.value.trim();
      if (!wish) {
        wishInput.focus();
        return;
      }
      wishResult.textContent = `Your wish is on its way: “${wish}” ✧`;
      wishResult.hidden = false;
      wishInput.value = '';
      playChime();
    });
  }

  // ------------------------------------------------------------
  // Optional original synthesized ambience. It begins only after
  // the visitor activates the sound control; no audio autoplay.
  // ------------------------------------------------------------
  let audioContext = null;
  let ambienceGain = null;
  let ambienceNodes = [];
  let soundEnabled = false;
  const soundToggle = $('#soundToggle');

  function ensureAudio() {
    if (audioContext) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
    ambienceGain = audioContext.createGain();
    ambienceGain.gain.value = 0;
    ambienceGain.connect(audioContext.destination);
    [130.81, 164.81, 196.0].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const layerGain = audioContext.createGain();
      oscillator.type = index === 1 ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      layerGain.gain.value = index === 0 ? 0.12 : 0.055;
      oscillator.connect(layerGain);
      layerGain.connect(ambienceGain);
      oscillator.start();
      ambienceNodes.push(oscillator);
    });
  }

  function playChime() {
    if (!soundEnabled || !audioContext || !ambienceGain) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(987.77, audioContext.currentTime + 0.28);
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.65);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.68);
  }

  if (soundToggle) {
    soundToggle.addEventListener('click', async () => {
      ensureAudio();
      if (!audioContext || !ambienceGain) {
        soundToggle.querySelector('.sound-label').textContent = 'Sound unavailable';
        return;
      }
      if (audioContext.state === 'suspended') await audioContext.resume();
      soundEnabled = !soundEnabled;
      ambienceGain.gain.setTargetAtTime(soundEnabled ? 0.025 : 0, audioContext.currentTime, 0.6);
      soundToggle.setAttribute('aria-pressed', String(soundEnabled));
      soundToggle.setAttribute('aria-label', soundEnabled ? 'Turn Christmas ambience off' : 'Turn Christmas ambience on');
      soundToggle.querySelector('.sound-label').textContent = soundEnabled ? 'Sound on' : 'Sound off';
      if (soundEnabled) playChime();
    });
  }

  // ------------------------------------------------------------
  // Compact mobile navigation.
  // ------------------------------------------------------------
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const open = !mainNav.classList.contains('is-open');
      mainNav.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    $$('a', mainNav).forEach((link) => link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation');
    }));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mainNav.classList.contains('is-open')) {
        mainNav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.focus();
      }
    });
  }

  // ------------------------------------------------------------
  // FALLING SNOW — DEPARTURE STATION
  // ------------------------------------------------------------
  const stationSnow = document.getElementById('stationSnow');

  if (stationSnow && !prefersReducedMotion) {
    function createStationSnowflake() {
      const flake = document.createElement('span');
      flake.className = 'snowflake';
      flake.textContent = '❄';

      const size = 7 + Math.random() * 12;
      const duration = 7 + Math.random() * 7;

      flake.style.left = `${Math.random() * 100}%`;
      flake.style.fontSize = `${size}px`;
      flake.style.animationDuration = `${duration}s`;
      flake.style.animationDelay = `-${Math.random() * duration}s`;

      stationSnow.appendChild(flake);

      flake.addEventListener('animationend', () => {
        flake.remove();
      }, { once: true });
    }

    // Initial snowfall
    for (let i = 0; i < 28; i++) {
      createStationSnowflake();
    }

    // Continuous snowfall
    const stationSnowInterval = window.setInterval(
      createStationSnowflake,
      350
    );

    window.addEventListener('pagehide', () => {
      window.clearInterval(stationSnowInterval);
    }, { once: true });
  }

})();


/* ------------------------------------------------------------
   RAWGRAPHS 2.1 SNOWFALL CHART — POINT INTERACTION
   The original SVG image remains visually unchanged. Transparent
   buttons placed over its plotted dots provide hover, tap, and
   keyboard-accessible point details.
   ------------------------------------------------------------ */
(() => {
  const figure = document.querySelector('.snowfall-figure-interactive');
  if (!figure) return;

  const tooltip = figure.querySelector('.chart-point-tooltip');
  const tooltipYear = figure.querySelector('.chart-tooltip-year');
  const tooltipValue = figure.querySelector('.chart-tooltip-value');
  const points = Array.from(figure.querySelectorAll('.chart-point-hotspot'));
  if (!tooltip || !tooltipYear || !tooltipValue || !points.length) return;

  let pinnedPoint = null;

  function showPoint(point) {
    points.forEach((item) => {
      const selected = item === point;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-pressed', String(selected && pinnedPoint === point));
    });

    const year = point.dataset.year;
    const inches = point.dataset.inches;
    tooltipYear.textContent = year;
    tooltipValue.textContent = `≈ ${inches} inches of snowfall`;

    const x = Number.parseFloat(point.style.getPropertyValue('--point-x'));
    const y = Number.parseFloat(point.style.getPropertyValue('--point-y'));
    // Keep the tooltip inside the chart at the left and right edges.
    tooltip.style.left = `${Math.min(86, Math.max(14, x))}%`;
    tooltip.style.top = `${Math.max(10, y - 4)}%`;
    tooltip.classList.add('is-visible');
    tooltip.setAttribute('aria-hidden', 'false');
  }

  function hidePoint() {
    if (pinnedPoint) return;
    points.forEach((item) => {
      item.classList.remove('is-selected');
      item.setAttribute('aria-pressed', 'false');
    });
    tooltip.classList.remove('is-visible');
    tooltip.setAttribute('aria-hidden', 'true');
  }

  points.forEach((point) => {
    point.addEventListener('pointerenter', () => {
      if (!pinnedPoint) showPoint(point);
    });
    point.addEventListener('pointerleave', hidePoint);
    point.addEventListener('focus', () => showPoint(point));
    point.addEventListener('blur', () => {
      if (!pinnedPoint) hidePoint();
    });
    point.addEventListener('click', (event) => {
      event.preventDefault();
      if (pinnedPoint === point) {
        pinnedPoint = null;
        hidePoint();
      } else {
        pinnedPoint = point;
        showPoint(point);
        points.forEach((item) => item.setAttribute('aria-pressed', String(item === point)));
      }
    });
  });

  document.addEventListener('pointerdown', (event) => {
    if (!figure.contains(event.target) && pinnedPoint) {
      pinnedPoint = null;
      hidePoint();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && pinnedPoint) {
      pinnedPoint = null;
      hidePoint();
    }
  });

  console.info(`[Christmas Express] RAWGraphs point interaction ready: ${points.length} points.`);
})();
