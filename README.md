# FMD Status (público)

Status page estática, monitor HTTP y persistencia de resultados usando solo GitHub Actions estándar, Issues, Git y Pages. 15 checks de disponibilidad definidos: seis con URL de la colección y nueve sin endpoint público verificado. Las 30 pruebas funcionales se reciben de un repo privado por separado. Todo comienza sin datos. **Antes de publicar, autorizar la difusión de nombres, URLs y estados de servicios.**

Ver `INSTALLATION.md`. Ajustar `config/health-services.json`, habilitar Issues, elegir Pages → GitHub Actions y ejecutar `Deploy status page`. Crear variable `ENABLE_HEALTH=true` únicamente después de revisar endpoints. No guardar credenciales en este repo. El workflow programado comprueba cada cinco minutos (en la práctica puede retrasarse). El sitio lee `data/health.json` y `data/functional.json` desde GitHub Raw cada 60 segundos. No hay un rebuild de Pages por cada actualización de datos.

## Tests locales (sin tráfico externo)

```bash
node --test tests/*.test.mjs
node --check docs/app.js
```

Para previsualizar la web estática con el nombre de repositorio correcto, PowerShell:

```powershell
$env:REPO="MedicalDispenser/FMD-Status"
$env:BRANCH="main"
node src/build-site.mjs
python -m http.server 8000 --directory docs
```

Abrir http://localhost:8000. La página leerá datos publicados si el repo ya existe. Si todavía no existe, aparecerán estados desconocidos. `site-config.js` se genera en el despliegue; no contiene credenciales.

## Modelo

`data/*.json`: `version`, `updatedAt`, `services[id]` con última observación, agregados diarios y lista de incidencias. `up`, `down`, `degraded`, `unknown`. Estado obsoleto tras 15 minutos (health) u 11 horas (funcional). La disponibilidad es el porcentaje de muestras conocidas que no son `down`; las degradadas cuentan como accesibles, no como plenamente correctas. Las duraciones son desde detección hasta recuperación observada; las abiertas muestran tiempo hasta el último fallo comprobado. No es SLA.

## Alertas

Watch → Custom → Issues y activar correo en preferencias personales. Issue pública para errores de health, genérica y sin cuerpo de respuesta. Las Issues funcionales se generan únicamente en el repo privado. Si el monitor se retrasa, la página muestra datos antiguos en lugar de inventar resultados.

## Mantenimiento

Añadir/quitar checks en `config/health-services.json`. HTTPS GET/HEAD exclusivamente, sin datos privados y con autorización. No usar páginas genéricas del proveedor como prueba de funcionalidad del producto. Actualizar `config/functional-services.json` de forma coordinada con el repo privado (IDs iguales). Los workflows de prueba/despliegue se activan al cambiar código o catálogo, no por commits de datos. Para recuperar un workflow programado desactivado, Actions → Enable workflow y Run workflow. Revisar límites de GitHub, retención y crecimiento Git. El historial de incidencias se mantiene en JSON; agregados de más de 365 días siguen en versiones anteriores de Git.
