export type FilterId =
  | "none"
  | "cinematic"
  | "vibrant"
  | "vintage"
  | "noir"
  | "warm"
  | "cool"
  | "dreamy"
  | "contrast";

export type EffectId =
  | "none"
  | "zoom_in"
  | "zoom_out"
  | "punch_in"
  | "shake"
  | "glitch"
  | "rgb_split"
  | "flash"
  | "vignette"
  | "letterbox"
  | "blur_pulse"
  | "motion_blur"
  | "velocity_zoom"
  | "whip_pan"
  | "cinematic_zoom"
  | "light_leaks"
  | "smoke"
  | "lightning"
  | "explosion"
  | "particles"
  | "cartoon_meme";

export type TransitionId =
  | "cut"
  | "fade"
  | "zoom"
  | "flash"
  | "wipe_left"
  | "wipe_right"
  | "whip_left"
  | "whip_right"
  | "light_leak"
  | "glitch";

export type SfxId =
  | "whoosh"
  | "boom"
  | "bass_drop"
  | "cinematic_impact"
  | "dramatic_hit"
  | "riser"
  | "pop"
  | "badumtss"
  | "funny_boing"
  | "record_scratch"
  | "sad_trombone"
  | "levelup"
  | "glitch_sfx"
  | "suspense"
  | "shutter"
  | "beep"
  | "applause"
  | "crowd_cheer"
  | "typewriter"
  | "rewind"
  | "custom";

export type MemeId =
  | "shocked_cat"
  | "cool_dog"
  | "mind_blown"
  | "popcorn_raccoon"
  | "side_eye_dog"
  | "crying_laugh"
  | "evil_genius"
  | "chill_chaos"
  | "wait_what"
  | "to_be_continued"
  | "pashmam"
  | "verified"
  | "rip_card"
  | "lets_go"
  | "oh_no"
  | "like_sub"
  | "che_shod"
  | "khodaya_shokr"
  | "sokoot"
  | "bakht"
  | "bacheha_in"
  | "alaki"
  | "khalas"
  | "be_khoda"
  | "en_emotional_damage"
  | "en_bruh"
  | "en_wasted"
  | "en_no_cap"
  | "en_skill_issue"
  | "en_sus"
  | "en_gg"
  | "en_directed_by"
  | "stk_fire"
  | "stk_100"
  | "stk_trophy"
  | "stk_skull"
  | "stk_crown"
  | "stk_alarm"
  | "stk_clown"
  | "stk_heart"
  | "stk_money"
  | "stk_star"
  | "custom";

export type OverlayAnimationId =
  | "none"
  | "pop"
  | "bounce"
  | "shake"
  | "spin"
  | "scale_zoom"
  | "slide_up"
  | "slide_left"
  | "slide"
  | "fade";

export type MemeAnimation = OverlayAnimationId;

export interface MotionKeyframe {
  offset: number; // 0..1 normalized within clip duration
  x: number; // normalized 0..1 frame X
  y: number; // normalized 0..1 frame Y
  scale: number; // multiplier (e.g. 0.5..2)
  rotation: number; // degrees (-180..180)
}

export type TextStyleId =
  | "bold_pop"
  | "subtitle"
  | "lower_third"
  | "meme_top"
  | "cinematic_title"
  | "callout"
  | "neon_glow"
  | "comic_burst"
  | "handwritten_tag"
  | "breaking_news";

export type AspectRatio = "16:9" | "9:16" | "1:1";

export type ChannelModeId =
  | "football"
  | "boardgame"
  | "eating"
  | "jokes"
  | "shopping"
  | "dubbing";

export type SegmentCategory =
  | "goal"
  | "chance"
  | "lineup"
  | "table"
  | "reaction"
  | "intro"
  | "rules"
  | "countdown"
  | "climax"
  | "fail"
  | "laugh"
  | "buy"
  | "dialogue"
  | "other";

export type SpeedRampPresetId =
  | "none"
  | "montage"
  | "hero_slow"
  | "bullet_time"
  | "flash_in"
  | "flash_out"
  | "jump_cut"
  | "custom";

