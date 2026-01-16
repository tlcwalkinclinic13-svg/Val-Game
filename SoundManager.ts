
class SoundManager {
  private ctx: AudioContext | null = null;

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playJump() {
    this.playTone(400, 'square', 0.15);
    setTimeout(() => this.playTone(600, 'square', 0.15), 50);
  }

  playDeath() {
    this.playTone(300, 'sawtooth', 0.3);
    setTimeout(() => this.playTone(200, 'sawtooth', 0.3), 100);
    setTimeout(() => this.playTone(100, 'sawtooth', 0.4), 200);
  }

  playScore() {
    this.playTone(800, 'sine', 0.1, 0.05);
    setTimeout(() => this.playTone(1200, 'sine', 0.1, 0.05), 50);
  }

  playWin() {
    const melody = [523, 659, 784, 1046]; // C5, E5, G5, C6
    melody.forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.5, 0.1), i * 150);
    });
  }

  playSmash() {
    this.playTone(150, 'sawtooth', 0.1, 0.2);
  }
}

export const sounds = new SoundManager();
