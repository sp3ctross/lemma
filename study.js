const $ = selector => document.querySelector(selector);
// The three hints are written examples, not live inference. No chat data is sent or stored.
const deck = [
  ['Geometry', 'What is the surface area of this torus?', 'torus.webp', 'Torus with major radius R and tube radius r', 'A = 4π²Rr'],
  ['Calculus', 'What is the area under sin x from 0 to π?', 'sine.svg', 'A sine wave with the first half-period shaded', 'Area = 2 square units'],
  ['Physics', 'What is the period for small swings?', 'pendulum.svg', 'A simple pendulum of length L in uniform gravity g', 'T = 2π√(L/g)']
];
const hints = [
  'The small circle travels around a larger one. Which two lengths could you multiply?',
  'Find an antiderivative of sine. What values does it take at the two endpoints?',
  'For a small swing, gravity pulls the bob back like a spring. Which time scale can you build from L and g?'
];
const hint = $('#hint');
function displayHint(open) {
  hint.setAttribute('aria-expanded', String(open));
  $('#hint span').textContent = open ? 'Diagram' : 'AI hint';
  $('#hint-text').textContent = open ? hints[current] : '';
  $('#hint-box').hidden = !open;
  $('#diagram').hidden = open;
}
hint.onclick = () => displayHint($('#hint-box').hidden);
let current = 0;
const sheet = $('#sample');
const show = $('#show');
const grades = $('#grades');
const answer = $('#answer');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
function move(step, fromGrades = false) {
  current = (current + step + deck.length) % deck.length;
  const [subject, prompt, file, alt] = deck[current];
  sheet.classList.remove('revealed');
  displayHint(false);
  hint.hidden = show.hidden = false;
  grades.hidden = answer.hidden = true;
  answer.textContent = '';
  $('#subject').textContent = subject;
  $('#counter').textContent = `${current + 1} / ${deck.length}`;
  $('#prompt').textContent = prompt;
  $('#diagram').src = 'assets/' + file;
  $('#diagram').alt = alt;
  if (fromGrades) show.focus({preventScroll: true});
  if (motion.matches) sheet.animate([{transform:`translate(${step * 14}px, 6px) rotate(${step * 3}deg)`,opacity:0.65},{transform:'none',opacity:1}],{duration:270,easing:'ease-out'});
}
$('#prev').onclick = () => move(-1);
$('#next-card').onclick = () => move(1);
show.onclick = () => {
  answer.textContent = deck[current][4];
  sheet.classList.add('revealed');
  grades.hidden = answer.hidden = false;
  displayHint(false);
  hint.hidden = show.hidden = true;
  grades.children[0].focus({preventScroll: true});
};
// This is a three-card sample, not a scheduler. Revisit misses; store no progress.
Array.from(grades.children).forEach((button, index) => {
  button.onclick = () => move(index === 0 ? 0 : 1, true);
});
document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || $('dialog[open]')) return;
  const box = sheet.getBoundingClientRect();
  if (box.top > innerHeight * .8 || box.bottom < innerHeight * .25) return;
  const here = sheet.contains(e.target);
  if (e.code === 'Space' && !show.hidden && (e.target === document.body || e.target === show)) {
    e.preventDefault(); show.click();
  } else if (here && e.key === 'ArrowRight') move(1, grades.contains(e.target));
  else if (here && e.key === 'ArrowLeft') move(-1, grades.contains(e.target));
  else if (here && e.key === 'Escape') displayHint(false);
  else if (here && !grades.hidden && /^[1-4]$/.test(e.key)) grades.children[Number(e.key)-1].click();
});

const shots = [
  ['Reading', 'Geometry reading note with the surface area formula highlighted in Lemma'],
  ['Recall', 'Torus review card before the answer is shown'],
  ['AI Tutor', 'Asking for a hint in the AI Tutor while the answer is hidden'],
  ['Review', 'The revealed formula and the four review grades in Lemma']
];
const steps = document.querySelectorAll('[data-view]');
const screenShot = $('#screen');
steps.forEach((step, index) => {
  step.onclick = () => {
    steps.forEach(s => s.setAttribute('aria-pressed', String(s === step)));
    screenShot.src = `assets/${step.dataset.view}.webp?v=paper2`;
    screenShot.alt = shots[index][1];
    $('#legend').textContent = `Fig. ${index+1}   ${shots[index][0]}`;
  };
});
const viewer = $('#viewer');
const video = $('video');
const enlarged = $('#enlarged');
function openPreview(isMovie) {
  video.hidden = !isMovie;
  enlarged.hidden = isMovie;
  if (!isMovie) {
    enlarged.src = screenShot.src;
    enlarged.alt = screenShot.alt;
  }
  viewer.showModal();
  if (isMovie) {

    video.play().catch(() => { /* The poster and play control remain available. */ });
  }
}
$('#zoom').onclick = () => openPreview(false);
viewer.onclose = () => {
  video.pause();
  if (video.readyState) video.currentTime = 0;
};
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.dismiss').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
});
function intercept(selector, action) {
  document.querySelectorAll(selector).forEach(link => link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !viewer.showModal) return;
    e.preventDefault(); action(link);
  });
}
const transcript = $('#transcript');
const launch = { text: transcript.textContent, label: video.getAttribute('aria-label'), poster: video.poster };
intercept('[data-watch]', link => {
  video.poster = link.querySelector('img')?.src || launch.poster;
  video.setAttribute('aria-label', link.dataset.label || launch.label);
  transcript.textContent = link.dataset.caption || launch.text;
  video.src = link.href;
  openPreview(true);
});
intercept('[data-download]', () => $('#download-box').showModal());
$('#copy-hash').onclick = async e => {
  const button = e.currentTarget;
  try {
    await navigator.clipboard.writeText($('#hash').textContent);
    button.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#hash'));
    const selection = getSelection();
    selection.removeAllRanges(); selection.addRange(range);
    button.textContent = 'Checksum selected — copy manually';
  }
};
function followAnchor() { if (location.hash === '#waitlist') $('#waitlist').open = true; }
window.addEventListener('hashchange',followAnchor);
followAnchor();