export type SpeedRampCurve = "linear" | "smooth";

export interface SpeedRampPoint {
  position: number; // 0..1 normalized within segment
  speed: number; // 0.25..4.0 playback multiplier
}

export interface SpeedRampConfig {
  enabled: boolean;
  preset: SpeedRampPresetId;
  startSpeed: number; // 0.25..4.0
  endSpeed: number; // 0.25..4.0
  curve: SpeedRampCurve;
  points: SpeedRampPoint[]; // sorted by position 0..1
}

export type FacecamPosition =
  | "top-right"
  | "top-left"
  | "bottom-right"
  | "bottom-left";

export type FacecamShape = "rounded" | "circle";

export type CameraMode =
  | "pip"
  | "pip_zoom"
  | "facecam_full"
  | "gameplay_full";

export interface FacecamConfig {
  enabled: boolean;
  position: FacecamPosition;
  shape: FacecamShape;
  size: number; // 0.16..0.38 of frame width
  offsetSeconds: number; // sync adjustment relative to main video
  mirror: boolean;
  border: boolean;
  volume: number; // facecam voice volume (0..1.5)
  gameplayVolume?: number; // gameplay audio volume (0..1)
}

export type CameraTrackMode = "follow_subject" | "auto_reframe" | "lock_zoom";

export interface CameraTrackKeyframe {
  time: number; // source time seconds
  x: number; // normalized 0..1 focal point X
  y: number; // normalized 0..1 focal point Y
  zoom: number; // 1.0..2.4
}

export interface CameraTrackingConfig {
  enabled: boolean;
  mode: CameraTrackMode;
  targetX: number; // normalized 0..1 initial focal point
  targetY: number; // normalized 0..1 initial focal point
  zoom: number; // 1.05..2.2
  smoothing: number; // 0..1 (higher = smoother camera pan)
  keyframes: CameraTrackKeyframe[];
}

export type PerformanceProfile = "balanced" | "lite" | "high";

export interface VideoSegment {
  id: string;
  start: number; // source time seconds
  end: number; // source time seconds
  keep: boolean;
  label: string;
  category?: SegmentCategory;
  camMode?: CameraMode;
  speed: number;
  speedRamp?: SpeedRampConfig;
  filter: FilterId;
  effect: EffectId;
  effectIntensity?: number; // 0.2..1.5 (default 1)
  transition: TransitionId;
  transitionDuration?: number; // seconds 0.15..1.2 (default 0.42)
  zoomLevel: number;
  cameraTrack?: CameraTrackingConfig;
  order?: number; // explicit playback order; lower plays first
  protected?: boolean; // locked against AI deletion/modification
}

export type TimelineTrackKind =
  | "video"
  | "broll"
  | "facecam"
  | "audio"
  | "text"
  | "image"
  | "overlay"
  | "fx"
  | "transition"
  | "sfx";

export interface TimelineTrackConfig {
  id: string;
  kind: TimelineTrackKind;
  label: string;
  order: number; // lower = behind/bottom, higher = front/top
  visible: boolean;
  locked: boolean;
  muted: boolean;
  solo: boolean;
  volume: number; // 0..1.5
  opacity: number; // 0..1
  collapsed?: boolean;
}

export interface OverlayVideoClip {
  id: string;
  trackId: string;
  name: string;
  start: number; // timeline seconds
  end: number; // timeline seconds
  trimStart: number; // source offset seconds
  sourceDuration: number;
  x: number; // 0..1 center X
  y: number; // 0..1 center Y
  width: number; // 0.1..1 fraction of frame width
  opacity: number; // 0..1
  volume: number; // 0..1.5
  muted?: boolean;
  mediaRefId?: string;
  objectUrl?: string; // ephemeral, never persisted
  isDemoPattern?: boolean;
  accentColor?: string;
}

