// Faux Web Audio pour les tests : on y lit les notes et les enregistrements lancés.
export function fakeAudioCtx({ note = () => {}, sample = () => {} } = {}) {
  const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (more = {}) => ({ gain: param(), frequency: param(), Q: param(), detune: param(), playbackRate: param(), connect() {}, disconnect() {}, stop() {}, ...more });
  return {
    currentTime: 0, state: 'running', sampleRate: 48000, destination: {},
    createGain: () => node(), createBiquadFilter: () => node(), createPeriodicWave: () => ({}),
    createOscillator: () => node({ setPeriodicWave() {}, start(when) { note(this.frequency.value, when); } }),
    createBufferSource: () => node({ start(when) { sample(this.buffer, when); } }),
  };
}
