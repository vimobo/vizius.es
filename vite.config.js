import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const API_PORT = 5184

// En desarrollo, el formulario de bookings lo atiende el servidor integrado de PHP,
// que escribe los envíos en un archivo temporal en lugar de mandar correos.
function bookingApi() {
  return {
    name: 'booking-api',
    apply: 'serve',
    configureServer(server) {
      const php =
        [process.env.PHP_BIN, 'C:/xampp/php/php.exe'].find((path) => path && existsSync(path)) ?? 'php'
      const child = spawn(php, ['-S', `localhost:${API_PORT}`, '-t', 'public'], {
        env: {
          ...process.env,
          BOOKING_LOG: join(tmpdir(), 'vizius-bookings.log'),
          DOWNLOAD_LIMITS_DIR: join(tmpdir(), 'vizius-descargas-dev'),
        },
        stdio: 'ignore',
      })
      child.on('error', () => server.config.logger.warn('Sin PHP: el formulario de bookings no responderá.'))
      server.httpServer?.on('close', () => child.kill())
      process.on('exit', () => child.kill())
    },
  }
}

export default defineConfig({
  plugins: [vue(), bookingApi()],
  server: {
    port: 5173,
    // Se conserva el Host: el script comprueba que el envío venga de la propia web.
    proxy: { '/api': { target: `http://localhost:${API_PORT}`, changeOrigin: false } },
  },
})
