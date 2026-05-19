/**
 * NeoAlarm Application Core Orchestrator
 * Integrates tab switching, modal forms, local storage configurations,
 * sound tests, and renders a stunning ambient particles background.
 */

const AppCore = {
  themeColors: {
    'theme-neon-cyan': '#00f0ff',
    'theme-electric-purple': '#be46ff',
    'theme-hot-pink': '#ff2a85',
    'theme-emerald-green': '#00ff7f'
  },
  
  settings: {
    theme: 'theme-neon-cyan',
    defaultSound: 'digital',
    defaultSnooze: '5'
  },

  init() {
    this.loadSettings();
    this.setupTabNavigation();
    this.setupThemeSelector();
    this.setupSoundTest();
    this.setupAlarmModal();
    this.startAmbientParticles();

    // Initialize submodules
    SoundSynth.init();
    ClockModule.init();
    ClockModule.setThemeColor(this.themeColors[this.settings.theme]);
    AlarmModule.init();
    TimerModule.init();
    StopwatchModule.init();

    // Resume Audio Context on initial user click anywhere on page (browser security bypass)
    document.body.addEventListener('click', () => {
      SoundSynth.resumeContext();
    }, { once: true });
  },

  loadSettings() {
    const saved = localStorage.getItem('neo_settings');
    if (saved) {
      try {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      } catch (e) {}
    }

    // Apply settings
    document.body.className = this.settings.theme;
    
    const soundSelect = document.getElementById('setting-sound-select');
    if (soundSelect) soundSelect.value = this.settings.defaultSound;

    const snoozeSelect = document.getElementById('setting-snooze-select');
    if (snoozeSelect) snoozeSelect.value = this.settings.defaultSnooze;

    // Highlight selected theme dot
    const dots = document.querySelectorAll('.theme-dot');
    dots.forEach(dot => {
      if (dot.dataset.theme === this.settings.theme) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  },

  saveSettings() {
    localStorage.setItem('neo_settings', JSON.stringify(this.settings));
  },

  setupTabNavigation() {
    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetTab = btn.dataset.tab;
        
        // Update navigation buttons active state
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Toggle Tab Content Views
        const contents = document.querySelectorAll('.tab-content');
        contents.forEach(content => {
          if (content.id === `${targetTab}-tab`) {
            content.classList.add('active');
          } else {
            content.classList.remove('active');
          }
        });

        // Trigger custom tab layout refreshes if needed
        if (targetTab === 'timer') {
          TimerModule.setupCircularRing();
        }
      });
    });
  },

  setupThemeSelector() {
    const dots = document.querySelectorAll('.theme-dot');
    dots.forEach(dot => {
      dot.addEventListener('click', () => {
        dots.forEach(d => d.classList.remove('active'));
        dot.classList.add('active');

        const newTheme = dot.dataset.theme;
        this.settings.theme = newTheme;
        document.body.className = newTheme;
        
        const accentHex = this.themeColors[newTheme];
        ClockModule.setThemeColor(accentHex);

        this.saveSettings();
      });
    });
  },

  setupSoundTest() {
    const testBtn = document.getElementById('btn-test-sound');
    const select = document.getElementById('setting-sound-select');

    testBtn.addEventListener('click', () => {
      if (SoundSynth.isTesting) {
        SoundSynth.stop();
        testBtn.querySelector('span').textContent = '음원 테스트';
        testBtn.className = 'btn btn-secondary';
      } else {
        const soundSelected = select.value;
        SoundSynth.play(soundSelected, false);
        testBtn.querySelector('span').textContent = '정지';
        testBtn.className = 'btn btn-danger';

        // Listen for when test finished to reset button label
        const checkStop = setInterval(() => {
          if (!SoundSynth.isTesting) {
            testBtn.querySelector('span').textContent = '음원 테스트';
            testBtn.className = 'btn btn-secondary';
            clearInterval(checkStop);
          }
        }, 200);
      }
    });

    // Auto update settings when selects change
    select.addEventListener('change', (e) => {
      this.settings.defaultSound = e.target.value;
      this.saveSettings();
    });

    document.getElementById('setting-snooze-select').addEventListener('change', (e) => {
      this.settings.defaultSnooze = e.target.value;
      this.saveSettings();
    });
  },

  setupAlarmModal() {
    const modal = document.getElementById('alarm-modal');
    const openBtn = document.getElementById('btn-open-alarm-modal');
    const closeBtn = document.getElementById('btn-close-alarm-modal');
    const cancelBtn = document.getElementById('btn-cancel-alarm');
    const form = document.getElementById('alarm-form');

    const openModal = () => {
      modal.classList.remove('hidden');
      
      // Auto pre-populate form with settings defaults
      document.getElementById('alarm-sound').value = this.settings.defaultSound;
      document.getElementById('alarm-snooze').value = this.settings.defaultSnooze;
      
      // Auto set inputs to current hour/minute for easy tweaking
      const now = new Date();
      document.getElementById('alarm-hour').value = String(now.getHours()).padStart(2, '0');
      document.getElementById('alarm-minute').value = String(now.getMinutes()).padStart(2, '0');
      
      document.getElementById('alarm-label').focus();
    };

    const closeModal = () => {
      modal.classList.add('hidden');
      form.reset();
    };

    openBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    // Modal Form Submission
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const label = document.getElementById('alarm-label').value;
      const hour = document.getElementById('alarm-hour').value;
      const min = document.getElementById('alarm-minute').value;
      const sound = document.getElementById('alarm-sound').value;
      const snooze = document.getElementById('alarm-snooze').value;

      // Extract day checkboxes
      const dayCheckboxes = document.querySelectorAll('input[name="alarm-days"]:checked');
      const days = Array.from(dayCheckboxes).map(cb => parseInt(cb.value));

      AlarmModule.addNewAlarm(label, hour, min, days, sound, snooze);
      
      closeModal();
    });

    // Time Input padding formatting
    const padInput = (e) => {
      const val = parseInt(e.target.value) || 0;
      e.target.value = String(val).padStart(2, '0');
    };
    document.getElementById('alarm-hour').addEventListener('change', padInput);
    document.getElementById('alarm-minute').addEventListener('change', padInput);
  },

  /**
   * Premium Background Fluid Mesh Particles Animation
   */
  startAmbientParticles() {
    const canvas = document.getElementById('ambient-particles');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const numParticles = 8; // Small number of large, soft fluid glow bubbles

    class GlowBubble {
      constructor() {
        this.r = Math.random() * 150 + 150; // massive blur radius
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;

        // Bounce gently off boundaries with radius overlap
        if (this.x - this.r < -100 || this.x + this.r > width + 100) this.vx *= -1;
        if (this.y - this.r < -100 || this.y + this.r > height + 100) this.vy *= -1;
      }

      draw() {
        // Draw soft glowing ambient blob
        const gradient = ctx.createRadialGradient(
          this.x,
          this.y,
          0,
          this.x,
          this.y,
          this.r
        );
        
        // Grab current theme color dynamically
        const theme = AppCore.settings.theme;
        const color = AppCore.themeColors[theme] || '#00f0ff';

        gradient.addColorStop(0, color + '07'); // extremely transparent (7% opacity)
        gradient.addColorStop(0.5, color + '02'); // 2% opacity
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, 2 * Math.PI);
        ctx.fillStyle = gradient;
        ctx.fill();
      }
    }

    // Populate particles
    for (let i = 0; i < numParticles; i++) {
      particles.push(new GlowBubble());
    }

    const render = () => {
      // Clear with very subtle overlay
      ctx.fillStyle = 'rgba(0, 0, 0, 0.04)'; // creates small smooth motion trails
      ctx.fillRect(0, 0, width, height);

      particles.forEach(p => {
        p.update();
        p.draw();
      });

      requestAnimationFrame(render);
    };

    render();
  }
};

// Start the entire app on DOM content load
document.addEventListener('DOMContentLoaded', () => {
  AppCore.init();
});
