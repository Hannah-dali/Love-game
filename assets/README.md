# Guía de `/assets` — Archivos integrados y fondos opcionales faltantes

El motor renderiza en **HD `1280×720` con `window.devicePixelRatio`** y carga automáticamente cualquier fondo adicional que sumes en `assets/fondos/`.

---

## 1. Archivos reales YA integrados en el juego

| Archivo real encontrado | Uso actual en el juego |
| :--- | :--- |
| `assets/fondos/Atardecer pixel art sobre ciudad neón.png` (`1672×941`) | Escenario del **Mirador** (Misión 1, Misión 11, Misión 12), fondo animado del título y cuadro enmarcado del hogar. |
| `assets/fondos/Universidad.png` (`2048×768`) | Escenario del campus de la **Facultad (UCP)** (Misión 2 y búsquedas de Misión 7, Misión 12 y Mudanza). |
| `assets/fondos/atardecer_base.jpg` (`960×1280`) | Foto real del cielo naranja fuego con arcos y antena en el **Visor de Cámara** y *fallback* Polaroid de la Misión 1. |
| `assets/fondos/crepusculo.jpg` (`720×1280`) | Foto real del crepúsculo violáceo para transición de luz en Misión 1 y recuerdo Polaroid de Misión 11. |
| `assets/fotos/anillo_referencia.jpg` (`890×1600`) | Polaroid real de la propuesta (Misión 12). |
| `assets/fotos/Distintos elementos .png` (`1536×1024` RGBA) | Recortados en HD en `assets/items/`: **anillo dorado** (`anillo_sprite.png`), **sobres negros** cerrados y abiertos, **corazones llenos/vacíos y corazón roto**, rosas, dije y frasco luminoso. |
| `assets/gato/gato esmóquin pixelado.png` (`1536×1024` RGBA) | Recortado en HD como **`assets/sprites/suki.png`** (`idle`, `walk`, `sleep`, `play`) + retrato **`assets/retratos/suki.png`** para **Suki**. |
| `assets/referencias/Player Matias.png` y `Player Hannah.png` (`1536×1024` RGBA) | Spritesheets HD 1:1 (`assets/sprites/matias.png`, `hannah.png`) y 17 retratos faciales en `assets/retratos/`. |
| `assets/referencias/Hoja de sprites de dioses griegos pixel art.png` (`1536×1024` RGBA) | Spritesheets HD de transformación **`assets/sprites/matias_griego.png`** y **`hannah_griego.png`** + retratos griegos para el HUD. |
| `assets/referencias/Hoja de sprites de vestuario griego.png` (`1536×1024` RGBA) | Las **8 prendas individuales** en `assets/items/griego/`: `matias_tunica.png`, `matias_faja.png`, `matias_laurel.png`, `matias_sandalias.png` y `hannah_vestido.png`, `hannah_cinta.png`, `hannah_diadema.png`, `hannah_sandalias.png`. |

---

## 2. Fondos opcionales que todavía faltan en `assets/fondos/`

Mientras no estén estos archivos, el motor dibuja escenarios limpios en **HD `1280×720`** a juego con `Universidad.png` y `Atardecer pixel art sobre ciudad neón.png`. Si querés reemplazar cualquiera por una ilustración propia, solo guardala con este nombre exacto en `assets/fondos/` (recomendado `1920×768` o `2048×768` PNG):

1. `assets/fondos/Plaza.png` — **Plaza / Costanera de día** (Misión 4: Picnic con `40°C`, Misión 5: Coqueteos, Misión 6: Escritorio de la Carta).
2. `assets/fondos/Plaza_noche.png` — **Plaza de noche / crepúsculo** (Misión 7: Rol de Dioses Griegos, Misión 8: Darse la mano, Acto II: Lluvia en el banco).
3. `assets/fondos/Barrio.png` — **Vereda del barrio** (Misión 3: Preparación de invitación al picnic, Acto II: El arte de reparar y Camión de mudanza).
4. `assets/fondos/Calle_noche.png` — **Paseo urbano nocturno con farolas y guirnaldas** (Misión 9: Primer *"te quiero"* y Misión 10: Primer beso).
5. `assets/fondos/Kiosco.png` — **Kiosco "El Faro"** (compra de chipitas, chocolate con leche y almendras y kit rincón de Suki).
6. `assets/fondos/Hogar.png` — **Interior del departamento compartido** (cierre de Mudanza, rincón de Suki y Epílogo).
7. `assets/fondos/Refugio.png` — **Refugio Patitas** (punto de adopción donde conocen a Suki).
8. `assets/fondos/Mapa.png` — **Mapa urbano general** (`2400×720 px` aprox.) si querés una vista aérea ilustrada personalizada.
9. `assets/fondos/atardecer_AAAA-MM-DD.jpg` — Foto dinámica opcional del atardecer del día.

---

## 3. Personalización rápida de diálogos

Todos los textos, opciones buenas/malas, carteles de **Corazón Roto**, fragmentos de los 7 sobres y reglas del validador de la carta están centralizados en **`src/data/dialogues.js`**.
