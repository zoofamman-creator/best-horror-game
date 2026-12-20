// Full-screen overlays: title, death, escape and pause. Shows exactly one at a time and fills in the run statistics.
const ids = ['title', 'dead', 'escape', 'pause'];

export function createScreens() {
  const nodes = Object.fromEntries(ids.map((id) => [id, document.getElementById(`screen-${id}`)]));
  const show = (name) => {
    for (const id of ids) nodes[id].classList.toggle('hidden', id !== name);
  };
  return {
    show,
    hideAll: () => show(null),
    dead(stats, line) {
      document.getElementById('dead-line').textContent = line;
      document.getElementById('dead-stats').textContent = `Survived ${stats.time} - fuses ${stats.fuses}/${stats.needed} - battery left ${stats.battery}%`;
      show('dead');
    },
    escape(stats) {
      document.getElementById('escape-stats').textContent = `Escaped in ${stats.time} - nerve left ${stats.nerve} - battery left ${stats.battery}%`;
      show('escape');
    },
    onStartClick(handler) { document.getElementById('start-button').addEventListener('click', handler); },
    onPauseClick(handler) { nodes.pause.addEventListener('click', handler); },
  };
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
