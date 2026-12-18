(() => {
    "use strict";

    const shell = document.getElementById("carousel");
    const track = document.getElementById("track");
    const status = document.getElementById("status");

    if (!shell || !track || !status) {
        return;
    }
    
    const STEP = 600;
    const MOVE = 500;
    const REST = 4500;
    const BASE = -450;

    let timer = null;
    let dragging = false;
    let dragged = false;
    let startX = 0;
    let delta = 0;
    let pointer = null;
    let current = 0;
    let transitionHandler = null;
    let settleTimer = null;
    let animating = false;
    let suppressClick = false;

    const cards = () => Array.from(track.querySelectorAll(".banner"));

    const updateStatus = () => {
    const all = cards();
    const center = all[1];
    status.textContent =
        `${current + 1} / ${all.length}：${center.querySelector(".label").textContent}`;
    };

    const setBase = () => {
    track.style.transform = `translateX(${BASE}px)`;
    };

    function clearTimer() {
    if (timer !== null) {
        clearTimeout(timer);
        timer = null;
    }
    }

    function clearTransition() {
    if (transitionHandler) {
        track.removeEventListener("transitionend", transitionHandler);
        transitionHandler = null;
    }

    if (settleTimer !== null) {
        clearTimeout(settleTimer);
        settleTimer = null;
    }
    }

    function schedule() {
    clearTimer();
    if (!dragging && !animating) {
        timer = setTimeout(next, REST);
    }
    }

    function finishNext() {
    track.appendChild(track.firstElementChild);
    current = (current + 1) % cards().length;
    track.classList.remove("animate");
    setBase();
    animating = false;
    updateStatus();
    schedule();
    }

    function next() {
    if (dragging || animating) {
        return;
    }

    clearTimer();
    animating = true;
    track.classList.add("animate");
    track.style.transform = `translateX(${BASE - STEP}px)`;

    const done = (event) => {
        if (event && (event.target !== track || event.propertyName !== "transform")) {
        return;
        }

        clearTransition();
        finishNext();
    };

    transitionHandler = done;
    track.addEventListener("transitionend", done);
    settleTimer = setTimeout(done, MOVE + 120);
    }

    function previous() {
    if (dragging || animating) {
        return;
    }

    clearTimer();
    animating = true;
    track.insertBefore(track.lastElementChild, track.firstElementChild);
    current = (current - 1 + cards().length) % cards().length;
    track.classList.remove("animate");
    track.style.transform = `translateX(${BASE - STEP}px)`;
    void track.offsetWidth;
    track.classList.add("animate");
    track.style.transform = `translateX(${BASE}px)`;

    const done = (event) => {
        if (event && (event.target !== track || event.propertyName !== "transform")) {
        return;
        }

        clearTransition();
        track.classList.remove("animate");
        setBase();
        animating = false;
        updateStatus();
        schedule();
    };

    transitionHandler = done;
    track.addEventListener("transitionend", done);
    settleTimer = setTimeout(done, MOVE + 120);
    }

    function down(event) {
    if (event.pointerType === "mouse" && event.button !== 0) {
        return;
    }

    if (animating) {
        return;
    }

    clearTimer();
    dragging = true;
    dragged = false;
    delta = 0;
    startX = event.clientX;
    pointer = event.pointerId;
    track.classList.remove("animate");
    shell.classList.add("dragging");
    }

    function move(event) {
    if (!dragging || event.pointerId !== pointer) {
        return;
    }

    delta = event.clientX - startX;
    if (Math.abs(delta) > 5) {
        if (!dragged) {
        dragged = true;
        if (shell.setPointerCapture) {
            shell.setPointerCapture(event.pointerId);
        }
        }
        track.style.transform = `translateX(${BASE + delta}px)`;
    }
    }

    function up(event) {
    if (!dragging || (event && event.pointerId !== pointer)) {
        return;
    }

    dragging = false;
    shell.classList.remove("dragging");

    if (shell.hasPointerCapture && shell.hasPointerCapture(pointer)) {
        shell.releasePointerCapture(pointer);
    }

    const moved = delta;
    pointer = null;
    delta = 0;

    if (Math.abs(moved) >= 45) {
        if (moved < 0) {
        animating = true;
        track.classList.add("animate");
        track.style.transform = `translateX(${BASE - STEP}px)`;

        const done = (transitionEvent) => {
            if (
            transitionEvent &&
            (
                transitionEvent.target !== track ||
                transitionEvent.propertyName !== "transform"
            )
            ) {
            return;
            }

            clearTransition();
            finishNext();
        };

        transitionHandler = done;
        track.addEventListener("transitionend", done);
        settleTimer = setTimeout(done, MOVE + 120);
        } else {
        previous();
        }
    } else {
        track.classList.add("animate");
        track.style.transform = `translateX(${BASE}px)`;

        const settle = (event) => {
        if (
            event &&
            (
            event.target !== track ||
            event.propertyName !== "transform"
            )
        ) {
            return;
        }

        clearTransition();
        track.classList.remove("animate");
        updateStatus();
        schedule();
        };

        transitionHandler = settle;
        track.addEventListener("transitionend", settle);
        settleTimer = setTimeout(settle, MOVE + 120);
    }

    if (dragged) {
        suppressClick = true;
        setTimeout(() => {
        suppressClick = false;
        }, 100);
    }
    }

    shell.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

    shell.addEventListener("click", (event) => {
    if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
    }
    }, true);

    track.addEventListener("dragstart", (event) => {
    event.preventDefault();
    });

    setBase();
    updateStatus();
    schedule();
    track.insertBefore(track.lastElementChild, track.firstElementChild); /* この1行を追加 */
    setBase();
    updateStatus();
    schedule();
})();