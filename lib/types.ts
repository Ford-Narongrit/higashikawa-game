export type Room = "A" | "B" | "C" | "D" | "E" | "F";
export const ROOMS: Room[] = ["A", "B", "C", "D", "E", "F"];

export type ScreenView = "join" | "teams" | "rules1" | "game1" | "rules2" | "game2" | "leaderboard" | "tree" | "credits" | "finale";
export const SCREEN_VIEWS: ScreenView[] = ["join", "teams", "rules1", "game1", "rules2", "game2", "leaderboard", "tree", "credits", "finale"];
/** Views offered in the /admin menu ("tree" still works but is no longer used at the event). */
export const MENU_VIEWS: ScreenView[] = SCREEN_VIEWS.filter((v) => v !== "tree");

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
