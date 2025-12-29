window.AscEmbed = window.AscEmbed || {};

class ScrollLocker {
    constructor(frame) {
        this.frame = frame;
        this.x = window.scrollX;
        this.y = window.scrollY;
        this.lockCounter = 0;

        window.document.addEventListener("scroll", this.onScroll.bind(this), false);
        window.addEventListener("blur", this.onBlur.bind(this), false);

        window.addEventListener("pointermove", this.onMove.bind(this), false);
        window.addEventListener("wheel", this.onMove.bind(this), false);

        this.frame.addEventListener("pointerover", this.onOver.bind(this), false);
        this.frame.addEventListener("pointerleave", this.onLeave.bind(this), false);
    }

    onScroll() {
        if (window.document.activeElement === this.frame || 0 !== this.lockCounter) {
            window.scrollTo(this.x, this.y);
            return;
        }
        this.x = window.scrollX;
        this.y = window.scrollY;
    }

    onBlur() {
        if (window.document.activeElement === this.frame) {
            this.lockWithTimeout(500);
        }
    }

    onOver() {}

    onLeave() {
        this.lockWithTimeout(100);
        this.frame.blur();
    }

    onMove() {
        if (window.document.activeElement === this.frame) {
            this.lockWithTimeout(100);
            this.frame.blur();
        }
    }

    lockWithTimeout(interval) {
        this.lockCounter++;
        var _t = this;
        window.setTimeout(function () {
            _t.lockCounter--;
        }, interval);
    }
}

window.AscEmbed.initWorker = function (frame) {
    window.AscEmbed.workers = window.AscEmbed.workers || [];
    let worker = new ScrollLocker(frame);
    window.AscEmbed.workers.push(worker);
    return worker;
};
