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

document.querySelectorAll('#play, #watch').forEach(button => {
  button.onclick = () => showPreview();
});
modal.onclose = () => film.pause();
modal.onclick = event => {
  if (event.target === modal) modal.close();
};

document.querySelectorAll('section').forEach(section => {
  const image = section.querySelector('img');
  const views = section.querySelectorAll('[data-view]');
  views.forEach(button => {
    button.onclick = () => {
      views.forEach(view => view.setAttribute('aria-pressed', view === button));
      image.src = 'assets/' + button.dataset.view + '.webp';
      image.alt = button.textContent;
    };
  });
  section.querySelector('.zoom').onclick = () => showPreview(image);
});