export type AnimatedOverlayKind =
  | "rec_badge"
  | "confetti"
  | "speed_lines"
  | "light_leak"
  | "floating_hearts"
  | "pulse_ring"
  | "matrix_rain"
  | "smoke_plume"
  | "lightning_bolt"
  | "explosion_burst"
  | "magic_particles"
  | "cartoon_burst"
  | "arrow_pointer"
  | "highlight_circle"
  | "highlight_box";

export interface AnimatedOverlayClip {
  id: string;
  trackId: string;
  kind: AnimatedOverlayKind;
  label: string;
  start: number;
  end: number;
  opacity: number; // 0..1
  intensity: number; // 0.2..1.5
  color?: string;
  x?: number; // normalized 0..1 anchor X
  y?: number; // normalized 0..1 anchor Y
  scale?: number; // 0.4..2.2
  rotation?: number; // degrees
  targetX?: number; // optional target X for arrow_pointer
  targetY?: number; // optional target Y for arrow_pointer
}

export interface FxLayerClip {
  id: string;
  trackId: string;
  effect: EffectId;
  filter?: FilterId;
  label: string;
  start: number;
  end: number;
  intensity: number; // 0.2..1.5
}

export interface TransitionClip {
  id: string;
  trackId: string;
  transition: TransitionId;
  label: string;
  start: number;
  end: number;
}

export interface AudioClip {
  id: string;
  name: string;
  trackId?: string;
  start: number; // output/timeline start time (seconds)
  duration: number; // duration in seconds
  sourceDuration?: number; // original file duration in seconds
  trimStart: number; // trim offset within audio source file
  volume: number; // 0..1.5
  fadeIn?: number; // seconds
  fadeOut?: number; // seconds
  muted?: boolean;
  mediaRefId?: string; // OPFS media reference key
  objectUrl?: string; // ephemeral in-memory playback URL (never persisted)
}

export interface CustomSfxAsset {
  id: string;
  name: string;
  duration: number;
  mimeType?: string;
  sizeBytes?: number;
  opfsKey?: string;
  objectUrl?: string; // ephemeral playback URL
  createdAt: number;
}

export interface SfxEvent {
  id: string;
  time: number;
  sfxId: SfxId;
  volume: number;
  label: string;
  trackId?: string;
  durationScale?: number; // 0.5..2.0 multiplier for procedural SFX duration
  customAudioRefId?: string; // links to CustomSfxAsset.id
  customAudioUrl?: string; // ephemeral blob/object URL
}

export interface MemeEvent {
  id: string;
  start: number;
  end: number;
  memeId: MemeId;
  caption: string;
  x: number; // 0..1
  y: number; // 0..1
  scale: number; // 0.5..1.6
  animation: MemeAnimation;
  animOut?: OverlayAnimationId;
  animDuration?: number; // seconds 0.12..1.2
  animIntensity?: number; // 0.3..1.8
  rotation?: number; // degrees
  motionKeyframes?: MotionKeyframe[];
  customImageUrl?: string;
  trackId?: string;
}

export interface TextOverlay {
  id: string;
  start: number;
  end: number;
  text: string;
  style: TextStyleId;
  x: number; // 0..1
  y: number; // 0..1
  scale: number;
  customColor?: string;
  trackId?: string;
  animIn?: OverlayAnimationId;
  animOut?: OverlayAnimationId;
  animDuration?: number; // seconds 0.12..1.2
  animIntensity?: number; // 0.3..1.8
  rotation?: number; // degrees
  motionKeyframes?: MotionKeyframe[];
}

export type PhotoAssetRole = "host" | "friend" | "topic";

export interface PhotoAsset {
  id: string;
  label: string;
  role: PhotoAssetRole;
  dataUrl: string;
}

export interface ImageSuggestion {
  id: string;
  time: number;
  duration: number;
  title: string;
  caption: string;
  reason: string;
  visualPrompt: string;
  includeHosts: boolean;
  status: "pending" | "generating" | "added" | "rejected" | "error";
  error?: string;
}

export type SelectionTarget =
  | { type: "segment"; id: string }
  | { type: "sfx"; id: string }
  | { type: "meme"; id: string }
  | { type: "text"; id: string }
  | { type: "audio"; id: string }
  | { type: "broll"; id: string }
  | { type: "overlay"; id: string }
  | { type: "fx"; id: string }
  | { type: "transition"; id: string }
  | null;

