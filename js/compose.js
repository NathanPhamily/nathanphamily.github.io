// Set this to the public Formspree /f/ URL once the destination is verified.
const endpoint = "";
const hosted = /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9_-]+$/.test(endpoint);
const form = document.querySelector('#compose');
const submit = form.querySelector('[type=submit]');
const status = form.querySelector('[role=status]');
const email = document.querySelector('[data-email]').textContent.trim();
if (hosted) {
  submit.textContent = 'Send message';
  document.querySelector('#delivery-note').textContent = 'Your message and reply address go to Nathan through Formspree.';
}
form.addEventListener('input', e => {
  e.target.setCustomValidity('');
  status.textContent = '';
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  for (const field of form.querySelectorAll('input:not([type=hidden]),textarea')) {
    if (!field.value.trim()) {
      field.setCustomValidity('Enter a value here.');
      field.reportValidity();
      return;
    }
  }
  const data = new FormData(form);
  const name = data.get('name').trim();
  if (!hosted) {
    const subject = encodeURIComponent((data.get('topic') || 'Portfolio inquiry') + ' from ' + name);
    const message = data.get('message').trim().replace(/\r?\n/g, '\r\n');
    const body = encodeURIComponent([message, '', name, data.get('email')].join('\r\n'));
    status.textContent = 'Send the draft in your email app. If nothing opens, copy my email address instead.';
    form.dispatchEvent(new Event('lettersent'));
    location.href = 'mailto:' + email + '?subject=' + subject + '&body=' + body;
    return;
  }
  submit.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(endpoint, {method:'POST',body:data,headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw Error();
    form.reset();
    form.dispatchEvent(new Event('lettersent'));
    status.textContent = 'Message sent. Thanks for getting in touch!';
  } catch {
    status.textContent = 'Delivery could not be confirmed. Your text is still here. Try again or email Nathan directly.';
  } finally {
    submit.disabled = false;
  }
});
form.hidden = false;
