const soundButton = document.querySelector('#sound');
let soundEnabled = true;
let audioContext;
let soundVolume;

try {
  soundEnabled = localStorage.getItem('gomoku-sound') !== 'off';
} catch {
  // Sound still works when browser storage is unavailable.
}

const effects = {
  black: [[410, 0, .07], [190, .018, .08]],
  white: [[520, 0, .06], [240, .015, .075]],
  win: [[523, 0, .14], [659, .11, .14], [784, .22, .26]],
  lose: [[392, 0, .16], [330, .14, .18], [262, .3, .25]],
  draw: [[440, 0, .16], [440, .18, .22]]
};

function unlockSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!soundEnabled || !Audio) return;
  if (!audioContext) {
    audioContext = new Audio();
    soundVolume = audioContext.createGain();
    soundVolume.connect(audioContext.destination);
  }
  if (audioContext.state !== 'running') audioContext.resume().catch(() => {});
}

function playSound(placement, result) {
  if (!soundEnabled || !audioContext) return;
  const start = audioContext.currentTime;
  const notes = [...effects[placement]];
  if (result) {
    notes.push(...effects[result].map(([pitch, offset, duration]) => [pitch, offset + .16, duration]));
  }
  for (const [pitch, offset, duration] of notes) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const time = start + offset;
    oscillator.type = 'triangle';
    oscillator.frequency.value = pitch;
    envelope.gain.setValueAtTime(.001, time);
    envelope.gain.exponentialRampToValueAtTime(.14, time + .008);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(envelope).connect(soundVolume);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }
}

function renderSoundButton() {
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.firstElementChild.textContent = soundEnabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
}

soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  try {
    localStorage.setItem('gomoku-sound', soundEnabled ? 'on' : 'off');
  } catch {
    // Keep the current setting for this page even without storage.
  }
  if (soundVolume) soundVolume.gain.value = Number(soundEnabled);
  unlockSound();
  renderSoundButton();
});

renderSoundButton();
