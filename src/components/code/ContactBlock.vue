<script setup>
// Contacto profesional. El correo lo envía un script PHP: la dirección no llega al navegador.
import { reactive, ref, watch } from 'vue'
import contact from '../../data/contact.json'
import github from '../../data/github.json'
import { t } from '../../i18n/index.js'
import { vReveal } from '../../scroll/reveal.js'
import { sfx } from '../../sound/index.js'
import { useCenterWatch } from '../../scroll/useCenterWatch.js'

const REASONS = ['job', 'project', 'collaboration', 'other']

const emit = defineEmits(['image'])
const root = ref(null)
useCenterWatch(root, () => emit('image', github.user.avatar))

const empty = () => ({
  name: '',
  email: '',
  company: '',
  reason: 'job',
  message: '',
  privacy: false,
  website: '', // campo trampa: las personas no lo ven
})

const form = reactive(empty())
const status = ref('idle') // idle, sending, sent, invalid, rate, unavailable
const errors = ref({})

// El resultado del envío se oye: un acorde al enviarse y un tono grave si algo falla.
watch(status, (value) => {
  if (value === 'sent') sfx('success')
  else if (['invalid', 'rate', 'unavailable'].includes(value)) sfx('error')
})

async function send() {
  status.value = 'sending'
  errors.value = {}
  try {
    const response = await fetch('/api/contact.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
      signal: AbortSignal.timeout(25000),
    })
    const result = await response.json()
    if (response.ok && result.ok) {
      Object.assign(form, empty())
      status.value = 'sent'
    } else if (response.status === 422) {
      errors.value = result.errors ?? {}
      status.value = 'invalid'
    } else status.value = response.status === 429 ? 'rate' : 'unavailable'
  } catch {
    status.value = 'unavailable'
  }
}

const fields = [
  { key: 'name', type: 'text', max: 80, auto: 'name', required: true },
  { key: 'email', type: 'email', max: 120, auto: 'email', required: true },
  { key: 'company', type: 'text', max: 120, auto: 'organization' },
]
</script>

<template>
  <section id="contact" ref="root" class="contact">
    <h2 v-reveal="'line'">{{ t('code.contact.title') }}</h2>

    <article v-reveal="'block'" class="card">
      <p>{{ t('code.contact.intro') }}</p>
      <ul class="direct">
        <li>
          <a :href="github.user.url" target="_blank" rel="noopener">{{ t('code.contact.github') }} ↗</a>
        </li>
        <li v-if="contact.email">
          <a :href="`mailto:${contact.email}`">{{ t('code.contact.direct') }}</a>
        </li>
      </ul>
    </article>

    <form v-reveal="'rise'" class="card form" @submit.prevent="send">
      <label v-for="field in fields" :key="field.key" :class="`field field--${field.key}`">
        <span>
          {{ t(`code.contact.fields.${field.key}`) }}
          <small v-if="!field.required">({{ t('code.contact.optional') }})</small>
        </span>
        <input
          v-model.trim="form[field.key]"
          :type="field.type"
          :name="field.key"
          :maxlength="field.max"
          :autocomplete="field.auto"
          :required="field.required"
          :aria-invalid="Boolean(errors[field.key])"
        />
        <em v-if="errors[field.key]">{{ t(`code.contact.errors.${errors[field.key]}`) }}</em>
      </label>

      <label class="field">
        <span>{{ t('code.contact.fields.reason') }}</span>
        <select v-model="form.reason" name="reason">
          <option v-for="reason in REASONS" :key="reason" :value="reason">
            {{ t(`code.contact.reasons.${reason}`) }}
          </option>
        </select>
      </label>

      <label class="field field--wide">
        <span>{{ t('code.contact.fields.message') }}</span>
        <textarea
          v-model.trim="form.message"
          name="message"
          rows="5"
          minlength="10"
          maxlength="2000"
          required
          :aria-invalid="Boolean(errors.message)"
        ></textarea>
        <em v-if="errors.message">{{ t(`code.contact.errors.${errors.message}`) }}</em>
      </label>

      <input v-model="form.website" class="trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />

      <label class="privacy field--wide">
        <input v-model="form.privacy" type="checkbox" name="privacy" required />
        <span>{{ t('code.contact.privacy') }}</span>
      </label>

      <div class="field--wide actions">
        <button type="submit" :disabled="status === 'sending'">
          {{ t(status === 'sending' ? 'code.contact.sending' : 'code.contact.send') }}
        </button>
        <p role="status" aria-live="polite" :class="status">
          <template v-if="['sent', 'invalid', 'rate', 'unavailable'].includes(status)">
            {{ t(`code.contact.result.${status}`) }}
          </template>
        </p>
      </div>
    </form>
  </section>
</template>

<style scoped>
.contact {
  display: grid;
  gap: 18px;
  padding-block: 56px;
}

h2 {
  margin: 0;
  font-size: clamp(1.6rem, 4vw, 2.5rem);
  color: #eef4ff;
}

.card {
  padding: 20px;
  background: rgba(3, 6, 14, 0.92);
  border: 1px solid rgba(92, 157, 255, 0.35);
}

p {
  margin: 0 0 12px;
  font-size: 0.86rem;
  line-height: 1.7;
}

.direct {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.direct a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  font-size: 0.78rem;
  color: var(--text);
  text-decoration: none;
  border: 1px solid var(--code-bright);
}

.direct a:hover {
  background: var(--code);
}

.form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.field--wide {
  grid-column: 1 / -1;
}

.field span {
  display: block;
  margin-bottom: 6px;
  font-size: 0.74rem;
  color: var(--code-alt);
}

small {
  opacity: 0.65;
}

input:not([type='checkbox']),
select,
textarea {
  width: 100%;
  min-height: 46px;
  padding: 10px 12px;
  font: 0.86rem var(--font-code);
  color: var(--text);
  background: #070c18;
  border: 1px solid rgba(207, 224, 255, 0.22);
  border-radius: 0;
}

textarea {
  resize: vertical;
}

input:focus-visible,
select:focus-visible,
textarea:focus-visible,
button:focus-visible,
.direct a:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 1px;
}

[aria-invalid='true'] {
  border-color: #ff8a93 !important;
}

em {
  display: block;
  margin-top: 4px;
  font-size: 0.72rem;
  font-style: normal;
  color: #ffb4b4;
}

.trap {
  position: absolute;
  left: -9999px;
  width: 1px !important;
  height: 1px;
}

.privacy {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 0.76rem;
  line-height: 1.5;
}

.privacy input {
  flex: none;
  width: 22px;
  height: 22px;
  accent-color: var(--code);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

button {
  min-height: 48px;
  padding: 0 28px;
  font: 700 0.84rem var(--font-code);
  color: #fff;
  background: var(--code);
  border: 0;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.actions p {
  margin: 0;
}

.sent {
  color: #8ff0b4;
}

.invalid,
.rate,
.unavailable {
  color: #ffb4b4;
}

@media (max-width: 640px) {
  .form {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
