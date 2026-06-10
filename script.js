const songs = [
  {
    title: "Blinding Lights",
    artist: "The Weeknd",
    cover:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop",
  },
  {
    title: "Shape of You",
    artist: "Ed Sheeran",
    cover:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop",
  },
  {
    title: "Stay",
    artist: "The Kid LAROI, Justin Bieber",
    cover:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop",
  },
  {
    title: "Levitating",
    artist: "Dua Lipa",
    cover:
      "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=300&h=300&fit=crop",
  },
  {
    title: "Heat Waves",
    artist: "Glass Animals",
    cover:
      "https://images.unsplash.com/photo-1504898770365-14faca6a7320?w=300&h=300&fit=crop",
  },
  {
    title: "Save Your Tears",
    artist: "The Weeknd",
    cover:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop",
  },
  {
    title: "Bad Habit",
    artist: "Steve Lacy",
    cover:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop",
  },
];

const audio = document.getElementById("audioPlayer");
const playBtn = document.getElementById("playBtn");
const playIcon = document.getElementById("playIcon");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const repeatBtn = document.getElementById("repeatBtn");
const progressBar = document.getElementById("progressBar");
const progressFill = document.getElementById("progressFill");
const currentTimeEl = document.getElementById("currentTime");
const totalDurationEl = document.getElementById("totalDuration");
const songTitle = document.getElementById("songTitle");
const artistName = document.getElementById("artistName");
const albumCover = document.getElementById("albumCover");
const albumArt = document.querySelector(".album-art");
const volumeSlider = document.getElementById("volumeSlider");
const playlistEl = document.getElementById("playlist");
const searchInput = document.getElementById("searchInput");

let currentIndex = 0;
let isPlaying = false;
let isShuffled = false;
let repeatMode = 0;
let filteredIndices = null;
let audioInitialized = false;

// Melody definitions for each song
const melodies = [
  {
    tempo: 120,
    notes: [
      262, 330, 392, 523, 392, 330, 262, 330, 440, 523, 659, 523, 440, 330, 392,
      262,
    ],
    type: "square",
    bass: [131, 165, 196, 262, 196, 165, 131, 165],
  },
  {
    tempo: 96,
    notes: [
      294, 370, 440, 587, 440, 370, 294, 370, 494, 587, 740, 587, 494, 370, 440,
      294,
    ],
    type: "triangle",
    bass: [147, 185, 220, 294, 220, 185, 147, 185],
  },
  {
    tempo: 80,
    notes: [
      262, 311, 392, 523, 392, 311, 262, 311, 349, 466, 622, 466, 349, 311, 392,
      262,
    ],
    type: "sawtooth",
    bass: [131, 156, 196, 262, 196, 156, 131, 156],
  },
  {
    tempo: 130,
    notes: [
      330, 415, 494, 659, 494, 415, 330, 415, 554, 659, 831, 659, 554, 415, 494,
      330,
    ],
    type: "square",
    bass: [165, 208, 247, 330, 247, 208, 165, 208],
  },
  {
    tempo: 90,
    notes: [
      262, 294, 330, 392, 330, 294, 262, 294, 392, 440, 523, 440, 392, 294, 330,
      262,
    ],
    type: "sine",
    bass: [131, 147, 165, 196, 165, 147, 131, 147],
  },
  {
    tempo: 110,
    notes: [
      247, 311, 370, 494, 370, 311, 247, 311, 415, 494, 622, 494, 415, 311, 370,
      247,
    ],
    type: "sawtooth",
    bass: [123, 156, 185, 247, 185, 156, 123, 156],
  },
  {
    tempo: 85,
    notes: [
      220, 277, 349, 440, 349, 277, 220, 277, 330, 415, 523, 415, 330, 277, 349,
      220,
    ],
    type: "triangle",
    bass: [110, 139, 175, 220, 175, 139, 110, 139],
  },
];

