/**
 * NeoAlarm High-Precision Stopwatch Module
 * Uses requestAnimationFrame and performance.now() to track split millisecond 
 * intervals, split laps, and highlight fastest/slowest lap statistics.
 */

const StopwatchModule = {
  startTime: 0,
  accumulatedTime: 0,
  isRunning: false,
  animationId: null,
  laps: [],
  lastLapTime: 0,

  init() {
    this.updateDisplay(0);

    // Button Click Listeners
    document.getElementById('btn-sw-toggle').addEventListener('click', () => this.toggleStopwatch());
    document.getElementById('btn-sw-lap-reset').addEventListener('click', () => this.handleLapOrReset());
  },

  formatTime(msTotal) {
    const hours = Math.floor(msTotal / 3600000);
    const minutes = Math.floor((msTotal % 3600000) / 60000);
    const seconds = Math.floor((msTotal % 60000) / 1000);
    const centiseconds = Math.floor((msTotal % 1000) / 10); // 1/100th sec

    const hStr = String(hours).padStart(2, '0');
    const mStr = String(minutes).padStart(2, '0');
    const sStr = String(seconds).padStart(2, '0');
    const csStr = String(centiseconds).padStart(2, '0');

    return {
      main: `${hStr}:${mStr}:${sStr}`,
      ms: `.${csStr}`,
      combined: `${hStr}:${mStr}:${sStr}.${csStr}`
    };
  },

  updateDisplay(msTotal) {
    const formatted = this.formatTime(msTotal);
    document.getElementById('sw-main-time').textContent = formatted.main;
    document.getElementById('sw-ms').textContent = formatted.ms;
  },

  toggleStopwatch() {
    if (this.isRunning) {
      this.pause();
    } else {
      this.start();
    }
  },

  start() {
    this.isRunning = true;
    this.startTime = performance.now() - this.accumulatedTime;
    
    // UI states
    document.getElementById('sw-play-icon').classList.add('hidden');
    document.getElementById('sw-pause-icon').classList.remove('hidden');
    
    // Enable and set button to "Lap" mode
    const actionBtn = document.getElementById('btn-sw-lap-reset');
    actionBtn.disabled = false;
    this.setLapButtonMode('lap');

    // High performance frame loop
    const tick = () => {
      if (!this.isRunning) return;
      const elapsed = performance.now() - this.startTime;
      this.updateDisplay(elapsed);
      this.animationId = requestAnimationFrame(tick);
    };

    this.animationId = requestAnimationFrame(tick);
  },

  pause() {
    this.isRunning = false;
    this.accumulatedTime = performance.now() - this.startTime;
    
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    // UI states
    document.getElementById('sw-play-icon').classList.remove('hidden');
    document.getElementById('sw-pause-icon').classList.add('hidden');
    
    // Set button to "Reset" mode
    this.setLapButtonMode('reset');
  },

  setLapButtonMode(mode) {
    const btn = document.getElementById('btn-sw-lap-reset');
    const icon = document.getElementById('sw-lap-icon');
    
    if (mode === 'lap') {
      // Show plus line (Lap icon)
      icon.innerHTML = `
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      `;
      btn.title = '랩 기록';
    } else {
      // Show looping back arrow (Reset icon)
      icon.innerHTML = `
        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
      `;
      btn.title = '초기화';
    }
  },

  handleLapOrReset() {
    if (this.isRunning) {
      this.recordLap();
    } else {
      this.reset();
    }
  },

  recordLap() {
    const now = performance.now();
    const currentElapsed = now - this.startTime;
    const lapDuration = currentElapsed - this.lastLapTime;
    
    const lapNumber = this.laps.length + 1;
    
    const lapData = {
      number: lapNumber,
      totalTime: currentElapsed,
      duration: lapDuration
    };

    this.laps.push(lapData);
    this.lastLapTime = currentElapsed;

    this.renderLaps();
  },

  reset() {
    this.pause();
    this.accumulatedTime = 0;
    this.startTime = 0;
    this.lastLapTime = 0;
    this.laps = [];
    
    this.updateDisplay(0);

    // Disable lap/reset action button
    const btn = document.getElementById('btn-sw-lap-reset');
    btn.disabled = true;
    this.setLapButtonMode('lap');

    this.renderLaps();
  },

  renderLaps() {
    const container = document.getElementById('sw-laps-container');
    const badge = document.getElementById('sw-lap-count');
    
    // Update badge count
    badge.textContent = `${this.laps.length} Laps`;

    if (this.laps.length === 0) {
      container.innerHTML = `
        <div class="no-data-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <p>기록된 랩 타임이 없습니다.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = '';

    // Find fastest and slowest lap durations (only makes sense if we have > 1 lap)
    let fastestLapIndex = -1;
    let slowestLapIndex = -1;

    if (this.laps.length > 1) {
      let minDur = Infinity;
      let maxDur = -Infinity;

      this.laps.forEach((lap, idx) => {
        if (lap.duration < minDur) {
          minDur = lap.duration;
          fastestLapIndex = idx;
        }
        if (lap.duration > maxDur) {
          maxDur = lap.duration;
          slowestLapIndex = idx;
        }
      });
    }

    // Render laps in descending order (newest first)
    const reversedLaps = [...this.laps].reverse();

    reversedLaps.forEach((lap, idx) => {
      const originalIndex = this.laps.length - 1 - idx;
      const isFastest = originalIndex === fastestLapIndex;
      const isSlowest = originalIndex === slowestLapIndex;

      let specialClass = '';
      let badgeLabel = '';
      if (isFastest) {
        specialClass = 'lap-fastest';
        badgeLabel = ' (최고)';
      }
      if (isSlowest) {
        specialClass = 'lap-slowest';
        badgeLabel = ' (최저)';
      }

      const lapRow = document.createElement('div');
      lapRow.className = `lap-item ${specialClass}`;

      const totalTimeFormatted = this.formatTime(lap.totalTime).combined;
      const lapTimeFormatted = this.formatTime(lap.duration).combined;

      lapRow.innerHTML = `
        <span class="lap-number">Lap ${lap.number}${badgeLabel}</span>
        <div style="text-align: right;">
          <div class="lap-time">${lapTimeFormatted}</div>
          <div class="lap-diff">누적: ${totalTimeFormatted}</div>
        </div>
      `;

      container.appendChild(lapRow);
    });
  }
};
