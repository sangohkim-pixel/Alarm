/**
 * NeoAlarm Countdown Timer Module
 * Handles countdown mechanics, circular SVG progress bar updates,
 * quick presets, and ringing on completion.
 */

const TimerModule = {
  totalSeconds: 300, // Default 5 minutes
  remainingSeconds: 300,
  intervalId: null,
  isRunning: false,
  circumference: 2 * Math.PI * 135, // r = 135

  init() {
    this.setupCircularRing();
    this.updateDisplay();

    // Event Listeners for actions
    document.getElementById('btn-timer-toggle').addEventListener('click', () => this.toggleTimer());
    document.getElementById('btn-timer-reset').addEventListener('click', () => this.resetTimer());

    // Event Listeners for Presets
    const presetButtons = document.querySelectorAll('.preset-btn');
    presetButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const secs = parseInt(e.target.dataset.seconds);
        this.setTimerDuration(secs);
      });
    });

    // Event Listeners for manual input fields (dynamic update on input)
    const inputs = ['timer-hours', 'timer-minutes', 'timer-seconds'];
    inputs.forEach(id => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => this.updateDurationFromInputs());
      el.addEventListener('change', () => this.sanitizeInputs());
    });
  },

  setupCircularRing() {
    const ringBar = document.querySelector('.progress-ring-bar');
    if (ringBar) {
      ringBar.style.strokeDasharray = `${this.circumference} ${this.circumference}`;
      ringBar.style.strokeDashoffset = 0;
    }
  },

  updateDisplay() {
    // Hours, minutes, seconds formatting
    const h = Math.floor(this.remainingSeconds / 3600);
    const m = Math.floor((this.remainingSeconds % 3600) / 60);
    const s = this.remainingSeconds % 60;

    const hStr = String(h).padStart(2, '0');
    const mStr = String(m).padStart(2, '0');
    const sStr = String(s).padStart(2, '0');

    document.getElementById('timer-time-display').textContent = `${hStr}:${mStr}:${sStr}`;

    // SVG Circular offset update
    const ringBar = document.querySelector('.progress-ring-bar');
    if (ringBar) {
      const percentage = this.remainingSeconds / this.totalSeconds;
      const offset = this.circumference - (percentage * this.circumference);
      ringBar.style.strokeDashoffset = isNaN(offset) ? 0 : offset;
    }
  },

  setTimerDuration(secs) {
    if (this.isRunning) this.stopTimer();

    this.totalSeconds = secs;
    this.remainingSeconds = secs;
    
    // Update inputs to match selected preset
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;

    document.getElementById('timer-hours').value = h;
    document.getElementById('timer-minutes').value = m;
    document.getElementById('timer-seconds').value = s;

    this.updateDisplay();
    
    // Enable/Disable reset button
    document.getElementById('btn-timer-reset').disabled = true;
  },

  updateDurationFromInputs() {
    if (this.isRunning) return;

    const h = parseInt(document.getElementById('timer-hours').value) || 0;
    const m = parseInt(document.getElementById('timer-minutes').value) || 0;
    const s = parseInt(document.getElementById('timer-seconds').value) || 0;

    const total = (h * 3600) + (m * 60) + s;
    if (total > 0) {
      this.totalSeconds = total;
      this.remainingSeconds = total;
      this.updateDisplay();
    }
  },

  sanitizeInputs() {
    const hours = document.getElementById('timer-hours');
    const minutes = document.getElementById('timer-minutes');
    const seconds = document.getElementById('timer-seconds');

    if (parseInt(hours.value) < 0) hours.value = 0;
    if (parseInt(minutes.value) < 0) minutes.value = 0;
    if (parseInt(minutes.value) > 59) minutes.value = 59;
    if (parseInt(seconds.value) < 0) seconds.value = 0;
    if (parseInt(seconds.value) > 59) seconds.value = 59;

    this.updateDurationFromInputs();
  },

  toggleTimer() {
    if (this.isRunning) {
      this.stopTimer();
    } else {
      // Prevent running a 0 second timer
      if (this.remainingSeconds <= 0) return;
      this.startTimer();
    }
  },

  startTimer() {
    this.isRunning = true;
    
    // Update Action Buttons
    document.getElementById('timer-play-icon').classList.add('hidden');
    document.getElementById('timer-pause-icon').classList.remove('hidden');
    document.getElementById('btn-timer-reset').disabled = false;
    document.getElementById('timer-inputs').classList.add('hidden');

    // Interval tick every second
    this.intervalId = setInterval(() => {
      if (this.remainingSeconds > 0) {
        this.remainingSeconds--;
        this.updateDisplay();
      } else {
        this.onTimerComplete();
      }
    }, 1000);
  },

  stopTimer() {
    this.isRunning = false;
    
    // Update Action Buttons
    document.getElementById('timer-play-icon').classList.remove('hidden');
    document.getElementById('timer-pause-icon').classList.add('hidden');

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  },

  resetTimer() {
    this.stopTimer();
    this.remainingSeconds = this.totalSeconds;
    this.updateDisplay();

    // Reset controls
    document.getElementById('btn-timer-reset').disabled = true;
    document.getElementById('timer-inputs').classList.remove('hidden');
  },

  onTimerComplete() {
    this.stopTimer();
    this.resetTimer();

    // Trigger Ringtone Overlay using the Alarm Module's overlay framework
    // for seamless and gorgeous UI uniformity!
    const soundSelected = document.getElementById('setting-sound-select').value || 'digital';
    
    const virtualAlarm = {
      id: 'timer-complete',
      label: '타이머 완료!',
      hour: 0,
      minute: 0,
      days: [],
      sound: soundSelected,
      snooze: 'none',
      active: true
    };

    AlarmModule.triggerAlarm(virtualAlarm);
  }
};
