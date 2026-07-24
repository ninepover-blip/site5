const LEADS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzrGxH7gwUq1BUmZ0WnVZNAA9RR6ogRyjybbZfnYG2XOfJXh4-Xrqg5jeCDOeVbvAwjGg/exec';

function formatConversionTimeGmt2(date = new Date()) {
  const shifted = new Date(date.getTime() + (2 * 60 * 60 * 1000));
  const pad = (value) => String(value).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}`;
}

function detectCountryByIp(success, failure) {
  let cached = '';
  try { cached = sessionStorage.getItem('atelier_geo_country') || ''; } catch (_) {}
  if (cached) {
    success(cached);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  fetch('https://ipapi.co/json/', { signal: controller.signal })
    .then((response) => {
      if (!response.ok) throw new Error('Geo lookup failed');
      return response.json();
    })
    .then((geo) => {
      const country = String(geo.country_code || '').toLowerCase();
      if (!country) throw new Error('Country is missing');
      try { sessionStorage.setItem('atelier_geo_country', country); } catch (_) {}
      success(country);
    })
    .catch(() => {
      const localeCountry = (navigator.language.split('-')[1] || '').toLowerCase();
      success(localeCountry || 'be');
    })
    .finally(() => clearTimeout(timeout));
}

function getCompletePhoneNumber(input, phoneApi) {
  const formatted = phoneApi?.getNumber();
  if (formatted) return formatted;

  const entered = String(input?.value || '').trim();
  if (!entered) return '';
  if (entered.startsWith('+')) return `+${entered.slice(1).replace(/\D/g, '')}`;

  const dialCode = phoneApi?.getSelectedCountryData()?.dialCode;
  const nationalNumber = entered.replace(/\D/g, '');
  return dialCode ? `+${dialCode}${nationalNumber}` : nationalNumber;
}

const phoneInstances = new Map();
document.querySelectorAll('.phone-input').forEach((input) => {
  if (!window.intlTelInput) return;
  phoneInstances.set(input, window.intlTelInput(input, {
    initialCountry: 'auto',
    geoIpLookup: detectCountryByIp,
    preferredCountries: ['be', 'fr', 'nl', 'de', 'ua', 'ru'],
    separateDialCode: true,
    nationalMode: false,
    loadUtils: () => import('https://cdn.jsdelivr.net/npm/intl-tel-input@24.5.0/build/js/utils.js')
  }));
});

document.querySelectorAll('.lead-form').forEach((form) => {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = form.querySelector('.form-status');
    const button = form.querySelector('button[type="submit"]');
    form.querySelectorAll('[aria-invalid]').forEach((field) => field.removeAttribute('aria-invalid'));
    status.className = 'form-status'; status.textContent = '';
    if (form.website.value) return;
    if (!form.checkValidity()) {
      const invalid = form.querySelector(':invalid');
      invalid?.setAttribute('aria-invalid', 'true');
      status.classList.add('error');
      status.textContent = invalid?.name === 'consent' ? 'Подтвердите согласие на обработку данных.' : 'Пожалуйста, заполните обязательные поля.';
      invalid?.focus(); return;
    }
    const phoneInput = form.querySelector('.phone-input');
    const phoneApi = phoneInstances.get(phoneInput);

    // Дожидаемся загрузки utils.js (валидатора), иначе isValidNumber()
    // всегда вернёт false, даже для правильного номера.
    if (phoneApi?.promise) {
      try { await phoneApi.promise; } catch (_) {}
    }

    const emailInput = form.querySelector('input[name="email"]');
    const email = emailInput.value.trim();

    if (phoneApi && !phoneApi.isValidNumber()) {
      phoneInput.setAttribute('aria-invalid', 'true');
      status.classList.add('error');
      status.textContent = 'Введите корректный номер телефона.';
      phoneInput.focus();
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!emailPattern.test(email)) {
      emailInput.setAttribute('aria-invalid', 'true');
      status.classList.add('error');
      status.textContent = 'Введите корректный email.';
      emailInput.focus();
      return;
    }

    const formData = Object.fromEntries(new FormData(form).entries());
    const query = new URLSearchParams(location.search);
    const data = {
      name: formData.name || '',
      phone: getCompletePhoneNumber(phoneInput, phoneApi),
      email: email,
      lossAmount: formData.lossAmount || '',
      message: formData.message || '',
      'Google Click ID': query.get('gclid') || '',
      'Conversion Name': 'sale',
      'Conversion Time': formatConversionTimeGmt2(),
      gbraid: query.get('gbraid') || '',
      gad_campaignid: query.get('gad_campaignid') || '',
      review: '',
      'Website Domain': location.hostname
    };
    button.disabled = true; button.innerHTML = 'Отправляем… <span>→</span>';
    try {
      await fetch(LEADS_ENDPOINT, {method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data)});
      form.reset(); status.classList.add('success'); status.textContent = 'Спасибо! Заявка отправлена. Мы скоро свяжемся с вами.';
      button.innerHTML = 'Заявка отправлена <span>✓</span>';
    } catch (error) {
      status.classList.add('error'); status.textContent = 'Не удалось отправить заявку. Напишите нам на contact@atelierjuris.be.';
      button.disabled = false; button.innerHTML = 'Попробовать снова <span>→</span>';
    }
  });
});

const cards = [...document.querySelectorAll('.review-card')];
const track = document.querySelector('.reviews-track');
const dots = document.querySelector('.review-dots');
let reviewIndex = 0;
cards.forEach((card, index) => {
  const dot = document.createElement('button');
  dot.type = 'button'; dot.setAttribute('aria-label', `Отзыв ${index + 1}`);
  dot.addEventListener('click', () => showReview(index)); dots?.append(dot);
});
function showReview(index, shouldScroll = true) {
  if (!cards.length) return;
  reviewIndex = (index + cards.length) % cards.length;
  cards.forEach((card, i) => card.classList.toggle('active', i === reviewIndex));
  [...(dots?.children || [])].forEach((dot, i) => dot.classList.toggle('active', i === reviewIndex));
  if (shouldScroll) cards[reviewIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
}
document.querySelector('.next-review')?.addEventListener('click', () => showReview(reviewIndex + 1));
document.querySelector('.prev-review')?.addEventListener('click', () => showReview(reviewIndex - 1));
showReview(0, false);

const header = document.querySelector('.topbar');
const burger = document.querySelector('.burger');
burger?.addEventListener('click', () => {
  const isOpen = header?.classList.toggle('menu-open');
  burger.setAttribute('aria-expanded', String(Boolean(isOpen)));
});
document.querySelectorAll('.mobile-menu a').forEach((link) => link.addEventListener('click', () => {
  header?.classList.remove('menu-open'); burger?.setAttribute('aria-expanded', 'false');
}));
