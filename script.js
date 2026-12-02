const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mouseInput = matchMedia('(hover: hover) and (pointer: fine)');
const menu = document.querySelector('#navigation');
const menuToggle = document.querySelector('.menu-toggle');
const header = document.querySelector('#header');
const hero = document.querySelector('.hero');
const booking = document.querySelector('#booking');
const telegram = document.querySelector('#booking-telegram');
let bookingTrigger;
let smoothScroll = null;
function configureScroll() {
  if (reducedMotion.matches || !mouseInput.matches || typeof Lenis === 'undefined') {
    smoothScroll?.destroy();
    smoothScroll = null;
  } else if (!smoothScroll) {
    smoothScroll = new Lenis({
      duration: 1.1,
      lerp: 0,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: true
    });
    if (booking.open) smoothScroll.stop();
  }
}
reducedMotion.addEventListener('change', configureScroll);
mouseInput.addEventListener('change', configureScroll);
configureScroll();
let scrollFrame = null;
function updateScene() {
  scrollFrame = null;
  header.classList.toggle('scrolled', window.scrollY > 40);
  const progress = Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight));
  hero.style.setProperty('--hero-scale', reducedMotion.matches ? 1 : 1 + progress * .12);
  hero.style.setProperty('--hero-title-shift', reducedMotion.matches ? '0px' : progress * -65 + 'px');
}
window.addEventListener('scroll', () => {
  if (scrollFrame === null) scrollFrame = requestAnimationFrame(updateScene);
}, {passive: true});
window.addEventListener('resize', updateScene);
reducedMotion.addEventListener('change', updateScene);
updateScene();

function setMenu(open) {
  menu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}
menuToggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!header.contains(event.target) && menu.classList.contains('open')) setMenu(false);
});
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link?.hash) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  setMenu(false);
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({preventScroll: true});
  if (smoothScroll) {
    // Lenis 1.3.30 already includes the target's CSS scroll-margin.
    smoothScroll.scrollTo(target);
  } else {
    target.scrollIntoView({behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start'});
  }
});

const bookingMessages = {
  online: 'Юлия, здравствуйте! Хочу обсудить индивидуальную встречу онлайн. Подскажите, пожалуйста, условия и доступное время.',
  moscow: 'Юлия, здравствуйте! Хочу обсудить очную встречу в Москве. Подскажите, пожалуйста, условия и доступное время.',
  group: 'Юлия, здравствуйте! Интересует терапевтическая группа. Подскажите, пожалуйста, есть ли сейчас набор и каковы условия участия.'
};
function updateBookingLink() {
  const format = booking.querySelector('input[name="format"]:checked').value;
  telegram.href = 'https://t.me/yulya_romanuta?text=' + encodeURIComponent(bookingMessages[format]);
}
document.querySelectorAll('[data-booking]').forEach(button => {
  button.addEventListener('click', () => {
    if (!booking.showModal) {
      location.href = 'https://t.me/yulya_romanuta';
      return;
    }
    bookingTrigger = button;
    setMenu(false);
    const format = button.dataset.booking || 'online';
    booking.querySelector('input[value="' + format + '"]').checked = true;
    updateBookingLink();
    smoothScroll?.stop();
    booking.showModal();
  });
});
booking.addEventListener('change', updateBookingLink);
booking.querySelector('.dialog-close').addEventListener('click', () => booking.close());
booking.addEventListener('click', event => {
  if (event.target !== booking) return;
  const box = booking.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) booking.close();
});
booking.addEventListener('close', () => {
  smoothScroll?.start();
  bookingTrigger?.focus();
});
updateBookingLink();

if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, {threshold: .15});
  document.querySelectorAll('[data-reveal]').forEach(element => reveals.observe(element));

  const navigationLinks = Array.from(menu.querySelectorAll('a'));
  const visible = new Set();
  const navigation = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target.id);
      else visible.delete(entry.target.id);
    }
    const active = navigationLinks.find(link => visible.has(link.hash.slice(1)));
    navigationLinks.forEach(link => {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, {rootMargin: '-15% 0px -35% 0px'});
  navigationLinks.forEach(link => navigation.observe(document.querySelector(link.hash)));
}
