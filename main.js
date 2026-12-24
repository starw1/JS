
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


 //Class
class Slider {
    static defaults = {
        interval: 3000,
        swipeThreshold: 50,
        loop: true,
        autoplay: true,
    };

    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    static normalizeIndex(index, total) {
        if (total <= 0) return 0;
        return ((index % total) + total) % total;
    }

    #root;
    #config;
    #elements;
    #state;
    #onChange;
    #timerId = null;
    #drag = {
        isDragging: false,
        startX: 0,
        deltaX: 0,
    };

    constructor(root, options = {}) {
        if (!root) {
            throw new Error('Slider: root not found');
        }

        const { onChange, ...config } = options;

        this.#root = root;
        this.#config = { ...Slider.defaults, ...config };
        this.#onChange = onChange;
        this.#elements = this.#findElements(root);
        this.#state = {
            currentIndex: 0,
            isPlaying: this.#config.autoplay,
            total: this.#elements.slides.length,
        };

        this.#bindEvents();
        this.#update();
        this.#startAutoplay();
    }

    get state() {
        return { ...this.#state };
    }

    goTo(index) {
        this.#applySlideIndex(index);
        this.#update();
        this.#startAutoplay();
    }

    next() {
        this.goTo(this.#state.currentIndex + 1);
    }

    prev() {
        this.goTo(this.#state.currentIndex - 1);
    }

    toggle() {
        this.#state.isPlaying = !this.#state.isPlaying;
        this.#update();
        this.#startAutoplay();
    }

    destroy() {
        this.#stopAutoplay();
        this.#unbindEvents();
    }

    #findElements(root) {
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
            dots: this.#createDots(dotsContainer, slides.length),
        };
    }

    #createDots(container, count) {
        if (!container) return [];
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

    #applySlideIndex(rawIndex) {
        const { total } = this.#state;
        if (total <= 0) return;

        this.#state.currentIndex = this.#config.loop
            ? Slider.normalizeIndex(rawIndex, total)
            : Slider.clamp(rawIndex, 0, total - 1);
    }

    #update() {
        this.#render();
        if (this.#onChange) {
            this.#onChange(this.state);
        }
    }

    #render() {
        const { currentIndex, isPlaying, total } = this.#state;
        const { track, slides, dots, toggleBtn, counter } = this.#elements;

        track.style.transform = `translateX(-${currentIndex * 100}%)`;

        slides.forEach((slide, index) => {
            const isActive = index === currentIndex;
            slide.setAttribute('aria-hidden', String(!isActive));
        });

        dots.forEach((dot, index) => {
            const isActive = index === currentIndex;
            dot.classList.toggle('isActive', isActive);
            dot.setAttribute('aria-selected', String(isActive));
            dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        });

        if (toggleBtn) {
            toggleBtn.textContent = isPlaying ? 'Пауза' : 'Відновити';
            toggleBtn.setAttribute('aria-pressed', String(!isPlaying));
            toggleBtn.classList.toggle('isPaused', !isPlaying);
        }

        if (counter) {
            counter.textContent = `${currentIndex + 1} / ${total}`;
        }
    }

    #stopAutoplay() {
        if (this.#timerId !== null) {
            clearInterval(this.#timerId);
            this.#timerId = null;
        }
    }

    #startAutoplay() {
        this.#stopAutoplay();
        if (!this.#state.isPlaying || this.#state.total <= 1) return;

        this.#timerId = setInterval(() => {
            this.#applySlideIndex(this.#state.currentIndex + 1);
            this.#update();
        }, this.#config.interval);
    }

    #handlePrevClick = () => {
        this.prev();
    };

    #handleNextClick = () => {
        this.next();
    };

    #handleToggleClick = () => {
        this.toggle();
    };

    #handleDotClick = (e) => {
        const index = Number(e.currentTarget.dataset.slideIndex);
        this.goTo(index);
    };

    #handleKeyDown = (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            this.next();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            this.prev();
        }
    };

    #handlePointerDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        e.preventDefault();
        this.#drag.isDragging = true;
        this.#drag.startX = e.clientX;
        this.#drag.deltaX = 0;

        this.#elements.viewport.setPointerCapture(e.pointerId);
        this.#elements.track.classList.add('isDragging');
    };

    #handlePointerMove = (e) => {
        const { viewport, track } = this.#elements;
        if (!this.#drag.isDragging || !viewport.hasPointerCapture(e.pointerId)) return;

        this.#drag.deltaX = e.clientX - this.#drag.startX;
        const basePercent = -this.#state.currentIndex * 100;
        track.style.transform = `translateX(calc(${basePercent}% + ${this.#drag.deltaX}px))`;
    };

    #handlePointerUp = (e) => {
        if (!this.#drag.isDragging) return;
        this.#drag.isDragging = false;

        const { viewport, track } = this.#elements;

        if (viewport.hasPointerCapture(e.pointerId)) {
            viewport.releasePointerCapture(e.pointerId);
        }

        track.classList.remove('isDragging');

        if (Math.abs(this.#drag.deltaX) >= this.#config.swipeThreshold) {
            if (this.#drag.deltaX < 0) {
                this.next();
            } else {
                this.prev();
            }
        } else {
            this.#render();
        }

        this.#drag.deltaX = 0;
    };

    #bindEvents() {
        const { prevBtn, nextBtn, toggleBtn, dots, viewport } = this.#elements;

        prevBtn?.addEventListener('click', this.#handlePrevClick);
        nextBtn?.addEventListener('click', this.#handleNextClick);
        toggleBtn?.addEventListener('click', this.#handleToggleClick);

        for (const dot of dots) {
            dot.addEventListener('click', this.#handleDotClick);
        }

        this.#root.addEventListener('keydown', this.#handleKeyDown);

        viewport.addEventListener('pointerdown', this.#handlePointerDown);
        viewport.addEventListener('pointermove', this.#handlePointerMove);
        viewport.addEventListener('pointerup', this.#handlePointerUp);
        viewport.addEventListener('pointercancel', this.#handlePointerUp);
    }

    #unbindEvents() {
        const { prevBtn, nextBtn, toggleBtn, dots, viewport } = this.#elements;

        prevBtn?.removeEventListener('click', this.#handlePrevClick);
        nextBtn?.removeEventListener('click', this.#handleNextClick);
        toggleBtn?.removeEventListener('click', this.#handleToggleClick);

        for (const dot of dots) {
            dot.removeEventListener('click', this.#handleDotClick);
        }

        this.#root.removeEventListener('keydown', this.#handleKeyDown);

        viewport.removeEventListener('pointerdown', this.#handlePointerDown);
        viewport.removeEventListener('pointermove', this.#handlePointerMove);
        viewport.removeEventListener('pointerup', this.#handlePointerUp);
        viewport.removeEventListener('pointercancel', this.#handlePointerUp);
    }
}

const classSlider = new Slider(document.querySelector('#classSlider'), {
    interval: 4000,
    swipeThreshold: 50,
    loop: true,
    autoplay: true,
});