const ITEM_HEIGHT = 36;

export class ScrollPicker {
  /**
   * @param {HTMLElement} container
   * @param {{ id: string, label: string }[]} items
   * @param {(id: string) => void} onChange
   */
  constructor(container, items, onChange) {
    this.container = container;
    this.items = items;
    this.onChange = onChange;
    this.selectedIndex = 0;
    this.offsetY = 0;
    this.isDragging = false;
    this.dragStartY = 0;
    this.dragStartOffset = 0;
    this.velocity = 0;
    this.lastMoveY = 0;
    this.lastMoveTime = 0;
    this.animationFrame = null;

    this.render();
    this.bindEvents();
    this.snapToIndex(0, false);
  }

  renderListItems() {
    this.listEl.innerHTML = '';
    for (const item of this.items) {
      const el = document.createElement('div');
      el.className = 'scroll-picker-item';
      el.textContent = item.label;
      el.dataset.id = item.id;
      el.addEventListener('click', () => {
        const idx = this.items.findIndex((i) => i.id === item.id);
        if (idx >= 0) this.snapToIndex(idx);
      });
      this.listEl.appendChild(el);
    }
    this.updateItemStyles();
  }

  render() {
    this.container.innerHTML = '';
    this.container.className = 'scroll-picker';

    const highlight = document.createElement('div');
    highlight.className = 'scroll-picker-highlight';

    const fadeTop = document.createElement('div');
    fadeTop.className = 'scroll-picker-fade-top';

    const fadeBottom = document.createElement('div');
    fadeBottom.className = 'scroll-picker-fade-bottom';

    this.listEl = document.createElement('div');
    this.listEl.className = 'scroll-picker-list';
    this.renderListItems();

    this.container.appendChild(this.listEl);
    this.container.appendChild(highlight);
    this.container.appendChild(fadeTop);
    this.container.appendChild(fadeBottom);

    this.paddingTop = (this.container.clientHeight - ITEM_HEIGHT) / 2;
    this.listEl.style.paddingTop = `${this.paddingTop}px`;
    this.listEl.style.paddingBottom = `${this.paddingTop}px`;
  }

  bindEvents() {
    this.container.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.stopMomentum();
      this.offsetY -= e.deltaY * 0.5;
      this.clampOffset();
      this.applyTransform();
      this.updateSelectionFromOffset();
      clearTimeout(this.wheelTimeout);
      this.wheelTimeout = setTimeout(() => this.snapToNearest(), 150);
    }, { passive: false });

    this.container.addEventListener('mousedown', (e) => this.startDrag(e.clientY));
    window.addEventListener('mousemove', (e) => {
      if (this.isDragging) this.moveDrag(e.clientY);
    });
    window.addEventListener('mouseup', () => this.endDrag());

    this.container.addEventListener('touchstart', (e) => {
      this.startDrag(e.touches[0].clientY);
    }, { passive: true });
    this.container.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.moveDrag(e.touches[0].clientY);
    }, { passive: false });
    this.container.addEventListener('touchend', () => this.endDrag());
  }

  startDrag(clientY) {
    this.isDragging = true;
    this.dragStartY = clientY;
    this.dragStartOffset = this.offsetY;
    this.velocity = 0;
    this.lastMoveY = clientY;
    this.lastMoveTime = performance.now();
    this.stopMomentum();
  }

  moveDrag(clientY) {
    if (!this.isDragging) return;
    const now = performance.now();
    const dt = now - this.lastMoveTime;
    if (dt > 0) {
      this.velocity = (clientY - this.lastMoveY) / dt;
    }
    this.lastMoveY = clientY;
    this.lastMoveTime = now;
    this.offsetY = this.dragStartOffset + (clientY - this.dragStartY);
    this.clampOffset();
    this.applyTransform();
    this.updateSelectionFromOffset();
  }

  endDrag() {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (Math.abs(this.velocity) > 0.3) {
      this.startMomentum(this.velocity * 80);
    } else {
      this.snapToNearest();
    }
  }

  startMomentum(initialVelocity) {
    let velocity = initialVelocity;
    const friction = 0.92;

    const step = () => {
      velocity *= friction;
      if (Math.abs(velocity) < 0.5) {
        this.snapToNearest();
        return;
      }
      this.offsetY += velocity;
      this.clampOffset();
      this.applyTransform();
      this.updateSelectionFromOffset();
      this.animationFrame = requestAnimationFrame(step);
    };

    this.animationFrame = requestAnimationFrame(step);
  }

  stopMomentum() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  clampOffset() {
    const maxOffset = this.paddingTop;
    const minOffset = -(this.items.length - 1) * ITEM_HEIGHT + this.paddingTop;
    this.offsetY = Math.max(minOffset, Math.min(maxOffset, this.offsetY));
  }

  applyTransform() {
    this.listEl.style.transform = `translateY(${this.offsetY}px)`;
  }

  updateSelectionFromOffset() {
    const index = Math.round((this.paddingTop - this.offsetY) / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(this.items.length - 1, index));
    if (clamped !== this.selectedIndex) {
      this.selectedIndex = clamped;
      this.updateItemStyles();
    }
  }

  updateItemStyles() {
    const children = this.listEl.querySelectorAll('.scroll-picker-item');
    children.forEach((el, i) => {
      el.classList.toggle('selected', i === this.selectedIndex);
    });
  }

  snapToNearest() {
    this.snapToIndex(this.selectedIndex);
  }

  snapToIndex(index, notify = true) {
    this.stopMomentum();
    this.selectedIndex = Math.max(0, Math.min(this.items.length - 1, index));
    this.offsetY = this.paddingTop - this.selectedIndex * ITEM_HEIGHT;
    this.listEl.style.transition = 'transform 0.2s ease-out';
    this.applyTransform();
    this.updateItemStyles();

    setTimeout(() => {
      this.listEl.style.transition = '';
    }, 200);

    if (notify && this.items[this.selectedIndex]) {
      this.onChange(this.items[this.selectedIndex].id);
    }
  }

  setItems(items, selectId) {
    this.items = items;
    this.selectedIndex = 0;
    this.renderListItems();
    const idx = selectId ? items.findIndex((i) => i.id === selectId) : 0;
    this.snapToIndex(idx >= 0 ? idx : 0, false);
    if (items.length > 0) {
      this.onChange(items[this.selectedIndex].id);
    }
  }

  getSelectedId() {
    return this.items[this.selectedIndex]?.id ?? null;
  }
}
