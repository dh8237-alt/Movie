
(() => {
"use strict";

const BUILD = document.querySelector('meta[name="build"]').content;
const canvas = document.getElementById('film');
const ctx = canvas.getContext('2d');

const overlay = document.getElementById('overlay');
const panel = document.getElementById('panel');
const subtitle = document.getElementById('subtitle');
const chapter = document.getElementById('chapter');
const timer = document.getElementById('timer');
const bar = document.getElementById('bar');
const toast = document.getElementById('toast');

let W = 0, H = 0, dpr = 1;
let playing = false, paused = false;
let startedAt = 0, elapsed = 0, lastFrame = 0;

let choice1 = null;
let choice2 = null;
let ending = null;
let soundOn = true;
let audio = null;
let musicNodes = [];
let lastLine = -1;

const TOTAL = 210;

function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.7);
    W = innerWidth;
    H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

addEventListener('resize', resize);
resize();

function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
}

function ease(v) {
    v = clamp(v, 0, 1);
    return v * v * (3 - 2 * v);
}

function hash(n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

function roundedRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);

    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
}

function glow(color, blur) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
}

function clearGlow() {
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
}

function line(x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
}

function ellipse(x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
}

function starfield(t) {
    for (let i = 0; i < 115; i++) {
        let x = hash(i) * W;
        let y = (
            hash(i + 400) * H * .75 +
            (t * (8 + hash(i + 8) * 14))
        ) % (H * .82);

        let a = .2 + .55 * (
            .5 + .5 * Math.sin(t * 1.4 + i)
        );

        ellipse(
            x, y,
            1 + hash(i + 2) * 1.2,
            1 + hash(i + 2) * 1.2,
            `rgba(180,220,255,${a})`
        );
    }
}

function skyline(t, base = H * .78, glowColor = '#246ac7') {
    for (let i = 0; i < 22; i++) {
        let bw = W / 17 * (.45 + hash(i + 3) * .65);
        let x = i * W / 20 + (hash(i + 9) - .5) * 22;
        let h = H * (.12 + hash(i + 30) * .34);

        ctx.fillStyle = i % 3 === 0 ? '#101d42' : '#0a1430';
        ctx.fillRect(x, base - h, bw, h);

        ctx.fillStyle = glowColor;

        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 3; c++) {
                if (hash(i * 30 + r * 4 + c) > .38) {
                    ctx.fillRect(
                        x + 6 + c * 10,
                        base - h + 10 + r * 15,
                        3, 5
                    );
                }
            }
        }
    }
}

function background(t, mode) {
    let g = ctx.createLinearGradient(0, 0, 0, H);

    if (mode === 'space') {
        g.addColorStop(0, '#05091e');
        g.addColorStop(.65, '#18245c');
        g.addColorStop(1, '#533b83');
    } else if (mode === 'storm') {
        g.addColorStop(0, '#090e2b');
        g.addColorStop(.6, '#26356d');
        g.addColorStop(1, '#10172f');
    } else if (mode === 'dawn') {
        g.addColorStop(0, '#152c66');
        g.addColorStop(.55, '#b16caa');
        g.addColorStop(1, '#ffbd91');
    } else {
        g.addColorStop(0, '#070d25');
        g.addColorStop(.65, '#10285a');
        g.addColorStop(1, '#254a80');
    }

    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    let orb = ctx.createRadialGradient(
        W * .72, H * .27, 4,
        W * .72, H * .27, H * .55
    );

    orb.addColorStop(0, 'rgba(91,135,255,.26)');
    orb.addColorStop(1, 'rgba(30,40,100,0)');

    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);

    starfield(t);

    if (mode !== 'space') {
        skyline(t);
    }
}

