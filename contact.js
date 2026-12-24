// Contact popup. A static site cannot send mail by itself:
// messages go to the inbox through Web3Forms; the access key below is meant to be public in the page.
// If the key is ever emptied, "Send" opens the visitor's email app with the message already written.
const FORM_KEY = '30d6a71c-c035-40ac-947c-02869642dadf';
const TO = 'techaimzofficial@gmail.com';
{
  const SERVICES = ['Website development', 'Mobile app or game', 'AI integration', 'Desktop app', 'Video editing', 'Graphic design', 'Consultation'];
  const box = document.createElement('dialog');
  box.id = 'contact-box';
  box.setAttribute('aria-labelledby', 'cf-title');
  box.setAttribute('data-lenis-prevent', '');
  box.innerHTML = `
    <form class="cf" novalidate>
      <button type="button" class="cf-close" aria-label="Close">&times;</button>
      <h2 id="cf-title">Tell us about your project</h2>
      <p class="cf-sub">Fill this in and it reaches the Techaimz team.</p>
      <div class="cf-two">
        <label>Name<input name="name" autocomplete="name" required></label>
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
      </div>
      <fieldset>
        <legend>What do you need?</legend>
        ${SERVICES.map((s) => `<label class="cf-pick"><input type="checkbox" name="service" value="${s}"><span>${s}</span></label>`).join('')}
      </fieldset>
      <label>Message<textarea name="message" rows="4" required></textarea></label>
      <input type="checkbox" name="botcheck" class="cf-trap" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="cf-status" role="status"></p>
      <button type="submit" class="btn">${FORM_KEY ? 'Send message' : 'Send with your email app'}</button>
    </form>`;
  document.body.append(box);

  const form = box.querySelector('form');
  const status = box.querySelector('.cf-status');
  const open = (service) => {
    status.textContent = '';
    if (service) form.querySelectorAll('[name=service]').forEach((c) => { c.checked = c.value === service; });
    if (!box.open) box.showModal();
    window.smooth?.stop();
  };
  box.addEventListener('close', () => window.smooth?.start());
  box.querySelector('.cf-close').addEventListener('click', () => box.close());
  // a click on the dimmed backdrop closes it
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

  // Contact links, "Start a project" and "Hire us" open the popup; plain email links stay email links
  const PICK = { Website: 'Website development', 'Mobile app': 'Mobile app or game', AI: 'AI integration', 'Desktop app': 'Desktop app', 'Video editing': 'Video editing', Design: 'Graphic design' };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#contact"], .service a.btn, .dock .mailme, [data-contact]');
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    const i = [...document.querySelectorAll('.service a.btn')].indexOf(a);
    open(i >= 0 ? Object.values(PICK)[i] : null);
  }, true);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const missing = [...form.querySelectorAll('[required]')].find((f) => !f.value.trim() || !f.checkValidity());
    if (missing) {
      status.textContent = missing.type === 'email' && missing.value ? 'That email address does not look right.' : 'Please fill in your name, email and message.';
      missing.focus();
      return;
    }
    const data = new FormData(form);
    const services = data.getAll('service').join(', ') || 'Not chosen';
    const subject = `Project enquiry from ${data.get('name')}`;
    if (!FORM_KEY) {
      const body = `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nNeeds: ${services}\n\n${data.get('message')}`;
      location.href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = `Your email app should open with the message written. Press send there, or write to ${TO}.`;
      return;
    }
    if (data.get('botcheck')) return;
    const send = form.querySelector('[type=submit]');
    send.disabled = true;
    status.textContent = 'Sending…';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: FORM_KEY, subject, name: data.get('name'), email: data.get('email'), services, message: data.get('message') }),
      });
      if (!(await res.json()).success) throw new Error('rejected');
      form.reset();
      status.textContent = 'Sent. We will reply by email.';
    } catch {
      status.textContent = `It did not send. Please write to ${TO} instead.`;
    } finally {
      send.disabled = false;
    }
  });
}
