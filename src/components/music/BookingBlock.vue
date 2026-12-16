<script setup>
// Contratación como DJ. El correo lo envía un script PHP: la dirección no llega al navegador.
import { reactive, ref, watch } from 'vue'
import bookings from '../../data/bookings.json'
import { t, tr } from '../../i18n/index.js'
import { vReveal } from '../../scroll/reveal.js'
import { sfx } from '../../sound/index.js'

const EVENT_TYPES = ['club', 'festival', 'rave', 'private', 'other']

const empty = () => ({
  name: '',
  email: '',
  date: '',
  city: '',
  venue: '',
  type: 'club',
  budget: '',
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

const now = new Date()
const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

async function send() {
  status.value = 'sending'
  errors.value = {}
  try {
    const response = await fetch('/api/booking.php', {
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
  { key: 'date', type: 'date', required: true },
  { key: 'city', type: 'text', max: 80, auto: 'address-level2', required: true },
  { key: 'venue', type: 'text', max: 120 },
  { key: 'budget', type: 'text', max: 60 },
]
</script>

<template>
  <section id="bookings" class="booking">
    <h2 v-reveal="'rise'">{{ t('music.booking.title') }}</h2>

    <article v-reveal="'rise'" class="card">
      <p>{{ t('music.booking.intro') }}</p>
      <ul class="styles" :aria-label="t('music.booking.styles')">
        <li v-for="style in bookings.styles" :key="style">{{ style }}</li>
      </ul>
      <ul v-if="bookings.downloads.length" class="downloads">
        <li v-for="file in bookings.downloads" :key="file.url">
          <a :href="file.url" download>{{ tr(file.label) }} ↓</a>
        </li>
      </ul>
    </article>

    <form v-reveal="'rise'" class="card form" @submit.prevent="send">
      <label v-for="field in fields" :key="field.key" :class="`field field--${field.key}`">
        <span>
          {{ t(`music.booking.fields.${field.key}`) }}
          <small v-if="!field.required">({{ t('music.booking.optional') }})</small>
        </span>
        <input
          v-model.trim="form[field.key]"
          :type="field.type"
          :name="field.key"
          :maxlength="field.max"
          :min="field.type === 'date' ? today : undefined"
          :autocomplete="field.auto ?? 'off'"
          :required="field.required"
          :aria-invalid="Boolean(errors[field.key])"
        />
        <em v-if="errors[field.key]">{{ t(`music.booking.errors.${errors[field.key]}`) }}</em>
      </label>

      <label class="field">
        <span>{{ t('music.booking.fields.type') }}</span>
        <select v-model="form.type" name="type">
          <option v-for="type in EVENT_TYPES" :key="type" :value="type">
            {{ t(`music.booking.types.${type}`) }}
          </option>
        </select>
      </label>

      <label class="field field--wide">
        <span>{{ t('music.booking.fields.message') }}</span>
        <textarea
          v-model.trim="form.message"
          name="message"
          rows="5"
          minlength="10"
          maxlength="2000"
          required
          :aria-invalid="Boolean(errors.message)"
        ></textarea>
        <em v-if="errors.message">{{ t(`music.booking.errors.${errors.message}`) }}</em>
      </label>

      <input v-model="form.website" class="trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />

      <label class="privacy field--wide">
        <input v-model="form.privacy" type="checkbox" name="privacy" required />
        <span>{{ t('music.booking.privacy') }}</span>
      </label>

      <div class="field--wide actions">
        <button type="submit" :disabled="status === 'sending'">
          {{ t(status === 'sending' ? 'music.booking.sending' : 'music.booking.send') }}
        </button>
        <p role="status" aria-live="polite" :class="status">
          <template v-if="['sent', 'invalid', 'rate', 'unavailable'].includes(status)">
            {{ t(`music.booking.result.${status}`) }}
          </template>
        </p>
        <a v-if="bookings.contactEmail" :href="`mailto:${bookings.contactEmail}`">
          {{ t('music.booking.direct') }}
        </a>
      </div>
    </form>
  </section>
</template>

<style scoped>
.booking {
  display: grid;
  gap: 18px;
  padding-block: 40px;
}

h2 {
  margin: 0;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  text-shadow:
    0 0 14px #030308,
    0 0 4px #030308;
}

.card {
  padding: 20px;
  background: rgba(10, 2, 4, 0.9);
  border: 1px solid rgba(240, 78, 76, 0.3);
  border-radius: 22px;
}

p {
  margin: 0 0 12px;
  font-size: 0.86rem;
  line-height: 1.7;
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.styles li {
  padding: 6px 14px;
  font-size: 0.74rem;
  border: 1px solid rgba(240, 78, 76, 0.55);
  border-radius: 99px;
}

.downloads {
  margin-top: 12px;
}

a {
  color: var(--music-soft);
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
}

small {
  opacity: 0.6;
}

input:not([type='checkbox']),
select,
textarea {
  width: 100%;
  min-height: 46px;
  padding: 10px 14px;
  font: 0.86rem system-ui, sans-serif;
  color: var(--text);
  background: #140508;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 12px;
}

textarea {
  resize: vertical;
}

input:focus-visible,
input[type='date']:focus-within,
select:focus-visible,
textarea:focus-visible,
button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 1px;
}

[aria-invalid='true'] {
  border-color: var(--music-bright) !important;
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
  accent-color: var(--music);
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
  font: 700 0.84rem var(--font-music);
  color: var(--on-music);
  background: var(--music);
  border: 0;
  border-radius: 99px;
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
