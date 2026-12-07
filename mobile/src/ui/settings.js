import { store } from '../core/state.js';
import { toast } from './toast.js';
import { h } from './format.js';
import { CONFIG } from '../config.js';
import { lang, syncLang } from './code.js';

export function openSettings() {
  const dlg = h(`<dialog class="dialog">
    <form method="dialog">
      <p class="eyebrow">Settings</p>
      ${(CONFIG.languages || []).length > 1 ? `<h2>Code language</h2>
      <p class="muted">Every example is written in both languages. Choose which tab opens first. You can switch on any example too.</p>
      <div class="toggle-row" role="radiogroup" aria-label="Code language">
        ${CONFIG.languages.map((l) => `<label class="chip-opt"><input type="radio" name="lang" value="${l.id}" ${lang() === l.id ? 'checked' : ''}> ${l.label} <small>${l.sub}</small></label>`).join('')}
      </div>` : ''}
      <h2>Live data</h2>
      <p class="muted">Recent papers and citation counts come live from <a href="https://openalex.org" target="_blank" rel="noopener">OpenAlex</a> (Crossref as backup) and are cached for a day. Without a key, everyone on your network shares a small free daily budget. You can paste your own free OpenAlex key here — it stays in this browser only.</p>
      <label class="field"><span>OpenAlex API key (optional)</span><input name="key" autocomplete="off" spellcheck="false" placeholder="paste key…"></label>
      <div class="row gap">
        <button class="btn primary" value="save">Save</button>
        <button class="btn ghost" value="cancel">Cancel</button>
        <span class="spacer"></span>
        <button class="btn danger" value="reset" type="submit">Reset my progress</button>
      </div>
    </form></dialog>`);
  document.body.appendChild(dlg);
  dlg.querySelector('[name=key]').value = store.get().apiKey || '';
  dlg.addEventListener('close', () => {
    if (dlg.returnValue === 'save') {
      store.set({ apiKey: dlg.querySelector('[name=key]').value.trim(), lang: dlg.querySelector('[name=lang]:checked')?.value || lang() });
      syncLang(); toast('Saved');
    }
    if (dlg.returnValue === 'reset' && confirm('Erase all progress and your project draft in this browser? This cannot be undone.')) { store.reset(); location.hash = '#/'; toast('Progress reset'); }
    dlg.remove();
  });
  dlg.showModal();
}
