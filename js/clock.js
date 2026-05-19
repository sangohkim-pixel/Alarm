/**
 * NeoAlarm Clock Module
 * Handles updating the digital display, date in Korean,
 * and rendering a high-end sweeping analog clock on Canvas.
 */

const ClockModule = {
  canvas: null,
  ctx: null,
  animationId: null,
  themeColor: '#00f0ff',

  init() {
    this.canvas = document.getElementById('analog-clock');
    if (this.canvas) {
      this.ctx = this.canvas.getContext('2d');
    }
    
    // Start clock tick loop
    this.tick();
  },

  setThemeColor(color) {
    this.themeColor = color;
  },

  tick() {
    const update = () => {
      const now = new Date();
      this.updateDigitalClock(now);
      this.drawAnalogClock(now);
      
      // Request next frame for high-precision, smooth sweeping second hand
      this.animationId = requestAnimationFrame(update);
    };
    
    update();
  },

  updateDigitalClock(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    const timeEl = document.getElementById('digital-time');
    if (timeEl) {
      timeEl.textContent = `${hours}:${minutes}:${seconds}`;
    }

    const dateEl = document.getElementById('digital-date');
    if (dateEl) {
      // Korean format
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const weekDays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
      const weekDayName = weekDays[date.getDay()];
      
      dateEl.textContent = `${year}년 ${month}월 ${day}일 ${weekDayName}`;
    }
  },

  drawAnalogClock(date) {
    if (!this.canvas || !this.ctx) return;

    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.min(width, height) / 2 - 10;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // 1. Draw outer glass border dial
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.01)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle glow ring inside the dial matching theme accent
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, 0, 2 * Math.PI);
    ctx.strokeStyle = this.themeColor + '10'; // 10% opacity hex
    ctx.lineWidth = 1;
    ctx.stroke();

    // 2. Draw Hour ticks
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      const x1 = cx + Math.sin(angle) * (r - 12);
      const y1 = cy - Math.cos(angle) * (r - 12);
      const x2 = cx + Math.sin(angle) * (r - 4);
      const y2 = cy - Math.cos(angle) * (r - 4);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      
      if (i % 3 === 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    }

    // Get time details including fractional seconds for smooth gliding motion
    const hrs = date.getHours();
    const mins = date.getMinutes();
    const secs = date.getSeconds();
    const ms = date.getMilliseconds();
    
    const smoothSecs = secs + ms / 1000;
    const smoothMins = mins + smoothSecs / 60;
    const smoothHrs = (hrs % 12) + smoothMins / 60;

    // 3. Draw Hour Hand
    const hrAngle = (smoothHrs * Math.PI) / 6;
    const hrLen = r * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(hrAngle) * hrLen, cy - Math.cos(hrAngle) * hrLen);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 4. Draw Minute Hand
    const minAngle = (smoothMins * Math.PI) / 30;
    const minLen = r * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(minAngle) * minLen, cy - Math.cos(minAngle) * minLen);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 5. Draw Sweeping Second Hand (Glowing accent color)
    const secAngle = (smoothSecs * Math.PI) / 30;
    const secLen = r * 0.85;
    const tailLen = 15; // length of tail opposite hand direction

    ctx.beginPath();
    // Tail
    ctx.moveTo(cx - Math.sin(secAngle) * tailLen, cy + Math.cos(secAngle) * tailLen);
    // Tip
    ctx.lineTo(cx + Math.sin(secAngle) * secLen, cy - Math.cos(secAngle) * secLen);
    
    ctx.strokeStyle = this.themeColor;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    // Add glowing effect to second hand on canvas
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.themeColor;
    ctx.stroke();
    
    // Reset shadow for subsequent draws
    ctx.shadowBlur = 0;

    // 6. Draw Center Hub
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, 2 * Math.PI);
    ctx.fillStyle = this.themeColor;
    ctx.fill();
  }
};
