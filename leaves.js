class FloatingLeaves {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.container.appendChild(this.canvas);

        this.leafCount = 25;
        this.leaves = [];

        // Leaf SVG Path (Simple organic shape)
        this.leafPath = new Path2D('M10,0 C20,10 20,30 10,40 C0,30 0,10 10,0 Z M10,5 L10,35');

        this.resize();
        this.initLeaves(true); // Start above for falling effect
        this.animate();

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width * devicePixelRatio;
        this.canvas.height = this.height * devicePixelRatio;
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.ctx.scale(devicePixelRatio, devicePixelRatio);
        this.initLeaves(); // Re-init to redistribute
    }

    initLeaves(isInitial = false) {
        this.leaves = [];
        for (let i = 0; i < this.leafCount; i++) {
            // For initial load, scatter them above the viewport to fall in
            const y = isInitial ? -Math.random() * this.height : Math.random() * this.height;
            this.leaves.push(this.createLeaf(y));
        }
    }

    createLeaf(y = -50) {
        return {
            x: Math.random() * this.width,
            y: y,
            size: 15 + Math.random() * 25,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.05, // Faster rotation
            speedX: (Math.random() - 0.5) * 1.0,
            speedY: 1.5 + Math.random() * 2.0, // Significantly faster vertical speed
            opacity: 0.2 + Math.random() * 0.5,
            blur: Math.random() * 4,
            swing: Math.random() * Math.PI * 2,
            swingSpeed: 0.01 + Math.random() * 0.02, // Faster swing
            color: `rgba(${75 + Math.random() * 50}, ${139 + Math.random() * 50}, ${59 + Math.random() * 50}, `,
            depth: Math.random() // 0 is far, 1 is close
        };
    }

    animate() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        this.leaves.forEach(leaf => {
            // Natural motion
            leaf.y += leaf.speedY;
            leaf.x += Math.sin(leaf.swing) * 0.5 + leaf.speedX;
            leaf.swing += leaf.swingSpeed;
            leaf.rotation += leaf.rotationSpeed;

            // Reset position if out of bounds
            if (leaf.y > this.height + 50) {
                leaf.y = -50;
                leaf.x = Math.random() * this.width;
            }
            if (leaf.x > this.width + 50) leaf.x = -50;
            if (leaf.x < -50) leaf.x = this.width + 50;

            // Drawing
            this.ctx.save();
            this.ctx.translate(leaf.x, leaf.y);
            this.ctx.rotate(leaf.rotation);
            this.ctx.scale(leaf.size / 20, leaf.size / 20);

            // Shadows for premium look
            this.ctx.shadowColor = 'rgba(0,0,0,0.1)';
            this.ctx.shadowBlur = leaf.depth * 10;

            // Blur effect for depth
            if (leaf.blur > 0.5) {
                // Approximate blur with multiple draws or simplicity
                this.ctx.globalAlpha = leaf.opacity * 0.5;
            } else {
                this.ctx.globalAlpha = leaf.opacity;
            }

            this.ctx.fillStyle = leaf.color + '1)';
            this.ctx.fill(this.leafPath);

            // Vein detail
            this.ctx.strokeStyle = 'rgba(0,0,0,0.1)';
            this.ctx.lineWidth = 1;
            this.ctx.stroke(this.leafPath);

            this.ctx.restore();
        });

        requestAnimationFrame(() => this.animate());
    }
}
