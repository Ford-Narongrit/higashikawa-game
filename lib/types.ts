export type Room = "A" | "B" | "C" | "D" | "E" | "F";
export const ROOMS: Room[] = ["A", "B", "C", "D", "E", "F"];

export type ScreenView = "join" | "teams" | "rules1" | "game1" | "rules2" | "game2" | "leaderboard" | "tree" | "credits" | "finale" | "video" | "board";
export const SCREEN_VIEWS: ScreenView[] = ["join", "teams", "rules1", "game1", "rules2", "game2", "leaderboard", "tree", "credits", "finale", "video", "board"];
/** Views offered in the /admin menu ("tree" still works but is no longer used at the event). */
export const MENU_VIEWS: ScreenView[] = SCREEN_VIEWS.filter((v) => v !== "tree" && v !== "video");

export type Team = {
  id: number;
  key: "spade" | "heart" | "diamond" | "club";
  symbol: string;
  name_ja: string;
  color: string;
};

export type GameState = {
  teams_revealed: boolean;
  box_open: boolean;
  photo_open: boolean;
  /** Players can post sticky notes to the message board. */
  board_open: boolean;
  /** The photobooth page (/booth) can be used. */
  booth_open: boolean;
  screen_view: ScreenView;
  /** Which step of the rules explainer the stage screen shows (rules1 / rules2 views). */
  rules_step: number;
  /** Music in the /admin window is playing (fallback for the game1 dance view). */
  music_playing: boolean;
  music_at: string;
  /** Round shown on the game1 / game2 views. */
  game_round: number;
  /** Countdown: running while timer_ends_at is set; paused/not started → timer_left_ms. */
  timer_ends_at: string | null;
  timer_left_ms: number;
  timer_total_ms: number;
  /** Break countdown on the leaderboard (きゅうけい), separate from the game timer. */
  break_on: boolean;
  break_ends_at: string | null;
  break_left_ms: number;
  break_total_ms: number;
  /** Stage video: playing → position = now − video_started_at; paused/stopped → video_pos_ms. */
  video_id: string | null;
  video_state: VideoState;
  video_started_at: string | null;
  video_pos_ms: number;
  updated_at: string;
};

export type Me = {
  id: string;
  name: string;
  room: Room;
  team_id: number | null;
};

export type MeResponse = {
  player: Me;
  state: GameState;
  playerCount: number;
  scores: TeamScore[];
};

export type ScreenPlayer = {
  id: string;
  name: string;
  room: Room;
  team_id: number | null;
  created_at: string;
};

export type AdminPlayer = ScreenPlayer & { last_seen_at: string };

export type TeamScore = { team_id: number; score: number };

export type ScoreKind = "admin" | "box" | "photo";

export type ScoreEvent = {
  id: number;
  team_id: number;
  points: number;
  kind: ScoreKind;
  label: string | null;
  player_name: string | null;
  photo_id: string | null;
  voided: boolean;
  created_at: string;
};

export type MusicSlot = "opening" | "show1" | "game1" | "break" | "game2" | "show2" | "closing" | "other";
/** In the order of the day. */
export const MUSIC_SLOTS: MusicSlot[] = ["opening", "show1", "game1", "break", "game2", "show2", "closing", "other"];

export type MusicTrack = {
  id: string;
  slot: MusicSlot;
  title: string;
  size_bytes: number | null;
  position: number;
  url: string | null;
};

export type VideoState = "stopped" | "playing" | "paused";
export type VideoSlot = "show1" | "show2" | "other";
export const VIDEO_SLOTS: VideoSlot[] = ["show1", "show2", "other"];
export type StageVideo = {
  id: string;
  slot: VideoSlot;
  title: string;
  size_bytes: number | null;
  duration_ms: number | null;
  position: number;
  url: string | null;
};

/** A sticky note as everyone sees it (no author: notes are anonymous). */
export type BoardNote = { id: number; body: string; color: number; tilt: number; created_at: string };
/** The admin's view of a note, with its author and whether it is hidden. */
export type AdminNote = BoardNote & { hidden: boolean; player_name: string | null; player_room: string | null };