export interface AiHistoryEntry {
  id: string;
  prompt: string;
  summary: string;
  timestamp: string;
}

export interface EditorState {
  segments: VideoSegment[];
  sfxEvents: SfxEvent[];
  memeEvents: MemeEvent[];
  textOverlays: TextOverlay[];
  audioClips?: AudioClip[];
  tracks?: TimelineTrackConfig[];
  videoOverlayClips?: OverlayVideoClip[];
  animatedOverlays?: AnimatedOverlayClip[];
  fxClips?: FxLayerClip[];
  transitionClips?: TransitionClip[];
  customSfxAssets?: CustomSfxAsset[];
}

export type EditingStylePresetId =
  | "comedy_meme"
  | "football_cinematic"
  | "gaming_highlights"
  | "challenge_competition"
  | "reaction_commentary"
  | "fast_montage"
  | "documentary_story";

export interface EditingStylePreset {
  id: EditingStylePresetId;
  name: string;
  englishName: string;
  tagline: string;
  accentHex: string;
  filter: FilterId;
  effect: EffectId;
  effectIntensity: number;
  transition: TransitionId;
  transitionDuration: number;
  speedRampPreset: SpeedRampPresetId;
  textStyle: TextStyleId;
  textAnimIn: OverlayAnimationId;
  textAnimOut: OverlayAnimationId;
  sampleText: string;
  sampleColor?: string;
  overlayKind: AnimatedOverlayKind;
  overlayColor?: string;
  overlayIntensity: number;
  sfxPrimary: SfxId;
  sfxSecondary: SfxId;
  mobileCost: "سبک" | "متوسط";
  suggestions: string[];
}

export type ProxyResolution = "360p" | "480p" | "540p" | "720p";
export type ProxyQuality = "fast" | "balanced" | "sharp";
export type ProxyMediaStatus =
  | "none"
  | "queued"
  | "generating"
  | "ready"
  | "interrupted"
  | "unsupported"
  | "error";

export interface ProxySettings {
  enabled: boolean; // use proxies in preview when ready
  autoGenerateForLarge: boolean;
  resolution: ProxyResolution;
  quality: ProxyQuality;
  largeThresholdMB: number;
}

export interface ProxyMediaRecord {
  mediaId: string;
  sourceName: string;
  sourceKind: "main_video" | "facecam_video" | "broll_video";
  sourceSizeBytes: number;
  sourceWidth?: number;
  sourceHeight?: number;
  sourceDurationSec?: number;
  status: ProxyMediaStatus;
  resolution: ProxyResolution;
  quality: ProxyQuality;
  progress: number; // 0..100
  proxyOpfsKey?: string;
  proxySizeBytes?: number;
  codec?: string;
  engine?: "webcodecs_mp4" | "mediarecorder_webm";
  message?: string;
  updatedAt: number;
}

export type ExportResolution = "source" | "720p" | "1080p" | "4k";
export type ExportFps = 30 | 60;
export type ExportQuality = "standard" | "high" | "ultra" | "source_match" | "custom";
export type ExportFormat = "mp4" | "webm";
export type ExportCodec = "auto" | "h264" | "hevc";
export type ExportMode = "quality" | "target_size";
export type ExportTargetSizeGb = 2 | 4 | 6 | 8;
export type ExportEngineKind = "webcodecs_mp4" | "mediarecorder_mp4" | "mediarecorder_webm";

export interface ExportSettings {
  format: ExportFormat;
  resolution: ExportResolution;
  fps: ExportFps;
  quality: ExportQuality;
  includeAudio: boolean;
  codec?: ExportCodec;
  mode?: ExportMode;
  targetSizeGb?: ExportTargetSizeGb;
  customVideoBitrateMbps?: number;
  audioBitrateKbps?: number;
}