function audioBufferToWav(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1;
  const bitDepth = 16;
  const data = buffer.getChannelData(0);
  const dataLength = data.length * (bitDepth / 8);
  const headerLength = 44;
  const totalLength = headerLength + dataLength;
  const arrayBuffer = new ArrayBuffer(totalLength);
  const view = new DataView(arrayBuffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, totalLength - 8, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  view.setUint16(32, numChannels * (bitDepth / 8), true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < data.length; i++) {
    const sample = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

async function generateSong(index) {
  const melody = melodies[index];
  const bpm = melody.tempo;
  const beatDuration = 60 / bpm;
  const noteDuration = beatDuration * 2;
  const patternLength = melody.notes.length * noteDuration;
  const songDuration = Math.max(patternLength * 1.5, 20);
  const sampleRate = 44100;

  const ctx = new OfflineAudioContext(1, sampleRate * songDuration, sampleRate);
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.4;
  masterGain.connect(ctx.destination);

  // Melody
  melody.notes.forEach((freq, i) => {
    const startTime = i * noteDuration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = melody.type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, startTime);
    gain.gain.exponentialRampToValueAtTime(0.3, startTime + noteDuration * 0.8);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      startTime + noteDuration - 0.05,
    );
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + noteDuration);
  });

  // Bass
  const bassNoteDuration = beatDuration * 4;
  melody.bass.forEach((freq, i) => {
    const startTime = i * bassNoteDuration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, startTime);
    gain.gain.exponentialRampToValueAtTime(
      0.25,
      startTime + bassNoteDuration * 0.7,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      startTime + bassNoteDuration - 0.05,
    );
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + bassNoteDuration);
  });

  // Chord pad
  for (let i = 0; i < 4; i++) {
    const startTime = i * (songDuration / 4);
    const root = melody.notes[(i * 4) % melody.notes.length];
    [root, root * 1.25, root * 1.5].forEach((harmonyFreq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = harmonyFreq;
      gain.gain.setValueAtTime(0.08, startTime);
      gain.gain.setValueAtTime(0.08, startTime + songDuration / 4 - 0.5);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + songDuration / 4,
      );
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + songDuration / 4);
    });
  }

  const renderedBuffer = await ctx.startRendering();
  const wavBlob = audioBufferToWav(renderedBuffer);
  return URL.createObjectURL(wavBlob);
}

async function initAudio() {
  if (audioInitialized) return;
  audioInitialized = true;

  for (let i = 0; i < songs.length; i++) {
    try {
      songs[i].src = await generateSong(i);
    } catch (e) {
      console.warn("Audio generation failed for song " + i, e);
    }
  }
}

function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getPlaylistIndices() {
  if (filteredIndices) return filteredIndices;
  return songs.map((_, i) => i);
}

function loadSong(index) {
  const song = songs[index];
  if (!song) return;
  songTitle.textContent = song.title;
  artistName.textContent = song.artist;
  albumCover.src = song.cover;
  if (song.src) {
    audio.src = song.src;
    audio.load();
  }
  updatePlaylistHighlight();
}

function playSong() {
  if (!audio.src) return;
  const playPromise = audio.play();
  if (playPromise) {
    playPromise.catch(() => {
      // Autoplay blocked or other issue — stay paused
      isPlaying = false;
    });
  }
  isPlaying = true;
  playIcon.innerHTML =
    '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
  playBtn.title = "Pause";
  albumArt.classList.add("rotating");
  albumArt.classList.remove("paused");
}

function pauseSong() {
  isPlaying = false;
  audio.pause();
  playIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
  playBtn.title = "Play";
  albumArt.classList.add("paused");
}

function togglePlay() {
  if (!audio.src) return;
  if (isPlaying) {
    pauseSong();
  } else {
    playSong();
  }
}

function getNextIndex(current) {
  const indices = getPlaylistIndices();
  const pos = indices.indexOf(current);
  if (pos === -1) return current;
  if (repeatMode === 1) return current;
  const next = (pos + 1) % indices.length;
  return indices[next];
}

function getPrevIndex(current) {
  const indices = getPlaylistIndices();
  const pos = indices.indexOf(current);
  if (pos === -1) return current;
  if (repeatMode === 1) return current;
  const prev = (pos - 1 + indices.length) % indices.length;
  return indices[prev];
}

function getRandomIndex(current) {
  const indices = getPlaylistIndices();
  if (indices.length <= 1) return current;
  let rand;
  do {
    rand = Math.floor(Math.random() * indices.length);
  } while (indices[rand] === current);
  return indices[rand];
}

function nextSong() {
  const next = isShuffled
    ? getRandomIndex(currentIndex)
    : getNextIndex(currentIndex);
  currentIndex = next;
  loadSong(currentIndex);
  playSong();
}

function prevSong() {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  const prev = getPrevIndex(currentIndex);
  currentIndex = prev;
  loadSong(currentIndex);
  playSong();
}

