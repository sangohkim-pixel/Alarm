/**
 * NeoAlarm Sound Synthesizer Engine
 * Uses HTML5 Web Audio API to procedurally generate alarm sounds
 * without needing external audio files. Highly reliable and offline-first!
 */

const SoundSynth = {
  ctx: null,
  activeNodes: [],
  alarmIntervalId: null,
  isPlaying: false,
  isTesting: false,
  currentPreset: 'digital',

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const statusEl = document.getElementById('audio-engine-status');
      if (statusEl) {
        statusEl.textContent = '준비됨';
        statusEl.className = 'status-indicator status-ready';
      }
    } catch (e) {
      console.error('Failed to initialize Web Audio API', e);
      const statusEl = document.getElementById('audio-engine-status');
      if (statusEl) {
        statusEl.textContent = '지원 안 함';
        statusEl.style.background = 'rgba(255, 23, 68, 0.15)';
        statusEl.style.color = '#ff1744';
      }
    }
  },

  resumeContext() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  /**
   * Helper to register nodes for disposal when stopping sound
   */
  trackNode(node) {
    this.activeNodes.push(node);
  },

  /**
   * Stop all active sound synthesis and clear timers
   */
  stop() {
    this.isPlaying = false;
    this.isTesting = false;
    
    if (this.alarmIntervalId) {
      clearInterval(this.alarmIntervalId);
      this.alarmIntervalId = null;
    }

    this.activeNodes.forEach(node => {
      try {
        node.stop();
      } catch (e) {}
      try {
        node.disconnect();
      } catch (e) {}
    });
    this.activeNodes = [];
  },

  /**
   * Play a sound based on a selected preset.
   * Can either play once (for testing) or loop (for actual alarm).
   */
  play(preset, loop = false) {
    this.resumeContext();
    if (!this.ctx) return;

    this.stop();
    this.currentPreset = preset || 'digital';
    
    if (loop) {
      this.isPlaying = true;
      this.triggerSynthesisLoop();
    } else {
      this.isTesting = true;
      this.synthesizePresetOnce();
      // Auto-stop testing after a short duration
      setTimeout(() => {
        if (this.isTesting) this.stop();
      }, preset === 'bell' ? 3000 : 2000);
    }
  },

  triggerSynthesisLoop() {
    const triggerPattern = () => {
      if (!this.isPlaying) return;
      this.synthesizePresetOnce();
    };

    // Trigger immediately
    triggerPattern();

    // Determine interval based on preset
    let intervalTime = 1200; // default for classic/digital
    if (this.currentPreset === 'cyber') intervalTime = 800;
    if (this.currentPreset === 'bell') intervalTime = 3000;

    this.alarmIntervalId = setInterval(triggerPattern, intervalTime);
  },

  synthesizePresetOnce() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.5, now);
    masterGain.connect(this.ctx.destination);

    switch (this.currentPreset) {
      case 'classic':
        this.synthClassic(now, masterGain);
        break;
      case 'digital':
        this.synthDigital(now, masterGain);
        break;
      case 'cyber':
        this.synthCyber(now, masterGain);
        break;
      case 'bell':
        this.synthBell(now, masterGain);
        break;
      default:
        this.synthDigital(now, masterGain);
    }
  },

  /**
   * Classic Dual-tone High-Pitch Beep
   * plays two sharp double beeps
   */
  synthClassic(startTime, outputNode) {
    const createBeep = (time) => {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, time); // A5

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1046.50, time); // C6 (creates a rich harmonic chord)

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(1, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(outputNode);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + 0.2);
      osc2.stop(time + 0.2);

      this.trackNode(osc1);
      this.trackNode(osc2);
    };

    createBeep(startTime);
    createBeep(startTime + 0.25);
  },

  /**
   * Retro 8-bit Arcade Style Arpeggio
   */
  synthDigital(startTime, outputNode) {
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio
    const duration = 0.08;

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime + (idx * duration));

      gain.gain.setValueAtTime(0, startTime + (idx * duration));
      gain.gain.linearRampToValueAtTime(0.8, startTime + (idx * duration) + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + (idx * duration) + duration - 0.01);

      osc.connect(gain);
      gain.connect(outputNode);

      osc.start(startTime + (idx * duration));
      osc.stop(startTime + (idx * duration) + duration);

      this.trackNode(osc);
    });
  },

  /**
   * Cyberpunk heavy resonant sweep
   */
  synthCyber(startTime, outputNode) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, startTime);
    osc.frequency.exponentialRampToValueAtTime(45, startTime + 0.4);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(10, startTime);
    filter.frequency.setValueAtTime(800, startTime);
    filter.frequency.exponentialRampToValueAtTime(100, startTime + 0.35);

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(1, startTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(outputNode);

    osc.start(startTime);
    osc.stop(startTime + 0.5);

    this.trackNode(osc);
  },

  /**
   * Beautiful acoustic chime bell with rich additive harmonics
   */
  synthBell(startTime, outputNode) {
    // Fundamental: D5 (587.33Hz)
    // Harmonics to create metallic bell sound (non-integer ratios add metallic tang)
    const partials = [
      { ratio: 1.0, vol: 1.0, decay: 2.2 },
      { ratio: 2.0, vol: 0.6, decay: 1.6 },
      { ratio: 3.0, vol: 0.4, decay: 1.0 },
      { ratio: 4.2, vol: 0.3, decay: 0.8 }, // Metallic tang
      { ratio: 5.4, vol: 0.25, decay: 0.6 } // High shimmer
    ];

    const baseFreq = 587.33;

    partials.forEach(partial => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * partial.ratio, startTime);

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(partial.vol * 0.5, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + partial.decay);

      osc.connect(gain);
      gain.connect(outputNode);

      osc.start(startTime);
      osc.stop(startTime + partial.decay + 0.1);

      this.trackNode(osc);
    });
  }
};