// ZAYRO CHARACTER ANIMATION
function drawZayro(x, y, s, t, pose = 'hero', power = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Energy aura
    if (power) {
        glow(
            power === 2 ? '#b16aff' : '#39dfff',
            25 + 10 * Math.sin(t * 8)
        );

        ellipse(
            0, 0,
            42 + Math.sin(t * 7) * 5,
            68 + Math.cos(t * 6) * 5,
            power === 2
                ? 'rgba(155,83,255,.10)'
                : 'rgba(45,205,255,.10)'
        );

        clearGlow();
    }

    // Legs
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    line(-10, 27, -16, 60, '#07152f', 13);
    line(12, 27, 19, 60, '#07152f', 13);

    line(-16, 60, -20, 70, '#1676c8', 13);
    line(19, 60, 25, 70, '#1676c8', 13);

    // Body
    ctx.beginPath();
    ctx.moveTo(-22, -19);
    ctx.lineTo(22, -19);
    ctx.lineTo(27, 28);
    ctx.lineTo(-25, 28);
    ctx.closePath();

    ctx.fillStyle = '#07152f';
    ctx.fill();

    line(-21, -12, -27, 19, '#167fe0', 5);
    line(21, -12, 27, 19, '#167fe0', 5);

    // Arms
    let armSwing = pose === 'fly'
        ? Math.sin(t * 8) * 8
        : Math.sin(t * 2) * 2;

    line(-21, -12, -36, 15 + armSwing, '#0873c4', 11);
    line(21, -12, 36, 8 - armSwing, '#0873c4', 11);

    ellipse(-36, 17 + armSwing, 6, 7, '#13a9e5');
    ellipse(36, 10 - armSwing, 6, 7, '#13a9e5');

    // Head
    ellipse(0, -39, 23, 25, '#16b9df');
    ellipse(-19, -41, 7, 12, '#1197c7');
    ellipse(19, -41, 7, 12, '#1197c7');

    // Head crest
    ctx.beginPath();
    ctx.moveTo(-17, -52);
    ctx.quadraticCurveTo(-14, -77, 4, -70);
    ctx.quadraticCurveTo(18, -68, 16, -52);
    ctx.quadraticCurveTo(0, -60, -17, -52);
    ctx.fillStyle = '#087bb8';
    ctx.fill();

    // Glowing white eyes
    glow('#ffffff', 13);
    ellipse(-9, -40, 5, 3.4, '#fff');
    ellipse(9, -40, 5, 3.4, '#fff');
    clearGlow();

    line(-4, -27, 4, -27, '#07577e', 1.5);

    // Gravity chest symbol
    glow('#4eeaff', 13);

    ctx.beginPath();
    ctx.arc(0, 2, 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#8ffaff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 4, -.55, 0, Math.PI * 2);
    ctx.stroke();

    clearGlow();

    // Suit highlights
    line(-15, -7, -8, 18, '#168be2', 2);
    line(15, -7, 8, 18, '#168be2', 2);

    ctx.restore();
}

// SHADOW ALIEN
function drawShadow(x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    glow('#a64cff', 20);
    ellipse(0, 0, 38, 65, 'rgba(110,35,160,.20)');
    clearGlow();

    ctx.beginPath();
    ctx.moveTo(-25, -24);
    ctx.lineTo(-19, -53);
    ctx.lineTo(0, -68);
    ctx.lineTo(20, -52);
    ctx.lineTo(27, -20);
    ctx.lineTo(22, 35);
    ctx.lineTo(10, 62);
    ctx.lineTo(-17, 60);
    ctx.lineTo(-25, 25);
    ctx.closePath();

    ctx.fillStyle = '#090817';
    ctx.fill();

    glow('#c18aff', 12);
    ellipse(-9, -39, 4, 3, '#d8b2ff');
    ellipse(9, -39, 4, 3, '#d8b2ff');
    clearGlow();

    ctx.restore();
}

// ENERGY PARTICLES
function particles(t, x, y, count, color, spread = 1) {
    for (let i = 0; i < count; i++) {
        let a = hash(i + 3) * Math.PI * 2;

        let dist = (
            .3 + hash(i + 88)
        ) * spread * (
            18 + 18 * Math.sin(t * 2 + i)
        );

        ellipse(
            x + Math.cos(a) * dist,
            y + Math.sin(a) * dist,
            1.5, 1.5, color
        );
    }
}

// TELEPORTATION PORTAL
function portal(x, y, r, t) {
    glow('#8a5cff', 25);

    ctx.beginPath();
    ctx.ellipse(
        x, y,
        r * .65, r,
        Math.sin(t) * .08,
        0, Math.PI * 2
    );

    ctx.strokeStyle = '#bd8aff';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(
        x, y,
        r * .48, r * .83,
        -Math.sin(t) * .1,
        0, Math.PI * 2
    );

    ctx.strokeStyle = '#4feaff';
    ctx.lineWidth = 2;
    ctx.stroke();

    clearGlow();

    particles(t, x, y, 18, '#9f8bff', r * .8);
}

// FLOATING DEBRIS
function debris(t, cx, cy) {
    for (let i = 0; i < 12; i++) {
        let a = t * 1.3 + i * Math.PI * 2 / 12;
        let r = 48 + 18 * Math.sin(t * 2 + i);

        ctx.save();
        ctx.translate(
            cx + Math.cos(a) * r,
            cy + Math.sin(a) * r
        );

        ctx.rotate(a);
        ctx.fillStyle = i % 2 ? '#7186b5' : '#394d7d';
        ctx.fillRect(-5, -4, 10, 8);
        ctx.restore();
    }
}

// MAIN ANIMATED SCENES
function drawScene(t) {
    const sec = t;
    const cam = Math.sin(sec * .22) * .018;

    const mode = sec < 25
        ? 'space'
        : sec < 52 ? 'storm'
        : sec < 82 ? 'storm'
        : sec < 112 ? 'storm'
        : sec < 145 ? 'storm'
        : sec < 180 ? 'storm'
        : 'dawn';

    background(sec, mode);

    ctx.save();
    ctx.translate(W * .5, H * .5);
    ctx.scale(1 + cam, 1 + cam);
    ctx.translate(-W * .5, -H * .5);

    const cx = W * .5;
    const ground = H * .78;

    if (sec < 25) {
        // SCENE 1: METEOR ARRIVAL

        let p = clamp(sec / 22, 0, 1);
        let mx = W * (.82 - p * .43);
        let my = H * (.1 + p * .63);

        glow('#4ceaff', 34);

        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx - 110, my - 70);
        ctx.lineTo(mx - 20, my + 18);
        ctx.closePath();

        ctx.fillStyle = 'rgba(69,220,255,.35)';
        ctx.fill();

        clearGlow();

        ellipse(mx, my, 10 + 10 * p, 10 + 10 * p, '#b5fbff');

        particles(sec, mx, my, 24, '#52dfff', 25);

        if (sec > 17) {
            ellipse(cx, ground, 90, 13, 'rgba(40,180,255,.22)');
            drawZayro(cx, ground - 85, 1.1, sec, 'hero', 1);
        }

    } else if (sec < 52) {
        // SCENE 2: AWAKENING

        skyline(sec, ground);

        drawZayro(
            cx + Math.sin(sec) * 18,
            ground - 95,
            1.18,
            sec,
            'hero',
            sec > 39 ? 1 : 0
        );

        for (let i = 0; i < 8; i++) {
            let y = ground - 150 - i * 22 + Math.sin(sec * 2 + i) * 12;
            ellipse(cx - 100 + i * 28, y, 3, 3, '#79efff');
        }

    } else if (sec < 82) {
        // SCENE 3: CITY DISTURBANCE

        skyline(sec, ground);
        drawZayro(cx, ground - 125, 1.25, sec, 'hero', 1);
        debris(sec, cx, ground - 170);

        for (let i = 0; i < 5; i++) {
            let bx = W * (.12 + i * .18);
            let by = H * (.42 + Math.sin(sec + i) * .08);

            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(Math.sin(sec + i) * .15);

            ctx.fillStyle = '#273c70';
            ctx.fillRect(-14, -20, 28, 40);

            ctx.restore();
        }

    } else if (sec < 112) {
        // SCENE 4: MYSTERIOUS ENCOUNTER

        skyline(sec, ground);

        portal(cx + W * .23, H * .46, 55, sec);

        drawZayro(
            cx - W * .12,
            ground - 110,
            1.2,
            sec,
            'hero',
            1
        );

        drawShadow(cx + W * .23, ground - 110, 1.2, sec);

    } else if (sec < 145) {
        // SCENE 5: REVELATION

        skyline(sec, ground);

        drawZayro(cx, ground - 120, 1.25, sec, 'hero', 1);

        drawShadow(cx + W * .28, ground - 118, 1.05, sec);

        glow('#a34fff', 35);

        ctx.beginPath();
        ctx.arc(
            cx + W * .28,
            ground - 190,
            75 + Math.sin(sec * 3) * 8,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle = 'rgba(170,95,255,.35)';
        ctx.lineWidth = 8;
        ctx.stroke();

        clearGlow();

    } else if (sec < 180) {
        // SCENE 6: SHOWDOWN

        skyline(sec, ground);

        let pulse = Math.sin(sec * 4);

        glow('#a14dff', 30);

        ellipse(
            cx + W * .22,
            ground - 220,
            95 + pulse * 15,
            95 + pulse * 15,
            'rgba(124,42,210,.18)'
        );

        clearGlow();

        portal(cx + W * .22, ground - 220, 90, sec);

        drawShadow(cx + W * .22, ground - 110, 1.4, sec);

        drawZayro(
            cx - W * .08,
            ground - 120,
            1.35,
            sec,
            'fly',
            1
        );

        debris(sec, cx + W * .1, ground - 190);

    } else {
        // SCENE 7: ENDING

        if (ending === 'earth') {
            skyline(sec, ground, '#54d7ff');

            glow('#65f6ff', 35);

            ellipse(
                cx,
                ground - 215,
                105,
                105,
                'rgba(66,228,255,.18)'
            );

            clearGlow();

            drawZayro(cx, ground - 120, 1.35, sec, 'hero', 1);

            particles(sec, cx, ground - 200, 28, '#9dfaff', 115);

        } else {
            portal(cx + W * .23, H * .42, 115, sec);

            drawZayro(
                cx - W * .1,
                ground - 120,
                1.35,
                sec,
                'fly',
                2
            );

            drawShadow(cx + W * .23, ground - 115, 1.15, sec);
        }
    }

    ctx.restore();

    // Atmospheric haze
    let haze = ctx.createLinearGradient(0, H * .55, 0, H);

    haze.addColorStop(0, 'rgba(35,95,190,0)');
    haze.addColorStop(1, 'rgba(15,25,70,.28)');

    ctx.fillStyle = haze;
    ctx.fillRect(0, H * .55, W, H * .45);
}

// MOVIE DIALOGUE AND NARRATION
const lines = [
    [0, 5, 'Somewhere beyond the edge of known space… a signal is calling.'],
    [7, 5, 'A strange light tears through the night sky.'],
    [17, 6, 'ZAYRO: “I… don’t remember how I got here.”'],
    [27, 6, 'A world of unfamiliar lights stretches before him.'],
    [37, 6, 'ZAYRO: “Why can I feel the pull of everything?”'],
    [53, 6, 'The city begins to tremble. Gravity itself is changing.'],
    [64, 6, 'ZAYRO: “Stay back! I can hold it!”'],
    [76, 6, 'But the disturbance is not an accident. Someone is watching.'],
    [84, 6, 'A figure steps from a violet tear in the air.'],
    [94, 6, 'SHADOW: “You carry the key, Zayro. You just don’t know it.”'],
    [106, 6, 'A voice crackles through a nearby signal.'],
    [114, 6, () => choice1 === 'ai'
        ? 'AI: “I can show you the truth. Trust my signal.”'
        : 'SHADOW: “Come with me. I know what you really are.”'],
    [126, 6, 'ZAYRO: “Then show me what happened to my world.”'],
    [138, 6, 'The sky splits open. A gravity storm gathers above the city.'],
    [150, 6, 'ZAYRO: “I can stop this… but the energy has a price.”'],
    [164, 6, 'The shadow reaches for the heart of the storm.'],
    [180, 8, () => ending === 'earth'
        ? 'ZAYRO: “This world gave me a second chance. I’ll protect it.”'
        : 'ZAYRO: “Veyron… I’m coming home. The truth ends there.”'],
    [194, 7, () => ending === 'earth'
        ? 'NARRATOR: A new guardian rises as the city sees its first sunrise.'
        : 'NARRATOR: A new journey begins beyond the stars.']
];

// SPOKEN DIALOGUE
function speakLine(text) {
    if (
        !soundOn ||
        !('speechSynthesis' in window) ||
        !('SpeechSynthesisUtterance' in window)
    ) return;

    try {
        speechSynthesis.cancel();

        const u = new SpeechSynthesisUtterance(text);
        u.rate = .92;
        u.pitch = .82;
        u.volume = .85;

        speechSynthesis.speak(u);
    } catch (e) {
        // Speech synthesis may be restricted by the browser.
    }
}

function updateText(t) {
    let idx = -1;

    for (let i = 0; i < lines.length; i++) {
        if (t >= lines[i][0]) idx = i;
    }

    if (idx !== lastLine && idx >= 0) {
        lastLine = idx;

        let l = lines[idx];

        subtitle.textContent =
            typeof l[2] === 'function' ? l[2]() : l[2];

        speakLine(subtitle.textContent);

        if (l[0] === 84 || l[0] === 138 || l[0] === 164) {
            playTone(180, .18, 'sine', .035);
        }
    }
}

function formatTime(s) {
    let m = Math.floor(s / 60);
    let r = Math.floor(s % 60);

    return String(m).padStart(2, '0') + ':' +
           String(r).padStart(2, '0');
}

// FIRST FRAME FUNCTION
function frame(now) {
    if (!playing) return;

    let t = clamp((now - startedAt) / 1000, 0, TOTAL);

    elapsed = t;

    drawScene(t);
    updateText(t);

    timer.textContent = formatTime(t) + ' / 03:30';
    bar.style.width = (t / TOTAL * 100) + '%';

    if (t >= TOTAL) {
        finishFilm();
        return;
    }

    requestAnimationFrame(frame);
}

// INTERACTIVE DECISIONS
function showDecision(which) {
    paused = true;
    playing = false;

    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
    }

    const first = which === 1;

    panel.innerHTML = `
        <div class="kicker">Your decision changes the story</div>

        <h2>
            ${first
                ? 'WHO WILL ZAYRO TRUST?'
                : 'WHAT WILL ZAYRO FIGHT FOR?'}
        </h2>

        <p class="lead">
            ${first
                ? 'Two voices offer answers. One may be hiding the truth.'
                : 'The storm is growing. Zayro cannot follow both paths.'}
        </p>

        <div class="choice-grid">

            <button class="choice"
                data-choice="${first ? 'ai' : 'earth'}">

                <strong>
                    ${first ? 'TRUST THE AI' : 'SAVE THE CITY'}
                </strong>

                <span>
                    ${first
                        ? 'Follow the blue signal and uncover a hidden memory.'
                        : 'Use his power to protect everyone in danger.'}
                </span>
            </button>

            <button class="choice"
                data-choice="${first ? 'shadow' : 'home'}">

                <strong>
                    ${first ? 'TRUST THE STRANGER' : 'FIND HIS ORIGINS'}
                </strong>

                <span>
                    ${first
                        ? 'Follow the shadow and learn a dangerous secret.'
                        : 'Follow the storm to the portal leading to Veyron.'}
                </span>
            </button>

        </div>

        <p class="small">
            The film will continue after you choose.
        </p>
    `;

    overlay.style.display = 'flex';

    panel.querySelectorAll('[data-choice]').forEach(b => {
        b.addEventListener('click', () => {

            if (first) {
                choice1 = b.dataset.choice;
            } else {
                choice2 = b.dataset.choice;

                ending = choice2 === 'earth'
                    ? 'earth'
                    : 'home';
            }

            overlay.style.display = 'none';

            paused = false;
            lastLine = -1;

            startedAt = performance.now() - elapsed * 1000;

            playing = true;

            playTone(520, .16, 'triangle', .05);

            requestAnimationFrame(frame);
        });
    });
}