function updatePlaylistHighlight() {
  document.querySelectorAll(".playlist-item").forEach((item) => {
    const songIndex = parseInt(item.dataset.index);
    item.classList.remove("active", "playing");
    if (songIndex === currentIndex) {
      item.classList.add("active", "playing");
      item.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });
}

function renderPlaylist(indices) {
  playlistEl.innerHTML = "";
  (indices || songs.map((_, i) => i)).forEach((i) => {
    const song = songs[i];
    const li = document.createElement("li");
    li.className =
      "playlist-item" + (i === currentIndex ? " active playing" : "");
    li.dataset.index = i;
    li.innerHTML = `
      <span class="pl-index">${i + 1}</span>
      <div class="pl-info">
        <div class="pl-title">${song.title}</div>
        <div class="pl-artist">${song.artist}</div>
      </div>
      <span class="pl-duration">${song.duration || "--:--"}</span>
    `;
    li.addEventListener("click", () => {
      if (currentIndex === i && isPlaying) return;
      currentIndex = i;
      loadSong(currentIndex);
      playSong();
    });
    playlistEl.appendChild(li);
  });
}

function filterPlaylist(query) {
  const q = query.toLowerCase().trim();
  if (!q) {
    filteredIndices = null;
    renderPlaylist();
    return;
  }
  const indices = [];
  songs.forEach((s, i) => {
    if (
      s.title.toLowerCase().includes(q) ||
      s.artist.toLowerCase().includes(q)
    ) {
      indices.push(i);
    }
  });
  filteredIndices = indices;
  renderPlaylist(indices);
  if (indices.length > 0 && indices.indexOf(currentIndex) === -1) {
    currentIndex = indices[0];
    loadSong(currentIndex);
  }
}

function saveState() {
  try {
    localStorage.setItem("musicPlayer_volume", volumeSlider.value);
    localStorage.setItem("musicPlayer_lastSong", currentIndex);
  } catch (e) {}
}

function loadState() {
  try {
    const vol = localStorage.getItem("musicPlayer_volume");
    if (vol !== null) {
      volumeSlider.value = vol;
      audio.volume = parseFloat(vol);
    }
    const last = localStorage.getItem("musicPlayer_lastSong");
    if (last !== null) {
      currentIndex = parseInt(last);
      if (currentIndex >= songs.length) currentIndex = 0;
    }
  } catch (e) {}
}

// Initialize
(async function boot() {
  loadState();
  await initAudio();
  loadSong(currentIndex);
  renderPlaylist();
})();

// Event listeners
playBtn.addEventListener("click", togglePlay);
prevBtn.addEventListener("click", prevSong);
nextBtn.addEventListener("click", nextSong);

shuffleBtn.addEventListener("click", () => {
  isShuffled = !isShuffled;
  shuffleBtn.classList.toggle("active", isShuffled);
});

repeatBtn.addEventListener("click", () => {
  repeatMode = (repeatMode + 1) % 3;
  repeatBtn.classList.remove("active");
  repeatBtn.style.color = "";
  if (repeatMode === 1) {
    repeatBtn.classList.add("active");
    repeatBtn.style.color = "var(--accent)";
  } else if (repeatMode === 2) {
    repeatBtn.classList.add("active");
    repeatBtn.style.color = "var(--blue)";
  }
});

audio.addEventListener("loadedmetadata", () => {
  totalDurationEl.textContent = formatTime(audio.duration);
  const plItems = playlistEl.querySelectorAll(".playlist-item");
  const idx = currentIndex;
  songs[idx].duration = formatTime(audio.duration);
  plItems.forEach((item) => {
    if (parseInt(item.dataset.index) === idx) {
      item.querySelector(".pl-duration").textContent = songs[idx].duration;
    }
  });
});

audio.addEventListener("timeupdate", () => {
  if (audio.duration) {
    const pct = (audio.currentTime / audio.duration) * 100;
    progressFill.style.width = `${Math.min(pct, 100)}%`;
    currentTimeEl.textContent = formatTime(audio.currentTime);
  }
});

audio.addEventListener("ended", () => {
  if (repeatMode === 2) {
    audio.currentTime = 0;
    playSong();
  } else {
    nextSong();
  }
});

progressBar.addEventListener("click", (e) => {
  if (!audio.duration) return;
  const rect = progressBar.getBoundingClientRect();
  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  audio.currentTime = pct * audio.duration;
});

volumeSlider.addEventListener("input", () => {
  audio.volume = parseFloat(volumeSlider.value);
  saveState();
});

searchInput.addEventListener("input", (e) => {
  filterPlaylist(e.target.value);
});

albumArt.addEventListener("click", () => {
  if (isPlaying) {
    pauseSong();
  } else if (audio.src) {
    playSong();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  switch (e.code) {
    case "Space":
      e.preventDefault();
      togglePlay();
      break;
    case "ArrowLeft":
      e.preventDefault();
      prevSong();
      break;
    case "ArrowRight":
      e.preventDefault();
      nextSong();
      break;
  }
});

audio.addEventListener("play", () => {
  isPlaying = true;
  albumArt.classList.remove("paused");
  albumArt.classList.add("rotating");
});

audio.addEventListener("pause", () => {
  isPlaying = false;
  albumArt.classList.add("paused");
});

setInterval(saveState, 5000);
