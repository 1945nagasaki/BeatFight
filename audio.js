const songs = [
  {bpm:90, style:0},
  {bpm:130, style:1}
];
let audioContext, soundtrack, importedUrl, musicGeneration = 0;
const trackCache = new Map();

function tone(ctx, start, duration, frequency, volume, type = 'sine', end = frequency) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + duration);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + .009);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
}

function synthesizeTrack(song) {
  const step = 60 / song.bpm;
  const length = 32 * step;
  const ctx = new OfflineAudioContext(1, Math.ceil(length * 22050), 22050);
  const bass = [55,55,65.41,49,55,73.42,65.41,49];
  for (let i = 0; i < 32; i++) {
    const at = i * step;
    const root = bass[Math.floor(i/2) % bass.length] * (song.style ? 1.5 : 1);
    tone(ctx, at, .14, i%4 === 0 ? 140 : 101, .29, 'sine', 37);
    tone(ctx, at + .025, step * .73, root, .14, 'triangle');
    tone(ctx, at + step * .52, .055, song.style ? 950 : 660, .036, 'square');
    if (i%4 !== 3) tone(ctx, at + step * .5, step * .33, root * (i%2 ? 6 : 4), .065, song.style ? 'triangle' : 'sine');
  }
  return ctx.startRendering();
}

function stopMusic() {
  musicGeneration++;
  soundtrack?.stop();
  soundtrack = null;
}

async function startMusic(track) {
  stopMusic();
  const generation = musicGeneration;
  if (track === 'silent') return;
  if (track === 'custom') {
    const audio = new Audio(importedUrl);
    audio.loop = true;
    audio.volume = .45;
    soundtrack = {stop: () => audio.pause(), suspend: () => audio.pause(), resume: () => audio.play().catch(() => {})};
    await audio.play();
    return;
  }
  audioContext ??= new AudioContext();
  await audioContext.resume();
  if (!trackCache.has(track)) trackCache.set(track, synthesizeTrack(songs[Number(track)]));
  const buffer = await trackCache.get(track);
  if (generation !== musicGeneration) return;
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  gain.gain.value = .5;
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain).connect(audioContext.destination);
  source.start();
  soundtrack = {stop: () => {source.stop(); source.disconnect(); gain.disconnect();},
    suspend: () => audioContext.suspend(), resume: () => audioContext.resume()};
  if (match?.paused) soundtrack.suspend();
}

function playImpact(blocked) {
  if (audioContext?.state === 'running') {
    tone(audioContext, audioContext.currentTime, .12, blocked ? 405 : 155, .11, 'triangle', blocked ? 240 : 42);
  }
}
