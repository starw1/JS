
const CONFIG = {
    interval: 3000,
    swipeThreshold: 50,
    loop: true,
    autoplay: true,
};


function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function normalizeIndex(index, total) {
    return ((index % total) + total) % total;
}


function createState(config, total) {
    return {
        currentIndex: 0,
        isPlaying: config.autoplay,
        total,
    };
}

function updateSlideIndex(state, rawIndex, config) {
    const currentIndex = config.loop
        ? normalizeIndex(rawIndex, state.total)
        : clamp(rawIndex, 0, state.total - 1);

    return { ...state, currentIndex };
}

function updatePlayingState(state, isPlaying) {
    return { ...state, isPlaying };
}


function createDots(container, count) {
    container.innerHTML = '';

    return Array.from({ length: count }, (_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider__dot';
        dot.dataset.slideIndex = String(index);
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Перейти до слайду ${index + 1}`);
        container.append(dot);

        return dot;
    });
}

function getElements(root) {
    const slides = Array.from(root.querySelectorAll('.slider__slide'));
    const dotsContainer = root.querySelector('.slider__dots');

    return {
        viewport: root.querySelector('.slider__viewport'),
        track: root.querySelector('.slider__track'),
        slides,
        prevBtn: root.querySelector('[data-action="prev"]'),
        nextBtn: root.querySelector('[data-action="next"]'),
        toggleBtn: root.querySelector('[data-action="toggle"]'),
        counter: root.querySelector('[data-counter]'),
        dots: createDots(dotsContainer, slides.length),
    };
}

function render(elements, state) {
    elements.track.style.transform = `translateX(-${state.currentIndex * 100}%)`;

    elements.slides.forEach((slide, index) => {
        const isActive = index === state.currentIndex;
        slide.setAttribute('aria-hidden', String(!isActive));
    });

    elements.dots.forEach((dot, index) => {
        const isActive = index === state.currentIndex;
        dot.classList.toggle('isActive', isActive);
        dot.setAttribute('aria-selected', String(isActive));
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
    });

    elements.toggleBtn.textContent = state.isPlaying ? 'Пауза' : 'Відновити';
    elements.toggleBtn.setAttribute('aria-pressed', String(!state.isPlaying));
    elements.toggleBtn.classList.toggle('isPaused', !state.isPlaying);

    if (elements.counter) {
        elements.counter.textContent = `${state.currentIndex + 1} / ${state.total}`;
    }
}


function initSlider(root, config, onChange) {
    const elements = getElements(root);
    let state = createState(config, elements.slides.length);
    let timerId = null;

    function commit(newState) {
        state = newState;
        render(elements, state);
        if (onChange) onChange(state);
    }

    function stopAutoplay() {
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    function startAutoplay() {
        stopAutoplay();
        if (!state.isPlaying || state.total <= 1) return;

        timerId = setInterval(() => {
            commit(updateSlideIndex(state, state.currentIndex + 1, config));
        }, config.interval);
    }

    function goTo(index) {
        commit(updateSlideIndex(state, index, config));
        startAutoplay();
    }

    function next() {
        goTo(state.currentIndex + 1);
    }

    function prev() {
        goTo(state.currentIndex - 1);
    }

    function toggle() {
        commit(updatePlayingState(state, !state.isPlaying));
        startAutoplay();
    }

  
    elements.prevBtn.addEventListener('click', prev);
    elements.nextBtn.addEventListener('click', next);
    elements.toggleBtn.addEventListener('click', toggle);

    elements.dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            goTo(index);
        });
    });

    root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            next();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            prev();
        }
    });

   
    let startX = 0;
    let deltaX = 0;
    let isDragging = false;

    elements.viewport.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        e.preventDefault();
        isDragging = true;
        startX = e.clientX;
        deltaX = 0;

        elements.viewport.setPointerCapture(e.pointerId);
        elements.track.classList.add('isDragging');
    });

    elements.viewport.addEventListener('pointermove', (e) => {
        if (!isDragging || !elements.viewport.hasPointerCapture(e.pointerId)) return;

        deltaX = e.clientX - startX;
        const basePercent = -state.currentIndex * 100;
        elements.track.style.transform = `translateX(calc(${basePercent}% + ${deltaX}px))`;
    });

    function finishDrag(e) {
        if (!isDragging) return;
        isDragging = false;

        if (elements.viewport.hasPointerCapture(e.pointerId)) {
            elements.viewport.releasePointerCapture(e.pointerId);
        }

        elements.track.classList.remove('isDragging');

        if (Math.abs(deltaX) >= config.swipeThreshold) {
            if (deltaX < 0) {
                next();
            } else {
                prev();
            }
        } else {
            render(elements, state);
        }

        deltaX = 0;
    }

    elements.viewport.addEventListener('pointerup', finishDrag);
    elements.viewport.addEventListener('pointercancel', finishDrag);

    commit(state);
    startAutoplay();

    return {
        next,
        prev,
        goTo,
        toggle,
        getState: function () {
            return { ...state };
        },
    };
}

const mainSlider = initSlider(
    document.querySelector('#mainSlider'),
    CONFIG
);