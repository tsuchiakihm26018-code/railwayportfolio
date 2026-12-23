(() => {
    "use strict";

    const shell = document.getElementById("carousel");
    const track = document.getElementById("track");
    const status = document.getElementById("status");

    if (!shell || !track || !status) {
        return;
    }

    const MOVE = 500;
    const REST = 4500;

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

    // 現在の画面サイズから「1枚分の移動距離(step)」と「2枚目(all[1])を中央に置く位置(base)」を計算
    const getMetrics = () => {
        const all = cards();
        if (all.length === 0) {
            return { step: 0, base: 0 };
        }
        const cardWidth = all[0].getBoundingClientRect().width;
        const style = getComputedStyle(track);
        const gap = parseFloat(style.columnGap || style.gap) || 0;
        const step = cardWidth + gap;
        const shellWidth = shell.getBoundingClientRect().width;
        // 2枚目(index 1)が常にコンテナの中央に来る座標
        const base = (shellWidth - cardWidth) / 2 - step;
        return { step, base };
    };

    const updateStatus = () => {
        const all = cards();
        const center = all[1];
        if (!center) return;
        status.textContent =
            `${current + 1} / ${all.length}：${center.querySelector(".label").textContent}`;
    };

    const setBase = () => {
        const { base } = getMetrics();
        track.style.transform = `translateX(${base}px)`;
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

        const { step, base } = getMetrics();
        clearTimer();
        animating = true;
        track.classList.add("animate");
        track.style.transform = `translateX(${base - step}px)`;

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

        const { step, base } = getMetrics();
        clearTimer();
        animating = true;
        track.insertBefore(track.lastElementChild, track.firstElementChild);
        current = (current - 1 + cards().length) % cards().length;
        track.classList.remove("animate");
        track.style.transform = `translateX(${base - step}px)`;
        void track.offsetWidth;
        track.classList.add("animate");
        track.style.transform = `translateX(${base}px)`;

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
            const { base } = getMetrics();
            track.style.transform = `translateX(${base + delta}px)`;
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

        const { step, base } = getMetrics();

        if (Math.abs(moved) >= 45) {
            if (moved < 0) {
                animating = true;
                track.classList.add("animate");
                track.style.transform = `translateX(${base - step}px)`;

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
            track.style.transform = `translateX(${base}px)`;

            const settle = (e) => {
                if (
                    e &&
                    (
                        e.target !== track ||
                        e.propertyName !== "transform"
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

    // 画面リサイズ・スマホの向き変更時に位置を再計算
    window.addEventListener("resize", () => {
        if (!dragging && !animating) {
            track.classList.remove("animate");
            setBase();
        }
    });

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

    // 初期表示で「電車」を中央(2番目)にするため、最後の要素を先頭へ移動
    track.insertBefore(track.lastElementChild, track.firstElementChild);
    setBase();
    updateStatus();
    schedule();
})();