// END CREDITS AND RESTART
function finishFilm() {
    playing = false;

    subtitle.textContent = '';
    bar.style.width = '100%';
    chapter.textContent = 'THE END';

    panel.innerHTML = `
        <div class="kicker">End credits</div>

        <h2>
            ${ending === 'earth'
                ? 'EARTH’S NEW GUARDIAN'
                : 'THE JOURNEY TO VEYRON'}
        </h2>

        <p class="lead">
            ${ending === 'earth'
                ? 'Zayro chose to protect the world that gave him a home.'
                : 'Zayro followed the cosmic signal toward the truth of his past.'}
        </p>

        <p class="small">
            THE LAST GRAVITY<br>
            Created as an original interactive animated short film<br>
            Starring Zayro • Featuring the Mysterious Shadow Alien<br>
            Animation, story and sound design
        </p>

        <div class="actions">
            <button class="primary" id="restartBtn">
                ↻ RESTART FILM
            </button>
        </div>

        <p class="small">
            Your choices:
            ${choice1 === 'ai' ? 'Trusted the AI' : 'Trusted the stranger'}
            •
            ${choice2 === 'earth' ? 'Saved the city' : 'Searched for home'}
        </p>
    `;

    overlay.style.display = 'flex';

    document.getElementById('restartBtn')
        .addEventListener('click', () => prepareStart(true));
}