export interface ResolutionSupport {
  resolution: ExportResolution;
  width: number;
  height: number;
  fps30: boolean;
  fps60: boolean;
  h264Fps30?: boolean;
  h264Fps60?: boolean;
  hevcFps30?: boolean;
  hevcFps60?: boolean;
}

export interface ExportCapabilities {
  webCodecsVideo: boolean;
  webCodecsAudioAac: boolean;
  webCodecsAudioOpus: boolean;
  h264Supported?: boolean;
  hevcSupported?: boolean;
  mediaRecorderMp4: boolean;
  mediaRecorderWebm: boolean;
  opfsAvailable: boolean;
  opfsWritable: boolean;
  preferredEngine: ExportEngineKind;
  resolutions: ResolutionSupport[];
  storageQuotaBytes: number | null;
  storageUsageBytes: number | null;
  storageFreeBytes: number | null;
  isAndroid: boolean;
}

export interface ExportProgressInfo {
  phase: "preparing" | "audio" | "video" | "muxing" | "verifying" | "done";
  percent: number;
  renderedFrames: number;
  totalFrames: number;
  elapsedSec: number;
  etaSec: number | null;
  speedFps?: number;
  bytesWritten?: number;
  message: string;
}

export interface ExportValidationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ExportValidationReport {
  valid: boolean;
  containerOk: boolean;
  hasMoovOrMoof: boolean;
  hasMdat: boolean;
  hasVideoTrack: boolean;
  hasAudioTrack: boolean;
  sizeBytes: number;
  estimatedBytes: number;
  sizeDeviationPct: number;
  durationSec: number;
  expectedDurationSec: number;
  reason: string;
  checks: ExportValidationCheck[];
}

export interface ExportResultInfo {
  blob: Blob;
  url: string;
  filename: string;
  format: ExportFormat;
  engine: ExportEngineKind;
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  sizeBytes: number;
  estimatedBytes?: number;
  targetVideoBitrateBps?: number;
  targetAudioBitrateBps?: number;
  codecRequested?: ExportCodec;
  elapsedSec?: number;
  videoCodec: string;
  audioCodec: string;
  verified: boolean;
  verificationNote: string;
  validationReport?: ExportValidationReport;
  warning?: string;
  cleanupTempFile?: () => Promise<void>;
}

export interface StoredMediaRef {
  id: string;
  kind: "main_video" | "facecam_video" | "audio_clip" | "broll_video" | "proxy_video" | "custom_sfx";
  name: string;
  mimeType: string;
  sizeBytes: number;
  durationSec?: number;
  opfsKey: string;
  createdAt: number;
}

export interface ProjectRecord {
  id: string;
  name: string;
  version: number;
  updatedAt: number;
  channelMode: ChannelModeId;
  aspectRatio: AspectRatio;
  targetMinutes: number;
  duration: number;
  isDemoMode: boolean;
  isDemoFacecam: boolean;
  facecamName: string | null;
  facecamConfig: FacecamConfig;
  editorState: EditorState;
  aiHistory: AiHistoryEntry[];
  photoAssets: PhotoAsset[];
  mediaRefs: {
    mainVideo?: StoredMediaRef;
    facecamVideo?: StoredMediaRef;
    audioClips?: StoredMediaRef[];
    brollVideos?: StoredMediaRef[];
    proxies?: StoredMediaRef[];
  };
  proxySettings?: ProxySettings;
  proxyRecords?: ProxyMediaRecord[];
}

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  label: string;
  reason: "manual" | "pre_ai" | "pre_export" | "recovery";
  createdAt: number;
  keptDurationSec: number;
  segmentCount: number;
  editorState: EditorState;
  facecamConfig: FacecamConfig;
  aspectRatio: AspectRatio;
  targetMinutes: number;
  channelMode: ChannelModeId;
}

export interface ProjectBackupFile {
  schema: "tadvingar_project_backup_v1";
  exportedAt: number;
  project: Omit<ProjectRecord, "mediaRefs"> & {
    mediaRefs?: ProjectRecord["mediaRefs"];
  };
  snapshots?: ProjectSnapshot[];
}

