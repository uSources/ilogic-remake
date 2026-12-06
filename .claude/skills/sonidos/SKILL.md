---
name: sonidos
description: Use when creating or redoing sound effects, ambiences or music for Ilogic with local AI (Stable Audio 3 in ComfyUI), or when touching tools/audio. Covers the sound catalog, how to generate candidates, the listening page, how picked sounds reach public/assets, and what was learned about the model. The synthesized effects made with Ashfox are the ashfox skill.
---

# Sonidos con IA local (ComfyUI)

Plan y lista de lo que falta: `docs/PLAN-SONIDO.md`. Herramienta: `tools/audio/` (`npm run sonidos`).

## Lo que hace falta

- **ComfyUI abierto** (Comfy Desktop, `http://127.0.0.1:8188`; otro sitio con `COMFYUI_URL`).
- En su carpeta de modelos (`~/ComfyUI-Shared/models` en el equipo del usuario):
  `checkpoints/stable_audio_3_medium.safetensors` y `text_encoders/t5gemma_b_b_ul2.safetensors`
  (repo `Comfy-Org/stable-audio-3` de Hugging Face, sin registro). Es gratis y local.
- Para la musica, ademas, **ACE-Step 1.5** (repo `Comfy-Org/ace_step_1.5_ComfyUI_files`, unos 9,3 GB):
  `diffusion_models/acestep_v1.5_turbo.safetensors`, `text_encoders/qwen_0.6b_ace15.safetensors` y
  `qwen_1.7b_ace15.safetensors`, y `vae/ace_1.5_vae.safetensors`.
- macOS: el FLAC de ComfyUI se pasa a WAV con `afconvert` (no hay ffmpeg); el MP3 y el Opus los
  codifica el propio ComfyUI.

## Flujo

```sh
npm run sonidos -- lista                          # catalogo y cuantos candidatos tiene cada uno
npm run sonidos -- generar shot_flak,amb_sea      # 4 candidatos de cada uno (--tandas 3: 12)
npm run sonidos -- escuchar                       # abre la pagina para oirlos (http://localhost:5180)
npm run sonidos -- oir shot_flak 2,5              # o los suena en la terminal (afplay), sin navegador
npm run sonidos -- elegir shot_flak 2,5,7         # efectos: tantos como variantes
npm run sonidos -- rehacer game_plains 2          # musica: el 2, vuelto a tocar limpio con ACE-Step (o el boton de la pagina)
npm run sonidos -- elegir amb_sea 3               # ambientes y musica: uno
npm run sonidos -- grafo shot_flak                # el grafo para abrirlo a mano en ComfyUI
```

- **Catalogo** (`tools/audio/catalog/`, un fichero por grupo y `index.ts` que los junta): id, clase
  (`sfx`; `voice`, las de los muñecos; `nature`, los animales y el trueno, sin el estilo de guerra de
  juguete; `zone` y `ambient`; `music`, `jingle`), texto en ingles (solo lo que suena), segundos y
  variantes. El estilo comun de cada clase y como se recorta
  estan en `soundKinds.ts`: cambiar el estilo de todo es tocar `style` alli.
- **Escuchar**: la pagina (`tools/audio/out/index.html`) abierta como fichero (doble clic, o desde la
  app de Claude) no suena: el navegador no carga los audios de al lado. Por eso `escuchar` la sirve
  (`listeningServer.ts`, con rangos de bytes, que Safari pide) y la pagina avisa si no la sirve nadie.
- **Candidatos** en `tools/audio/out/<id>/` (fuera de git): `<n>.wav` ya recortado, `raw/<n>.flac` tal
  cual salio y `candidates.json` (semilla y texto de cada uno). Se numeran seguidos entre tandas.
- **Elegir** deja: efectos en `public/assets/sfx/<id>_<n>.wav` (mono 48 kHz, pico -1 dB; -10 los
  `soft` del catalogo, que suenan muchas veces seguidas: el pico se pone al generar) y rehace
  `src/audio/soundList.ts` desde los WAV de la carpeta (`tools/audio/soundList.mjs`, la misma que usa
  Ashfox: ninguna herramienta borra de la lista los de la otra); ambientes en
  `public/assets/ambient/<id>.ogg|mp3` y musica en `public/assets/music/<id>.ogg|mp3` (bucle cerrado
  con un fundido del final sobre el principio). Al elegir musica se rehace `src/audio/musicList.ts` (`tools/audio/musicList.mjs`)
  con las pistas que hay: el juego solo rota entre esas.
- **Un efecto, una herramienta**: `elegir` no pisa un efecto que hace Ashfox (`tools/art/ashfox/sounds/<id>.ashfox`).
  Para rehacerlo con IA: quitarlo de `tools/art/ashfox/models/sounds.mjs` y su `.ashfox`, y ponerlo en el catalogo.
- **Nombres con sustituto** (`src/audio/soundNames.ts`): el juego ya pide los efectos del catalogo por su
  nombre; mientras no se elija uno, suena su sustituto (o nada) y en cuanto se elige suena el suyo, sin
  tocar codigo. Un id nuevo: al catalogo y a `SOUND_FALLBACKS`, y pedirlo donde toque (`soundCues.ts`,
  `eventSteps.ts`, `turnControls.ts`; un boton, con `data-sound`). Los ambientes van por nombre en
  `src/audio/ambientNames.ts` (de zona, de fondo y de clima). La musica va por el nombre de la pista
  (`src/audio/musicPlaylists.ts`, `playlistFor`): el menu rota entre las `menu*` y la partida empieza por
  la de su tema (`game_<tema>`, id de themes.json en minusculas: `game_desert`) y sigue con las demas
  `game*` barajadas, la `game` de 2013 incluida. Una pista nueva: al catalogo con ese prefijo y
  `npm run sonidos -- elegir`; sin tocar codigo (`elegir` la apunta en `musicList.ts` y ya suena).
- **Sonido 3D**: lo del tablero suena desde su sitio (`docs/ARQUITECTURA.md`, "Sonido 3D"); para
  comprobarlo sin oir, `window.ilogic3d.recentSounds()` en la partida.

## Lo aprendido del modelo

- **La musica de Stable Audio lleva un fondo de ruido** (un siseo que al usuario le suena a agua) que no
  se va con mas pasos, ni con `cfg` y texto negativo, ni cambiando instrumentos, ni con limpiadores
  (filtros, resta espectral: suena a lata; los Mel-Roformer y UVR "denoise" apenas lo tocan). Lo que
  funciona: generar con Stable Audio, elegir la que guste y **rehacerla con ACE-Step 1.5** (`rehacer`):
  parte de la pista (como img2img) con `denoise` 0,4, sin letra y sin sus codigos de audio. Suena a la
  misma cancion (de un 70 a un 90 % de las notas, segun la pista; con 0,5, un 35-80 %) y queda igual de
  limpia. Con 0,3 arrastra el ruido; con 0,7, o con los codigos de audio, sale otra cancion
  (`comfyGraphs.ts`, `remakeGraph`). `--denoise` y `--tandas` (otras semillas) para probar; en la pagina,
  el boton "Rehacer" usa 0,4.
  ACE-Step desde cero tambien suena limpio, pero hace canciones con intro y final, no un bucle.

- **Stable Audio 3 Medium** (9,2 GB): efectos, ambientes y musica instrumental. 8 pasos, `cfg` 1,
  `lcm`/`simple` (lo de la plantilla de ComfyUI). En el M4 Max, 4 candidatos de 1-2 s en unos 5 s y
  4 de 40 s en unos 25 s.
- **Small SFX no vale**: con ComfyUI 0.45.3 en Mac solo da ruido, con cualquier muestreador.
- El texto acaba en `Length: N seconds` (entero): asi se entreno. Se genera algo mas largo (la cola, o
  el fundido del bucle) y luego se recorta.
- "Single", "one short burst" ayudan a que salga uno solo (si no, rafagas o varios pasos seguidos). Un
  tic de reloj sin "single" sale casi siempre como tic-tac pegado (un segundo clic a unos 40 ms): con
  "A single ... tick, one short click" salen limpios uno de cada tres o cuatro.
- Ambientes (lo vimos con la nieve): pedir algo cercano y en miniatura ("close and focused",
  "miniature") llena el viento de chasquidos que suenan a crujido de bicho; por eso el estilo de zona
  dice "toy diorama landscape, smooth, airy". "Snow", "frozen" o "icy" tambien tiran a crujir, y
  "whistling" mete una nota pura que se oye como campanitas (el fondo de la nieve, `amb_snowy`, la tiene
  y gusta). Para descartar sin oir: contar subidas bruscas por segundo (crujido) y buscar un pico que
  destaque mucho en el espectro (silbido).
- No oye por ti: mirar el espectrograma ayuda a descartar basura (ruido sin ataque ni cola), pero
  quien elige es el usuario escuchando la pagina de candidatos. Si lo delega, se elige por medidas: que
  acabe solo y no cortado por el limite de duracion (la cola de los ultimos 0,1 s muy por debajo del
  pico), tonal donde debe (bocinas, voces, llamadas: autocorrelacion alta y tono estable), las rafagas
  que pide el texto (la rana croa dos veces) y el tono de cada uno frente a los suyos (el camion mas
  grave que el jeep).
- Las caidas: el soldado de juguete que se vuelca ("plastic toy soldier knocked over") no gusto; si "a short
  pained cry, then a heavy thud", aunque el estilo de efectos diga "no voices" (el quejido sale igual).
- Voces: "squeaky high-pitched" salia de pito y no gusto; un balbuceo "warm mid-pitched" sale mas tonal
  (unos 350 Hz). Por walkie-talkie sale apagado y con el tono inestable: solo para el piloto. Lo que
  dura mas de lo pedido se corta con el fundido: pedir la duracion que de verdad tiene la frase.
- Avisos (los de la partida en linea): los objetos de verdad (timbre de puerta, enchufe, silbato) no
  gustaron nada; los juguetes con nota si (cajita de musica, campanita, corneta de hojalata). Probar
  varias ideas a la vez (una tanda o dos de cada texto) y que el usuario elija entre ellas: la pagina
  agrupa los candidatos por texto. "Blown once" sale como dos pitidos con un segundo entre medias;
  "descending" no baja la nota, "sliding down in pitch" si; "a click followed by a beep" da solo el clic.
- Licencia (Stability AI Community): lo generado es del usuario y se puede usar gratis por debajo de 1 M$ al año.