function drawLoop(t) {
    drawScene(t);
}

// AUDIO SYSTEM
function initAudio() {
    if (audio) return;

    const AC = window.AudioContext || window.webkitAudioContext;

    if (!AC) return;

    audio = new AC();

    const master = audio.createGain();

    master.gain.value = soundOn ? .23 : 0;
    master.connect(audio.destination);

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const filter = audio.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.value = 55;

    filter.type = 'lowpass';
    filter.frequency.value = 220;

    gain.gain.value = .12;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start();

    musicNodes = [master, osc, gain, filter];

    const bell = audio.createOscillator();
    const bg = audio.createGain();

    bell.type = 'sine';
    bell.frequency.value = 110;

    bg.gain.value = .018;

    bell.connect(bg);
    bg.connect(master);

    bell.start();

    musicNodes.push(bell, bg);
}

// SOUND EFFECTS
function playTone(freq, dur, type = 'sine', vol = .06) {
    if (!audio || !soundOn) return;

    const o = audio.createOscillator();
    const g = audio.createGain();

    o.type = type;

    o.frequency.setValueAtTime(freq, audio.currentTime);

    o.frequency.exponentialRampToValueAtTime(
        Math.max(35, freq * .55),
        audio.currentTime + dur
    );

    g.gain.setValueAtTime(vol, audio.currentTime);

    g.gain.exponentialRampToValueAtTime(
        .001,
        audio.currentTime + dur
    );

    o.connect(g);
    g.connect(musicNodes[0]);

    o.start();
    o.stop(audio.currentTime + dur);
}

