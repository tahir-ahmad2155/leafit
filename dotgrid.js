/* Vanilla JS DotGrid implementation */
/* Based on React code provided */

class DotGrid {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error(`DotGrid: Container element with ID '${containerId}' not found.`);
            return;
        }

        this.options = Object.assign({
            dotSize: 16,
            gap: 32,
            baseColor: '#5227FF',
            activeColor: '#5227FF',
            proximity: 150,
            speedTrigger: 100,
            shockRadius: 250,
            shockStrength: 5,
            maxSpeed: 5000,
            resistance: 750,
            returnDuration: 1.5
        }, options);

        this.dots = [];
        this.pointer = { x: 0, y: 0, vx: 0, vy: 0, speed: 0, lastTime: 0, lastX: 0, lastY: 0 };
        this.baseRgb = this.hexToRgb(this.options.baseColor);
        this.activeRgb = this.hexToRgb(this.options.activeColor);

        this.createCanvas();
        this.createPath();
        this.buildGrid();
        this.addListeners();
        this.startAnimation();

        // Update dot colors if options change (not implemented here per se but needed for init)
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 0, b: 0 };
    }

    createCanvas() {
        this.wrapper = document.createElement('div');
        this.wrapper.className = 'dot-grid__wrap';

        this.canvas = document.createElement('canvas');
        this.canvas.className = 'dot-grid__canvas';

        this.wrapper.appendChild(this.canvas);
        this.container.appendChild(this.wrapper);
        this.ctx = this.canvas.getContext('2d');
    }

    createPath() {
        if (window.Path2D) {
            this.circlePath = new Path2D();
            this.circlePath.arc(0, 0, this.options.dotSize / 2, 0, Math.PI * 2);
        }
    }

    buildGrid() {
        if (!this.wrapper || !this.canvas) return;

        const rect = this.wrapper.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        const dpr = window.devicePixelRatio || 1;

        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;

        if (this.ctx) this.ctx.scale(dpr, dpr);

        const { dotSize, gap } = this.options;
        const cols = Math.floor((width + gap) / (dotSize + gap));
        const rows = Math.floor((height + gap) / (dotSize + gap));
        const cell = dotSize + gap;

        const gridW = cell * cols - gap;
        const gridH = cell * rows - gap;

        const extraX = width - gridW;
        const extraY = height - gridH;

        const startX = extraX / 2 + dotSize / 2;
        const startY = extraY / 2 + dotSize / 2;

        this.dots = [];
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const cx = startX + x * cell;
                const cy = startY + y * cell;
                this.dots.push({ cx, cy, xOffset: 0, yOffset: 0, _inertiaApplied: false });
            }
        }
    }

    addListeners() {
        this.resizeObserver = new ResizeObserver(() => this.buildGrid());
        this.resizeObserver.observe(this.wrapper);

        this.throttledMove = this.throttle(this.onMove.bind(this), 50);
        window.addEventListener('mousemove', this.throttledMove, { passive: true });
        window.addEventListener('click', this.onClick.bind(this));
    }

    throttle(func, limit) {
        let lastCall = 0;
        return function (...args) {
            const now = performance.now();
            if (now - lastCall >= limit) {
                lastCall = now;
                func.apply(this, args);
            }
        };
    }

    onMove(e) {
        const now = performance.now();
        const pr = this.pointer;
        const dt = pr.lastTime ? now - pr.lastTime : 16;
        const dx = e.clientX - pr.lastX;
        const dy = e.clientY - pr.lastY;

        let vx = (dx / dt) * 1000;
        let vy = (dy / dt) * 1000;
        let speed = Math.hypot(vx, vy);

        const { maxSpeed, speedTrigger, proximity, resistance, returnDuration } = this.options;

        if (speed > maxSpeed) {
            const scale = maxSpeed / speed;
            vx *= scale;
            vy *= scale;
            speed = maxSpeed;
        }

        pr.lastTime = now;
        pr.lastX = e.clientX;
        pr.lastY = e.clientY;
        pr.vx = vx;
        pr.vy = vy;
        pr.speed = speed;

        const rect = this.canvas.getBoundingClientRect();
        pr.x = e.clientX - rect.left;
        pr.y = e.clientY - rect.top;

        // Check proximity and apply force
        for (const dot of this.dots) {
            const dist = Math.hypot(dot.cx - pr.x, dot.cy - pr.y);

            if (speed > speedTrigger && dist < proximity && !dot._inertiaApplied) {
                dot._inertiaApplied = true;
                gsap.killTweensOf(dot);

                // Calculate "push"
                // Simulate inertia manually if plugin missing, or use standard tweens
                const pushX = (dot.cx - pr.x) * 0.1 + vx * 0.05; // Simple push logic
                const pushY = (dot.cy - pr.y) * 0.1 + vy * 0.05;

                // Using standard GSAP 'to' for simplicity and robustness without plugins
                gsap.to(dot, {
                    xOffset: pushX,
                    yOffset: pushY,
                    duration: 0.4,
                    ease: "power2.out",
                    onComplete: () => {
                        gsap.to(dot, {
                            xOffset: 0,
                            yOffset: 0,
                            duration: returnDuration,
                            ease: "elastic.out(1, 0.5)",
                            onComplete: () => { dot._inertiaApplied = false; }
                        });
                    }
                });
            }
        }
    }

    onClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const { shockRadius, shockStrength, returnDuration } = this.options;

        for (const dot of this.dots) {
            const dist = Math.hypot(dot.cx - cx, dot.cy - cy);
            if (dist < shockRadius && !dot._inertiaApplied) {
                dot._inertiaApplied = true;
                gsap.killTweensOf(dot);

                const falloff = Math.max(0, 1 - dist / shockRadius);
                const pushX = (dot.cx - cx) * shockStrength * falloff;
                const pushY = (dot.cy - cy) * shockStrength * falloff;

                gsap.to(dot, {
                    xOffset: pushX,
                    yOffset: pushY,
                    duration: 0.4,
                    ease: "power2.out",
                    onComplete: () => {
                        gsap.to(dot, {
                            xOffset: 0,
                            yOffset: 0,
                            duration: returnDuration,
                            ease: "elastic.out(1, 0.5)",
                            onComplete: () => { dot._inertiaApplied = false; }
                        });
                    }
                });
            }
        }
    }

    startAnimation() {
        const animate = () => {
            if (!this.ctx) return;
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            const px = this.pointer.x;
            const py = this.pointer.y;
            const { proximity, baseColor } = this.options;
            const proxSq = proximity * proximity;
            const { baseRgb, activeRgb } = this;

            for (const dot of this.dots) {
                const ox = dot.cx + dot.xOffset;
                const oy = dot.cy + dot.yOffset;

                // Draw Logic
                const dx = dot.cx - px;
                const dy = dot.cy - py;
                const dsq = dx * dx + dy * dy;

                let fillStyle = baseColor;
                if (dsq <= proxSq) {
                    const dist = Math.sqrt(dsq);
                    const t = 1 - dist / proximity;
                    const r = Math.round(baseRgb.r + (activeRgb.r - baseRgb.r) * t);
                    const g = Math.round(baseRgb.g + (activeRgb.g - baseRgb.g) * t);
                    const b = Math.round(baseRgb.b + (activeRgb.b - baseRgb.b) * t);
                    fillStyle = `rgb(${r},${g},${b})`;
                }

                this.ctx.save();
                this.ctx.translate(ox, oy);
                this.ctx.fillStyle = fillStyle;
                if (this.circlePath) {
                    this.ctx.fill(this.circlePath);
                } else {
                    this.ctx.beginPath();
                    this.ctx.arc(0, 0, this.options.dotSize / 2, 0, Math.PI * 2);
                    this.ctx.fill();
                }
                this.ctx.restore();
            }

            this.rafId = requestAnimationFrame(animate);
        };
        animate();
    }
}
