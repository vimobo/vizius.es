<script setup>
// Consola para backends sin interfaz: lanza peticiones de muestra y enseña la respuesta.
import { computed, ref } from 'vue'
import { t, tr } from '../../i18n/index.js'

const LIMIT = 20000 // caracteres mostrados como mucho

const props = defineProps({ project: { type: Object, required: true } })

const requests = computed(() => props.project.requests ?? [])
const index = ref(0)
const request = computed(() => requests.value[index.value])
const response = ref(null)
const sending = ref(false)

const urlFor = (item) => props.project.demoUrl.replace(/\/$/, '') + item.path

const pretty = (text) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

async function send() {
  sending.value = true
  response.value = null
  const started = performance.now()
  const { method, body } = request.value
  try {
    const result = await fetch(urlFor(request.value), {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    })
    const text = await result.text()
    response.value = {
      ok: result.ok,
      status: `${result.status} ${result.statusText}`,
      time: Math.round(performance.now() - started),
      body: pretty(text).slice(0, LIMIT),
    }
  } catch {
    response.value = { ok: false, failed: true }
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="console">
    <ul class="requests">
      <li v-for="(item, i) in requests" :key="i">
        <button type="button" :aria-pressed="index === i" @click="((index = i), (response = null))">
          <b>{{ item.method }}</b> {{ tr(item.label) }}
        </button>
      </li>
    </ul>

    <div v-if="request" class="detail">
      <h3>{{ t('code.demo.request') }}</h3>
      <pre>{{ request.method }} {{ urlFor(request) }}<template v-if="request.body">

{{ JSON.stringify(request.body, null, 2) }}</template></pre>
      <button type="button" class="send" :disabled="sending" @click="send">
        {{ sending ? t('code.demo.loading') : t('code.demo.send') }}
      </button>

      <div aria-live="polite">
        <template v-if="response">
          <h3>{{ t('code.demo.response') }}</h3>
          <p v-if="response.failed" class="status is-error">{{ t('code.demo.noResponse') }}</p>
          <template v-else>
            <p class="status" :class="{ 'is-error': !response.ok }">
              {{ response.status }} · {{ response.time }} ms
            </p>
            <pre>{{ response.body }}</pre>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.console {
  display: grid;
  grid-template-columns: minmax(180px, 260px) minmax(0, 1fr);
  height: 100%;
}

.requests {
  margin: 0;
  padding: 12px;
  overflow-y: auto;
  list-style: none;
  border-right: 1px solid rgba(92, 157, 255, 0.25);
}

button {
  width: 100%;
  min-height: 44px;
  margin-bottom: 8px;
  padding: 0 12px;
  font: 500 0.78rem var(--font-code);
  text-align: left;
  color: var(--text);
  background: transparent;
  border: 1px solid rgba(92, 157, 255, 0.35);
  cursor: pointer;
}

button b {
  margin-right: 6px;
  color: var(--code-bright);
}

button[aria-pressed='true'] {
  background: rgba(92, 157, 255, 0.18);
  border-color: var(--code-bright);
}

.detail {
  padding: 16px;
  overflow: auto;
}

h3 {
  margin: 0 0 8px;
  font-size: 0.7rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--code-alt);
}

pre {
  margin: 0 0 14px;
  padding: 12px;
  font: 0.78rem/1.55 var(--font-code);
  white-space: pre-wrap;
  word-break: break-word;
  background: #000;
  border: 1px solid rgba(92, 157, 255, 0.25);
}

.send {
  width: auto;
  padding: 0 22px;
  font-weight: 700;
  text-align: center;
  background: var(--code);
  border-color: var(--code-bright);
}

.send:disabled {
  opacity: 0.6;
  cursor: wait;
}

.status {
  margin: 0 0 8px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--code-alt);
}

.is-error {
  color: #ffb4b4;
}

@media (max-width: 640px) {
  .console {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .requests {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    border-right: 0;
    border-bottom: 1px solid rgba(92, 157, 255, 0.25);
  }

  .requests button {
    width: auto;
    margin: 0;
    white-space: nowrap;
  }
}
</style>