// SOUND BUTTON
function toggleSound() {
    soundOn = !soundOn;

    document.getElementById('soundBtn').textContent =
        soundOn ? '♫ Sound on' : '♫ Sound off';

    if (!soundOn && 'speechSynthesis' in window) {
        speechSynthesis.cancel();
    }

    if (audio) {
        musicNodes[0].gain.setTargetAtTime(
            soundOn ? .23 : 0,
            audio.currentTime,
            .08
        );
    }
}

document.getElementById('soundBtn')
    .addEventListener('click', toggleSound);

// BUILD VERSION CHECKER
async function checkLatestBuild() {
    // Compare the current page with the published HTML.
    // Bypass browser cache.

    try {
        const url = new URL(location.href);

        url.searchParams.set(
            '__buildcheck',
            Date.now().toString()
        );

        const response = await fetch(url.href, {
            cache: 'no-store',
            headers: {
                'Cache-Control': 'no-cache'
            }
        });

        if (!response.ok) return;

        const text = await response.text();

        const match = text.match(
            /<meta\s+name=["']build["']\s+content=["']([^"']+)["']/i
        );

        if (!match || !match[1] || match[1] <= BUILD) {
            return;
        }

        const guardKey =
            'last-gravity-reloaded-' + match[1];

        if (sessionStorage.getItem(guardKey) === '1') {
            return;
        }

        sessionStorage.setItem(guardKey, '1');

        const reloadUrl = new URL(location.href);

        reloadUrl.searchParams.set(
            '__updated',
            match[1]
        );

        location.replace(reloadUrl.href);

        await new Promise(() => {});

    } catch (e) {
        // Offline or school network restriction:
        // continue using the current version.
    }
}

// START MOVIE
async function prepareStart(restart = false) {

    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
    }

    await checkLatestBuild();

    initAudio();

    if (audio && audio.state === 'suspended') {
        await audio.resume();
    }

    elapsed = 0;

    choice1 = null;
    choice2 = null;
    ending = null;

    lastLine = -1;

    chapter.textContent = 'CHAPTER 01 • THE ARRIVAL';
    subtitle.textContent = '';

    bar.style.width = '0%';
    timer.textContent = '00:00 / 03:30';

    overlay.style.display = 'none';

    playing = true;
    paused = false;

    startedAt = performance.now();

    requestAnimationFrame(frame);
}

document.getElementById('startBtn')
    .addEventListener('click', () => prepareStart(false));

// INTERACTIVE DECISION TIMING
// Decision time is excluded from the movie runtime.

let decision1Done = false;
let decision2Done = false;

const originalFrame = frame;

// Main movie animation loop
function frame(now) {

    if (!playing) return;

    let t = clamp(
        (now - startedAt) / 1000,
        0,
        TOTAL
    );

    // First decision at 1:22
    if (!decision1Done && t >= 82) {

        elapsed = 82;

        drawScene(82);

        timer.textContent = '01:22 / 03:30';

        decision1Done = true;

        showDecision(1);

        return;
    }

    // Second decision at 2:25
    if (!decision2Done && t >= 145) {

        elapsed = 145;

        drawScene(145);

        timer.textContent = '02:25 / 03:30';

        decision2Done = true;

        showDecision(2);

        return;
    }

    elapsed = t;

    drawScene(t);

    chapter.textContent =
        t < 25 ? 'CHAPTER 01 • THE ARRIVAL' :
        t < 52 ? 'CHAPTER 02 • AWAKENING' :
        t < 82 ? 'CHAPTER 03 • THE DISTURBANCE' :
        t < 112 ? 'CHAPTER 04 • THE STRANGER' :
        t < 145 ? 'CHAPTER 05 • THE TRUTH' :
        t < 180 ? 'CHAPTER 06 • THE SHOWDOWN' :
        'CHAPTER 07 • THE DESTINY';

    updateText(t);

    timer.textContent = formatTime(t) + ' / 03:30';

    bar.style.width = (t / TOTAL * 100) + '%';

    if (t >= TOTAL) {
        finishFilm();
        return;
    }

    requestAnimationFrame(frame);
}

function resetDecisionFlags() {
    decision1Done = false;
    decision2Done = false;
}

const startOriginal = prepareStart;

prepareStart = async function(restart = false) {
    resetDecisionFlags();
    await startOriginal(restart);
};

// Initial frame
drawLoop(0);

})();
