const feature = document.querySelector('.feature.swiper');

if (feature && typeof Swiper === 'function') {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const transitionDuration = () => parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--motion-duration')
  ) || 0;

  function updateSlideFocus(slider) {
    slider.slides.forEach((slide, index) => {
      slide.inert = index !== slider.activeIndex;
    });
  }

  const slider = new Swiper(feature, {
    speed: transitionDuration(),
    lazyPreloadPrevNext: 1,
    navigation: {
      prevEl: feature.querySelector('[data-slide-prev]'),
      nextEl: feature.querySelector('[data-slide-next]'),
      addIcons: false
    },
    a11y: {
      prevSlideMessage: 'Предыдущий слайд',
      nextSlideMessage: 'Следующий слайд',
      slideLabelMessage: '{{index}} из {{slidesLength}}'
    },
    on: {
      init: updateSlideFocus,
      slideChange: updateSlideFocus
    }
  });

  motionPreference.addEventListener('change', () => {
    slider.params.speed = transitionDuration();
  });
}
