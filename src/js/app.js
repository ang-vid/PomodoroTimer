// Main app script extracted from index.html
(() => {
    const svg = document.getElementById("svg");
    const ticksG = document.getElementById("ticks");
    const labelsG = document.getElementById("labels");
    const timeText = document.getElementById("timeText");
    const progressRing = document.getElementById("progressRing");
    const indicator = document.getElementById("indicator");

    const startPauseBtn = document.getElementById("startPause");
    const resetBtn = document.getElementById("reset");
    const modePomodoro = document.getElementById("modePomodoro");
    const modeLong = document.getElementById("modeLong");
    const modeShort = document.getElementById("modeShort");

    const cx = 320, cy = 250;
    const ringR = 150;
    const tickCount = 60;
    const numberStepMin = 5;

    let totalSeconds = 25 * 60;
    let running = false;
    let startTimeMs = 0;
    let pausedAccumMs = 0;
    let pauseStartedMs = 0;

    const clamp01 = (v) => Math.max(0, Math.min(1, v));

    function fmtTime(s) {
        s = Math.max(0, Math.floor(s));
        const mm = Math.floor(s / 60);
        const ss = s % 60;
        return String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
    }

    function polarToXY(centerX, centerY, radius, angleRad) {
        return { x: centerX + radius * Math.cos(angleRad), y: centerY + radius * Math.sin(angleRad) };
    }

    function getElapsedSeconds(nowMs) {
        if (!running) {
            if (pauseStartedMs) return (pauseStartedMs - startTimeMs - pausedAccumMs) / 1000;
            return 0;
        }
        return (nowMs - startTimeMs - pausedAccumMs) / 1000;
    }

    function getProgress(nowMs) {
        const elapsed = getElapsedSeconds(nowMs);
        return clamp01(elapsed / totalSeconds);
    }

    function setCircleDash(circle, radius) {
        const c = 2 * Math.PI * radius;
        circle.style.strokeDasharray = `${c}`;
        circle.style.strokeDashoffset = `${c}`;
        return c;
    }

    function clearChildren(el) { while (el.firstChild) el.removeChild(el.firstChild); }

    function buildTicksAndLabels() {
        clearChildren(ticksG);
        clearChildren(labelsG);
        const startAngle = -Math.PI / 2;
        for (let i = 0; i < tickCount; i++) {
            const t = i / tickCount;
            const ang = startAngle + t * 2 * Math.PI;
            const isMajor = (i % Math.round(tickCount / 5) === 0);
            const isMid = (i % Math.round(tickCount / 10) === 0);
            const inner = ringR - (isMajor ? 34 : isMid ? 28 : 22);
            const outer = ringR - (isMajor ? 10 : isMid ? 12 : 14);
            const p1 = polarToXY(cx, cy, inner, ang);
            const p2 = polarToXY(cx, cy, outer, ang);
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", p1.x);
            line.setAttribute("y1", p1.y);
            line.setAttribute("x2", p2.x);
            line.setAttribute("y2", p2.y);
            line.setAttribute("stroke", "rgba(255,255,255,.45)");
            line.setAttribute("stroke-width", isMajor ? 6 : isMid ? 4 : 3);
            line.setAttribute("stroke-linecap", "round");
            line.dataset.tickIndex = String(i);
            ticksG.appendChild(line);
        }
        const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));
        const countLabels = Math.floor(totalMinutes / numberStepMin);
        for (let k = 1; k <= countLabels; k++) {
            const minutes = k * numberStepMin;
            const t = minutes / totalMinutes;
            const ang = startAngle + t * 2 * Math.PI;
            const pos = polarToXY(cx, cy, ringR - 70, ang);
            const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
            txt.setAttribute("x", pos.x);
            txt.setAttribute("y", pos.y);
            txt.setAttribute("text-anchor", "middle");
            txt.setAttribute("dominant-baseline", "central");
            txt.setAttribute("fill", "rgba(255,255,255,.72)");
            txt.setAttribute("font-size", "24");
            txt.setAttribute("font-weight", "900");
            txt.textContent = String(minutes);
            txt.dataset.labelT = String(t);
            labelsG.appendChild(txt);
        }
    }

    const circumference = setCircleDash(progressRing, ringR);

    function render(nowMs) {
        const progress = getProgress(nowMs);
        const remaining = totalSeconds * (1 - progress);
        timeText.textContent = fmtTime(remaining);
        progressRing.style.strokeDashoffset = String(circumference * (1 - progress));
        const startAngle = -Math.PI / 2;
        const ang = startAngle + progress * 2 * Math.PI;
        const dot = polarToXY(cx, cy, ringR, ang);
        indicator.setAttribute("cx", dot.x);
        indicator.setAttribute("cy", dot.y);
        const activeTicks = Math.floor(progress * tickCount);
        for (let i = 0; i < ticksG.children.length; i++) {
            const line = ticksG.children[i];
            const idx = Number(line.dataset.tickIndex);
            line.setAttribute("stroke", idx <= activeTicks ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.45)");
        }
        for (const node of labelsG.children) {
            const t = Number(node.dataset.labelT);
            if (progress >= t) { node.setAttribute("fill", "rgba(255,255,255,.98)"); node.setAttribute("opacity", "1"); }
            else { node.setAttribute("fill", "rgba(255,255,255,.72)"); node.setAttribute("opacity", "0.9"); }
        }
        if (running && progress >= 1) { running = false; pauseStartedMs = 0; startPauseBtn.textContent = "Start"; }
    }

    function loop(nowMs) { render(nowMs); requestAnimationFrame(loop); }
    requestAnimationFrame(loop);

    function start() {
        if (running) return;
        const now = performance.now();
        if (!startTimeMs) { startTimeMs = now; pausedAccumMs = 0; }
        else if (pauseStartedMs) { pausedAccumMs += (now - pauseStartedMs); pauseStartedMs = 0; }
        running = true; startPauseBtn.textContent = "Pause";
    }

    function pause() { if (!running) return; running = false; pauseStartedMs = performance.now(); startPauseBtn.textContent = "Resume"; }

    function reset() { running = false; startTimeMs = 0; pausedAccumMs = 0; pauseStartedMs = 0; startPauseBtn.textContent = "Start"; render(performance.now()); }

    function toggleStartPause() { if (running) pause(); else start(); }

    startPauseBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); toggleStartPause(); });
    resetBtn.addEventListener("click", reset);

    function clearModeActive() { modePomodoro.classList.remove('active'); modeLong.classList.remove('active'); modeShort.classList.remove('active'); }
    function setMode(minutes, activeBtn) { totalSeconds = Number(minutes) * 60; buildTicksAndLabels(); reset(); clearModeActive(); activeBtn.classList.add('active'); }
    modePomodoro.addEventListener('click', () => setMode(25, modePomodoro));
    modeLong.addEventListener('click', () => setMode(10, modeLong));
    modeShort.addEventListener('click', () => setMode(5, modeShort));

    window.addEventListener("keydown", (e) => { if (e.code === "Space") { e.preventDefault(); toggleStartPause(); } if (e.key.toLowerCase() === "r") reset(); });

    buildTicksAndLabels(); render(performance.now());
})();