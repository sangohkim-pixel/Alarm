/**
 * NeoAlarm Alarm Management Module
 * Manages alarm list, scheduling, storage, triggering,
 * and the overlay alerting screens.
 */

const AlarmModule = {
  alarms: [],
  checkerIntervalId: null,
  activeTriggeredAlarm: null,
  snoozedAlarms: {}, // key: alarmId, val: Date object

  init() {
    this.loadAlarms();
    this.renderAlarmsList();
    this.startChecker();

    // Attach Event Listeners for trigger overlay buttons
    document.getElementById('btn-trigger-snooze').addEventListener('click', () => this.snoozeActiveAlarm());
    document.getElementById('btn-trigger-dismiss').addEventListener('click', () => this.dismissActiveAlarm());
  },

  loadAlarms() {
    const data = localStorage.getItem('neo_alarms');
    if (data) {
      try {
        this.alarms = JSON.parse(data);
      } catch (e) {
        this.alarms = [];
      }
    } else {
      // Seed initial sample alarms for visual demonstration
      this.alarms = [
        {
          id: 'seed-1',
          label: '오전 기상 알람',
          hour: 7,
          minute: 30,
          days: [1, 2, 3, 4, 5], // Mon-Fri
          sound: 'digital',
          snooze: '5',
          active: true
        },
        {
          id: 'seed-2',
          label: '주말 힐링 시간',
          hour: 10,
          minute: 0,
          days: [6, 0], // Sat, Sun
          sound: 'bell',
          snooze: '10',
          active: false
        }
      ];
      this.saveAlarms();
    }
  },

  saveAlarms() {
    localStorage.setItem('neo_alarms', JSON.stringify(this.alarms));
  },

  getKoreanDayName(dayNum) {
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    return dayNames[dayNum];
  },

  renderAlarmsList() {
    const container = document.getElementById('alarms-list');
    if (!container) return;

    if (this.alarms.length === 0) {
      container.innerHTML = `
        <div class="no-data-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <p>설정된 알람이 없습니다.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = '';

    // Sort alarms by time chronologically
    const sortedAlarms = [...this.alarms].sort((a, b) => {
      if (a.hour !== b.hour) return a.hour - b.hour;
      return a.minute - b.minute;
    });

    sortedAlarms.forEach(alarm => {
      const alarmItem = document.createElement('div');
      alarmItem.className = `alarm-item ${alarm.active ? '' : 'inactive-item'}`;
      alarmItem.dataset.id = alarm.id;

      const hourPad = String(alarm.hour).padStart(2, '0');
      const minPad = String(alarm.minute).padStart(2, '0');
      const ampm = alarm.hour >= 12 ? '오후' : '오전';
      const displayHour = alarm.hour % 12 === 0 ? 12 : alarm.hour % 12;

      // Repeat days rendering
      let daysHtml = '';
      const dayNumbers = [1, 2, 3, 4, 5, 6, 0]; // Mon-Sun order
      dayNumbers.forEach(day => {
        const isActive = alarm.days.includes(day);
        daysHtml += `<span class="alarm-day-indicator ${isActive ? 'active' : ''}">${this.getKoreanDayName(day)}</span>`;
      });

      const soundBadgeLabel = {
        classic: 'Classic',
        digital: 'Digital',
        cyber: 'Cyber',
        bell: 'Gentle Bell'
      }[alarm.sound] || 'Default';

      alarmItem.innerHTML = `
        <div class="alarm-info-block">
          <div class="alarm-time-row">
            <span style="font-size: 13px; font-weight: 600; color: var(--text-secondary); margin-right: 4px;">${ampm}</span>
            <span class="alarm-time-text">${displayHour}:${minPad}</span>
            <span class="alarm-sound-badge">${soundBadgeLabel}</span>
          </div>
          <span class="alarm-label-text">${alarm.label || '알람'}</span>
          <div class="alarm-days-list">
            ${daysHtml}
          </div>
        </div>
        <div class="alarm-controls">
          <label class="switch">
            <input type="checkbox" class="alarm-toggle-checkbox" ${alarm.active ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
          <button class="btn-delete-alarm" title="삭제">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              <line x1="10" y1="11" x2="10" y2="17"></line>
              <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
          </button>
        </div>
      `;

      // Event listener for toggle switch
      alarmItem.querySelector('.alarm-toggle-checkbox').addEventListener('change', (e) => {
        this.toggleAlarmActive(alarm.id, e.target.checked);
      });

      // Event listener for delete button
      alarmItem.querySelector('.btn-delete-alarm').addEventListener('click', () => {
        this.deleteAlarm(alarm.id);
      });

      container.appendChild(alarmItem);
    });
  },

  toggleAlarmActive(id, isActive) {
    const alarm = this.alarms.find(a => a.id === id);
    if (alarm) {
      alarm.active = isActive;
      // If we turn it off, clear any active snooze for this alarm
      if (!isActive && this.snoozedAlarms[id]) {
        delete this.snoozedAlarms[id];
      }
      this.saveAlarms();
      this.renderAlarmsList();
    }
  },

  deleteAlarm(id) {
    this.alarms = this.alarms.filter(a => a.id !== id);
    if (this.snoozedAlarms[id]) {
      delete this.snoozedAlarms[id];
    }
    this.saveAlarms();
    this.renderAlarmsList();
  },

  addNewAlarm(label, hour, minute, days, sound, snooze) {
    const newAlarm = {
      id: 'alarm-' + Date.now(),
      label: label.trim() || '새 알람',
      hour: parseInt(hour),
      minute: parseInt(minute),
      days: days.map(d => parseInt(d)), // ensure numbers
      sound: sound || 'digital',
      snooze: snooze || '5',
      active: true
    };

    this.alarms.push(newAlarm);
    this.saveAlarms();
    this.renderAlarmsList();
  },

  /**
   * Periodically check if any alarms need to trigger
   */
  startChecker() {
    if (this.checkerIntervalId) return;

    this.checkerIntervalId = setInterval(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentSecond = now.getSeconds();
      const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday, etc.

      // Only check triggers at the beginning of each minute (between 0 and 2 seconds)
      // to avoid triggering multiple times in the same minute
      const isStartOfMinute = currentSecond >= 0 && currentSecond <= 2;

      this.alarms.forEach(alarm => {
        if (!alarm.active) return;

        // 1. Check if snooze time is reached (snooze is checked every second)
        const snoozeTime = this.snoozedAlarms[alarm.id];
        if (snoozeTime && Date.now() >= snoozeTime.getTime()) {
          // Snooze expired! Trigger it!
          delete this.snoozedAlarms[alarm.id];
          this.triggerAlarm(alarm);
          return;
        }

        // 2. Regular Alarm Time Check
        if (isStartOfMinute) {
          // Check repeat days. If no days are selected, it triggers any day.
          const dayMatches = alarm.days.length === 0 || alarm.days.includes(currentDay);
          const timeMatches = alarm.hour === currentHour && alarm.minute === currentMinute;

          if (dayMatches && timeMatches) {
            // Check that it's not already in snooze (which overrides normal triggers)
            if (!this.snoozedAlarms[alarm.id]) {
              this.triggerAlarm(alarm);
            }
          }
        }
      });
    }, 1000);
  },

  triggerAlarm(alarm) {
    // Prevent overriding an already ringing alarm
    if (this.activeTriggeredAlarm) return;

    this.activeTriggeredAlarm = alarm;

    // Play procedural alarm sound continuously in loop
    SoundSynth.play(alarm.sound, true);

    // Show Trigger Screen Overlay
    const overlay = document.getElementById('alarm-trigger-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      
      const timePad = String(alarm.hour).padStart(2, '0') + ':' + String(alarm.minute).padStart(2, '0');
      document.getElementById('trigger-time').textContent = timePad;
      document.getElementById('trigger-label').textContent = alarm.label || '알람 울림!';
      
      // Hide Snooze button if snooze option is 'none'
      const snoozeBtn = document.getElementById('btn-trigger-snooze');
      if (alarm.snooze === 'none') {
        snoozeBtn.classList.add('hidden');
      } else {
        snoozeBtn.classList.remove('hidden');
        snoozeBtn.textContent = `다시 알림 (${alarm.snooze}분 스누즈)`;
      }
    }
  },

  snoozeActiveAlarm() {
    const alarm = this.activeTriggeredAlarm;
    if (!alarm) return;

    if (alarm.snooze !== 'none') {
      const snoozeMinutes = parseInt(alarm.snooze) || 5;
      const snoozeTargetDate = new Date(Date.now() + snoozeMinutes * 60 * 1000);
      
      this.snoozedAlarms[alarm.id] = snoozeTargetDate;
      console.log(`Alarm ${alarm.label} snoozed until:`, snoozeTargetDate);
    }

    this.dismissTriggerOverlay();
  },

  dismissActiveAlarm() {
    const alarm = this.activeTriggeredAlarm;
    if (!alarm) return;

    // If this alarm has NO repeat days selected, toggle it to inactive automatically
    if (alarm.days.length === 0) {
      alarm.active = false;
      this.saveAlarms();
      this.renderAlarmsList();
    }

    this.dismissTriggerOverlay();
  },

  dismissTriggerOverlay() {
    // Stop all ringing sounds
    SoundSynth.stop();

    // Hide overlay
    const overlay = document.getElementById('alarm-trigger-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }

    this.activeTriggeredAlarm = null;
  }
};
