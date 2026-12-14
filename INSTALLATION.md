# Instalación de la página pública

1. Crear repo público `FMD-Status` con rama `main`, revisar autorización para publicar los nombres, URLs y datos de disponibilidad. Subir solo los archivos de esta carpeta, nunca el repositorio de pruebas privadas.
2. Settings → General → habilitar Issues. Settings → Pages → Build and deployment → Source → GitHub Actions. Habilitar acciones oficiales según la política de organización. Permitir escritura de Actions sobre Contents/Issues y del publicador autorizado sobre `data/functional.json`.
3. Revisar `config/health-services.json`. Seis URL candidatas iniciales, nueve entradas `null`: no se han probado en red. Configurar únicamente endpoints HTTPS GET/HEAD aprobados, sin autenticación ni datos sensibles. Nunca añadir credenciales al repositorio público.
4. Actions → Deploy status page → Run workflow. GitHub proporciona la URL. La web es accesible sin cuenta. Los resultados permanecen desconocidos hasta ejecutar el monitor.
5. Settings → Secrets and variables → Actions → Variables: `ENABLE_HEALTH=true` para habilitar tráfico. Actions → Availability checks → Run workflow. Comprobar commit de `data/health.json` y actualización de página. El cron es cada cinco minutos (puede retrasarse u omitirse).
6. Watch → Custom → Issues y Settings personal → Notifications → Email para recibir cambios de incidencias. Probar con una Issue manual.
7. Los resultados funcionales se publican desde el monitor autorizado en `data/functional.json`. No requieren despliegue nuevo. Si se queda antiguo, revisar el monitor de origen. La web consulta cada 60 segundos, pero la caché y retrasos de GitHub pueden afectar a la frescura.
8. Confirmar presupuesto de gasto adicional cero en la organización. Runners estándar públicos y Pages para repos públicos están cubiertos por GitHub Free dentro de sus políticas. No usar runners de pago. En caso de interrupción de GitHub, tanto monitor como página pueden quedar indisponibles.

Documentación: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site ; https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows ; https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications .
