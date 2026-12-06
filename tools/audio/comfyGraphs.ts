/**
 * Los grafos que se le mandan a ComfyUI, en su formato de API (el mismo que se puede arrastrar a la
 * ventana de ComfyUI para abrirlo a mano). Solo nodos que trae ComfyUI de serie.
 *
 * Generar es la plantilla de Stable Audio 3 de ComfyUI sin el paso que reescribe el texto con Qwen
 * (los textos ya van escritos en el catalogo): checkpoint + codificador t5gemma + KSampler.
 */

/** Un nodo: su clase y sus entradas (un valor, o `[id del nodo, salida]` para enlazar con otro). */
export interface GraphNode {
  readonly class_type: string;
  readonly inputs: Readonly<Record<string, unknown>>;
}

export type ComfyGraph = Readonly<Record<string, GraphNode>>;

/**
 * El modelo, en ComfyUI/models: checkpoints/ y text_encoders/ (docs/PLAN-SONIDO.md). El Small SFX no
 * vale: con ComfyUI 0.45.3 en Mac solo da ruido, con cualquier muestreador.
 */
export const STABLE_AUDIO_3 = { checkpoint: 'stable_audio_3_medium.safetensors', textEncoder: 't5gemma_b_b_ul2.safetensors' } as const;

/** Lo que usa la plantilla de ComfyUI: el modelo esta destilado para pocos pasos y sin guia. */
const SAMPLER = { steps: 8, cfg: 1, sampler_name: 'lcm', scheduler: 'simple', denoise: 1 } as const;

export interface GenerationRequest {
  /** El texto completo, con su "Length: N seconds" al final (como se entreno el modelo). */
  readonly prompt: string;
  /** Lo que se genera, en segundos (algo mas de lo que debe durar el sonido, para que quepa la cola). */
  readonly seconds: number;
  readonly seed: number;
  /** Cuantos candidatos de una vez (comparten semilla y salen distintos). */
  readonly batch: number;
  /** Donde los guarda ComfyUI, dentro de su carpeta output/ (`ilogic/<id>/tanda`). */
  readonly filenamePrefix: string;
}

export function generationGraph(request: GenerationRequest): ComfyGraph {
  return {
    model: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: STABLE_AUDIO_3.checkpoint } },
    textEncoder: { class_type: 'CLIPLoader', inputs: { clip_name: STABLE_AUDIO_3.textEncoder, type: 'stable_audio', device: 'default' } },
    prompt: { class_type: 'CLIPTextEncode', inputs: { clip: ['textEncoder', 0], text: request.prompt } },
    noPrompt: { class_type: 'CLIPTextEncode', inputs: { clip: ['textEncoder', 0], text: '' } },
    silence: { class_type: 'EmptyLatentAudio', inputs: { seconds: request.seconds, batch_size: request.batch } },
    sampler: {
      class_type: 'KSampler',
      inputs: {
        model: ['model', 0],
        positive: ['prompt', 0],
        negative: ['noPrompt', 0],
        latent_image: ['silence', 0],
        seed: request.seed,
        ...SAMPLER,
      },
    },
    decode: { class_type: 'VAEDecodeAudio', inputs: { samples: ['sampler', 0], vae: ['model', 2] } },
    save: { class_type: 'SaveAudio', inputs: { audio: ['decode', 0], filename_prefix: request.filenamePrefix } },
  };
}

/**
 * ACE-Step 1.5, el modelo de musica (plantilla `audio_ace_step_1_5_split` de ComfyUI), en
 * ComfyUI/models: diffusion_models/, text_encoders/ y vae/ (repo `Comfy-Org/ace_step_1.5_ComfyUI_files`
 * de Hugging Face). Stable Audio 3 deja en la musica un fondo de ruido (un siseo que suena a agua) que
 * no se va ni con mas pasos, ni con otro texto ni con limpiadores; ACE-Step suena limpio.
 */
export const ACE_STEP_15 = {
  diffusionModel: 'acestep_v1.5_turbo.safetensors',
  textEncoders: ['qwen_0.6b_ace15.safetensors', 'qwen_1.7b_ace15.safetensors'],
  vae: 'ace_1.5_vae.safetensors',
} as const;

/**
 * Cuanto se aparta ACE-Step de la pista que rehace (0: igual; 1: otra). Con 0,4 se parece mas a la
 * original (de un 70 a un 90 % de las notas, segun la pista) y limpia el ruido de Stable Audio igual que
 * 0,5 (que se queda en un 35-80 %); con 0,3 lo arrastra y con 0,7 sale otra cancion (probado con las 7).
 */
export const REMAKE_DENOISE = 0.4;
/**
 * Lo que la plantilla pide para el texto. Sin letra; sin los codigos de audio del modelo de lenguaje
 * (`generate_audio_codes`), que reinventan la forma de la cancion y se pierde la original. El tempo y la
 * tonalidad son solo una pista: manda la pista de entrada.
 */
const REMAKE_TEXT = {
  lyrics: '[Instrumental]',
  bpm: 110,
  timesignature: '4',
  language: 'en',
  keyscale: 'C major',
  generate_audio_codes: false,
  cfg_scale: 2,
  temperature: 0.85,
  top_p: 0.9,
  top_k: 0,
  min_p: 0,
} as const;
const ACE_SAMPLER = { steps: 8, cfg: 1, sampler_name: 'euler', scheduler: 'simple' } as const;
const ACE_SHIFT = 3;

export interface RemakeRequest {
  /** La pista que se rehace, ya subida a input/ de ComfyUI (`upload`). */
  readonly input: string;
  /** Lo que es la musica, como etiquetas separadas por comas. */
  readonly tags: string;
  readonly seconds: number;
  readonly seed: number;
  /** Cuanto se aparta de la pista (`REMAKE_DENOISE` si no se dice). */
  readonly denoise?: number;
  readonly filenamePrefix: string;
}

/** Vuelve a tocar una pista con ACE-Step 1.5: parte de ella (como de una imagen en img2img) y la deja limpia. */
export function remakeGraph(request: RemakeRequest): ComfyGraph {
  return {
    model: { class_type: 'UNETLoader', inputs: { unet_name: ACE_STEP_15.diffusionModel, weight_dtype: 'default' } },
    shifted: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['model', 0], shift: ACE_SHIFT } },
    textEncoder: {
      class_type: 'DualCLIPLoader',
      inputs: { clip_name1: ACE_STEP_15.textEncoders[0], clip_name2: ACE_STEP_15.textEncoders[1], type: 'ace', device: 'default' },
    },
    vae: { class_type: 'VAELoader', inputs: { vae_name: ACE_STEP_15.vae } },
    prompt: {
      class_type: 'TextEncodeAceStepAudio1.5',
      inputs: { clip: ['textEncoder', 0], tags: request.tags, seed: request.seed, duration: request.seconds, ...REMAKE_TEXT },
    },
    noPrompt: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['prompt', 0] } },
    source: { class_type: 'LoadAudio', inputs: { audio: request.input } },
    encoded: { class_type: 'VAEEncodeAudio', inputs: { audio: ['source', 0], vae: ['vae', 0] } },
    sampler: {
      class_type: 'KSampler',
      inputs: {
        model: ['shifted', 0],
        positive: ['prompt', 0],
        negative: ['noPrompt', 0],
        latent_image: ['encoded', 0],
        seed: request.seed,
        denoise: request.denoise ?? REMAKE_DENOISE,
        ...ACE_SAMPLER,
      },
    },
    decode: { class_type: 'VAEDecodeAudio', inputs: { samples: ['sampler', 0], vae: ['vae', 0] } },
    save: { class_type: 'SaveAudio', inputs: { audio: ['decode', 0], filename_prefix: request.filenamePrefix } },
  };
}

/**
 * Pasa a MP3 y a Opus un audio ya subido a la carpeta input/ de ComfyUI (`input`, con su subcarpeta).
 * Opus va en un contenedor Ogg: el juego lo sirve como `.ogg`, y el MP3 queda para quien no lo toque.
 */
export function encodingGraph(input: string, filenamePrefix: string): ComfyGraph {
  return {
    load: { class_type: 'LoadAudio', inputs: { audio: input } },
    mp3: { class_type: 'SaveAudioMP3', inputs: { audio: ['load', 0], filename_prefix: filenamePrefix, quality: '128k' } },
    opus: { class_type: 'SaveAudioOpus', inputs: { audio: ['load', 0], filename_prefix: filenamePrefix, quality: '128k' } },
  };
}

const isLink = (value: unknown): value is [string, number] => Array.isArray(value) && value.length === 2 && typeof value[0] === 'string';

/**
 * El mismo grafo con los nodos numerados (1, 2, 3...), que es como los guarda ComfyUI: la API acepta
 * nombres, pero para abrirlo a mano en la ventana de ComfyUI mejor como los suyos.
 */
export function withNumberedNodes(graph: ComfyGraph): ComfyGraph {
  const numberOf = new Map(Object.keys(graph).map((name, index) => [name, String(index + 1)]));
  const renumber = (value: unknown): unknown => (isLink(value) ? [numberOf.get(value[0]), value[1]] : value);
  return Object.fromEntries(
    Object.entries(graph).map(([name, node]) => [
      numberOf.get(name),
      {
        class_type: node.class_type,
        inputs: Object.fromEntries(Object.entries(node.inputs).map(([input, value]) => [input, renumber(value)])),
      },
    ]),
  );
}
