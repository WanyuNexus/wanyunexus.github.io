const modal = document.querySelector('dialog');
const film = modal.querySelector('video');
const preview = modal.querySelector('img');

function showPreview(image) {
  film.hidden = Boolean(image);
  preview.hidden = !image;
  if (image) {
    preview.src = image.src;
    preview.alt = image.alt;
  }
  modal.showModal();
  if (!image) film.play().catch(() => {});
}

document.querySelectorAll('#play, #watch, #trailer').forEach(button => {
  button.onclick = () => showPreview();
});
modal.onclose = () => film.pause();
modal.onclick = event => {
  if (event.target === modal) modal.close();
};


const stage = document.querySelector('.stage');
const curve = document.querySelector('#curve');
const start = stage.querySelector('circle');
const arrow = document.querySelector('#arrow');
const papers = stage.querySelectorAll('article');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Measure anchors in the resting layout, independent of the entrance transforms.
function connect() {
  const box = stage.getBoundingClientRect();
  const points = [...papers].map((paper, index) => {
    const mark = paper.querySelector('mark');
    const angle = parseFloat(getComputedStyle(paper).getPropertyValue('--tilt')) * Math.PI / 180;
    const cx = paper.offsetWidth / 2, cy = paper.offsetHeight / 2;
    const dx = mark.offsetLeft + mark.offsetWidth * (index ? 1 : .68) - cx;
    const dy = mark.offsetTop + mark.offsetHeight * (index ? .5 : 1) - cy;
    return [paper.offsetLeft + cx + dx*Math.cos(angle) - dy*Math.sin(angle),
      paper.offsetTop + cy + dy*Math.cos(angle) + dx*Math.sin(angle)];
  });
  const [[x,y],[end,v]] = points;
  const u = end + 11;
  const right = Math.max(box.width * .88, u + 23);
  const mid = papers[1].offsetTop - 12;
  curve.setAttribute('d', 'M'+x+' '+y+' C'+x+' '+mid+' '+right+' '+(mid-20)+' '+right+' '+(mid+42)+' Q'+right+' '+v+' '+u+' '+v);
  start.setAttribute('cx',x);
  start.setAttribute('cy',y);
  arrow.setAttribute('transform','translate('+u+' '+v+') rotate(-90)');
}
new ResizeObserver(connect).observe(stage);
document.fonts.ready.then(connect);
connect();
document.querySelector('#replay').onclick = () => {
  stage.getAnimations({subtree:true}).forEach(animation => {
    animation.currentTime = 0;
    animation.play();
  });
};

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('seen');
    observer.unobserve(entry.target);
  });
}, {threshold:.15});
document.querySelectorAll('section:not(#uses)').forEach(section => observer.observe(section));

const cases = document.querySelector('#uses .cases');
const casesObserver = new IntersectionObserver(entries => {
  const entry = entries.at(-1);
  if (entry.intersectionRatio < .35) return;
  cases.closest('section').classList.add('seen');
  casesObserver.disconnect();
}, {threshold: .35});
casesObserver.observe(cases);
