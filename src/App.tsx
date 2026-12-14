import { readCachedClub, readCachedMatchday } from "./clubCache";
import { clubApiRequest } from "./clubApiRequest";
import { eventOnlyPlayerData } from "./playerData";
import { Capacitor } from "@capacitor/core";
import MatchNavigation from "./features/matches/MatchNavigation";
import { isTurfbotReport } from "./features/matches/reportAttribution";
import PlayerDetail from "./features/roster/PlayerDetail";
import { readDraft, writeDraft } from "./localDraft";
import { backupMatchesLive } from "./backupCompare";
import ClubDataSkeleton from "./components/ClubDataSkeleton";
import PullToRefresh from "./components/PullToRefresh";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Navigate,
  matchPath,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Container,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import type { ClubData, Match, MatchEvent } from "./model";
import { issues, removeMatch } from "./model";
import { exportData, loadData } from "./store";
import { opponentFor, opponentName, orderedSeasons } from "./clubView";
import AppHeader from "./components/AppHeader";
import AdminPanel from "./components/AdminPanel";
import PublishingMatchEventDialog from "./components/PublishingMatchEventDialog";
import DataTransferDialog from "./components/DataTransferDialog";
import { readSoundPreference, saveSoundPreference } from "./soundPreference";
import { useGoalSound } from "./features/matches/useGoalSound";
import MatchEventSnackbar from "./features/matches/MatchEventSnackbar";
import MatchReplay from "./features/matches/MatchReplay";
import MatchBanner from "./features/matches/MatchBanner";
import SchedulePage from "./features/schedule/SchedulePage";
import MatchEventPage from "./features/matches/MatchEventPage";
import MatchHistory from "./features/matches/MatchHistory";
import MatchMedia from "./features/matches/MatchMedia";
import PrivateScrapbook from "./features/matches/PrivateScrapbook";
import {
  matchTabs,
  normalizeMatchTab,
  visibleMatchTabs,
} from "./features/matches/matchTabs";
import {
  kickoffTime,
  matchAtTime,
  matchPhase,
} from "./features/matches/matchClock";
import MatchDialog from "./features/matches/MatchDialog";
import Events from "./features/matches/Events";
import FreestyleLineupBuilder from "./features/lineup/FreestyleLineupBuilder";
import LineupEditor from "./features/lineup/LineupEditor";
import StandingsWidget from "./features/standings/StandingsWidget";
import Matchboard from "./features/board/Matchboard";
import Stats from "./features/stats/Stats";
import Roster from "./features/roster/Roster";
import Teams from "./features/teams/Teams";
import TeamDetail from "./features/teams/TeamDetail";
import Locations from "./features/locations/Locations";
import { splitMatchLocation } from "./matchLocation";
import { canEditClub, setManageModeAccess } from "./editAccess";
import {
  fetchMatchday,
  type Matchday,
  fetchClubData,
  fetchMatchEvents,
  publishClubData,
} from "./remoteData";
import FlameIcon from "./img/flame-white.svg";

type Page =
  | "matches"
  | "schedule"
  | "stats"
  | "roster"
  | "tactics"
  | "teams"
  | "locations"
  | "seasons";
const pagePaths: Record<Page, string> = {
  matches: "/",
  schedule: "/schedule",
  stats: "/stats",
  roster: "/roster",
  tactics: "/tactics",
  teams: "/teams",
  locations: "/locations",
  seasons: "/seasons",
};
const blankMatch = (): Match => ({
  id: crypto.randomUUID(),
  status: "scheduled",
  season: "",
  league: "",
  competition: "",
  date: new Date().toISOString().slice(0, 10),
  opponent: "",
  venue: "",
  pitch: undefined,
  kickoff: "",
  homeAway: undefined,
  resultLabel: "",
  goalsFor: 0,
  goalsAgainst: 0,
  shootoutFor: null,
  shootoutAgainst: null,
  scoreRaw: "",
  kit: "",
  scorerNotes: "",
  report: "",
  matchAuditComplete: false,
});

import { withCleanSheets } from "./cleanSheets";

export default function App() {
  const manageModeKey = "tbfc-manage-mode";
  const location = useLocation();
  useEffect(() => {
    if (location.pathname !== "/arcade") return;
    const previous = document.title;
    document.title = "Turf Burners Arcade";
    return () => { document.title = previous; };
  }, [location.pathname]);
  const [needsFullClub, setNeedsFullClub] = useState(
    () =>
      location.pathname !== "/" ||
      window.localStorage.getItem(manageModeKey) === "on",
  );
  const summaryOnly = !needsFullClub && location.pathname === "/";
  const summaryActive = useRef(summaryOnly);
  useLayoutEffect(() => {
    summaryActive.current = summaryOnly;
  }, [summaryOnly]);
  const [cached] = useState(() => ({
    club: readCachedClub(),
    matchday: summaryOnly ? readCachedMatchday() : undefined,
  }));
  const [hasDisplayData, setHasDisplayData] = useState(
    !!(cached.club || cached.matchday),
  );
  const [previousRecord, setPreviousRecord] = useState<
    Matchday["headToHead"] | undefined
  >(cached.matchday?.headToHead);
  const [summaryLoaded, setSummaryLoaded] = useState(!!cached.matchday);
  const applyMatchday = useCallback((summary: Matchday) => {
    setData(summary.data);
    setHasDisplayData(true);
    setPreviousRecord(summary.headToHead);
    setSummaryLoaded(true);
    setSyncState("ready");
  }, []);
  const [sourceData, setData] = useState<ClubData>(
    () =>
      cached.matchday?.data ??
      cached.club ??
      (summaryOnly
        ? {
            matches: [],
            players: [],
            opponents: [],
            seasons: [],
            locations: [],
            events: [],
            lineups: [],
            boards: [],
            standings: [],
          }
        : loadData()),
  );
  const [clockTime, setClockTime] = useState(Date.now);
  const data = useMemo(
    () =>
      withCleanSheets({
        ...sourceData,
        matches: sourceData.matches.map((match) =>
          matchAtTime(match, clockTime),
        ),
      }),
    [sourceData, clockTime],
  );
  const [syncState, setSyncState] = useState<
    "loading" | "ready" | "empty" | "error"
  >("loading");
  const [syncMessage, setSyncMessage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const editVersion = useRef(0);
  const revision = useRef(0);
  const saveQueue = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    if (summaryOnly) {
      void fetchMatchday()
        .then((summary) => {
          if (active) applyMatchday(summary);
        })
        .catch(() => {
          // Also supports older servers during a staged rollout.
          if (active) setNeedsFullClub(true);
        });
      return () => {
        active = false;
      };
    }
    setNeedsFullClub(true);
    if (summaryLoaded) {
      const saved = readCachedClub();
      setData(saved ?? loadData());
      setHasDisplayData(!!saved);
    }
    setSummaryLoaded(false);
    setSyncState("loading");
    void (async () => {
      let restoreManageMode = false;
      if (window.localStorage.getItem(manageModeKey) === "on") {
        try {
          const response = await clubApiRequest("/api/admin/session", {
            credentials: "same-origin",
            cache: "no-store",
          });
          if (response.ok) {
            const session = await response.json();
            restoreManageMode = session.authenticated === true;
            if (!restoreManageMode)
              window.localStorage.removeItem(manageModeKey);
          }
        } catch {
          // Keep the preference until the session can be checked again.
        }
      }
      if (!active) return;
      if (restoreManageMode) {
        setManageModeAccess(true, true);
        setAdminAuthenticated(true);
        setManageMode(true);
      }
      const draft = canEditClub
        ? await readDraft().catch(() => undefined)
        : undefined;
      if (!active) return;
      if (draft) {
        setData(eventOnlyPlayerData(draft.data));
        setHasDisplayData(true);
        revision.current = draft.revision;
        setDirty(draft.dirty);
      }
      const version = editVersion.current;
      try {
        const remote = await fetchClubData();
        if (!active) return;
        if (!draft?.dirty && version === editVersion.current) {
          revision.current = remote.revision;
          setData(remote.data ?? loadData());
        }
        setHasDisplayData(true);
        setSyncState(remote.data ? "ready" : "empty");
      } catch (error) {
        if (!active) return;
        setSyncMessage(
          error instanceof Error
            ? error.message
            : "Could not connect to the shared database.",
        );

        setSyncState("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [summaryOnly, applyMatchday]);
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  const matchRoute = matchPath("/match/:id", location.pathname);
  const playerRoute = matchPath("/player/:id", location.pathname);
  const selectedPlayer = data.players.find(
    (player) => player.id === playerRoute?.params.id,
  );
  const teamRoute = matchPath("/team/:id", location.pathname);
  const page =
    (Object.keys(pagePaths) as Page[]).find(
      (key) => pagePaths[key] === location.pathname,
    ) ?? null;
  const [season, setSeason] = useState("All seasons");
  const [editing, setEditing] = useState<Match | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newMatch, setNewMatch] = useState<Match>(blankMatch);
  const matchSeasons = useMemo(
    () => orderedSeasons(sourceData, true),
    [sourceData],
  );
  const requestedTab = new URLSearchParams(location.search).get("tab");
  const activeDetailTab = matchTabs.indexOf(
    normalizeMatchTab(requestedTab, false, canEditClub),
  );
  function setActiveDetailTab(index: number) {
    navigate(
      index === 0
        ? location.pathname
        : `${location.pathname}?tab=${matchTabs[index]}`,
      { replace: true },
    );
  }
  const [tacticsMatchId, setTacticsMatchId] = useState<string | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [adminBackupOpen, setAdminBackupOpen] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");

  async function changeManageMode(enabled: boolean) {
    if (enabled) {
      await saveQueue.current.catch(() => undefined);
      const remote = await fetchClubData();
      if (!remote.admin || !remote.data)
        throw new Error("Admin session has expired. Sign in again.");
      const draft = await readDraft().catch(() => undefined);
      if (draft?.dirty) {
        revision.current = draft.revision;
        setData(eventOnlyPlayerData(draft.data));
        setDirty(true);
      } else {
        revision.current = remote.revision;
        setData(remote.data);
        setDirty(false);
      }
      setManageModeAccess(true, true);
      setManageMode(true);
      window.localStorage.setItem(manageModeKey, "on");
      setSyncMessage("");
    } else {
      setManageModeAccess(false, false);
      setManageMode(false);
      window.localStorage.removeItem(manageModeKey);
      setDirty(false);
      await saveQueue.current.catch(() => undefined);
      const remote = await fetchClubData();
      revision.current = remote.revision;
      if (remote.data) setData(remote.data);
    }
  }

  function changeAdminAuthentication(authenticated: boolean) {
    setAdminAuthenticated(authenticated);
    if (!authenticated) window.localStorage.removeItem(manageModeKey);
    if (!authenticated && manageMode) void changeManageMode(false);
  }

  useEffect(() => {
    if (!manageMode) return;
    const check = () => {
      void clubApiRequest("/api/admin/session", {
        credentials: "same-origin",
        cache: "no-store",
      })
        .then((response) => response.json())
        .then((status) => {
          if (!status.authenticated) changeAdminAuthentication(false);
        })
        .catch(() => undefined);
    };
    const timer = window.setInterval(check, 60_000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [manageMode]);

  function update(next: ClubData) {
    if (!canEditClub) return;
    editVersion.current += 1;
    setData(next);
    setDirty(true);
    saveQueue.current = saveQueue.current
      .catch(() => undefined)
      .then(() =>
        writeDraft({ data: next, revision: revision.current, dirty: true }),
      );
    void saveQueue.current.catch((error) => {
      setSyncMessage(
        `Local draft could not be saved: ${error instanceof Error ? error.message : String(error)}. Export a backup before refreshing.`,
      );
    });
  }
  useEffect(() => {
    const tick = () => setClockTime(Date.now());
    tick();
    const timer = window.setInterval(tick, 60_000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const viewedMatchId = matchRoute?.params.id;
  const matchdayLiveMatchId =
    page === "matches"
      ? data.matches
          .filter((match) => match.status === "in_progress")
          .sort((a, b) => b.date.localeCompare(a.date))[0]?.id
      : undefined;
  const pollingMatchId = viewedMatchId ?? matchdayLiveMatchId;
  const stadiumShouldPlay = data.matches.some(
    (match) =>
      match.id === pollingMatchId &&
      match.status === "in_progress" &&
      matchPhase(match, clockTime)?.label !== "HALF TIME",
  );
  const [goalSoundEnabled, setGoalSoundEnabled] = useState(readSoundPreference);
  const { play: goalSound, playWhistle } = useGoalSound(
    stadiumShouldPlay,
    goalSoundEnabled,
  );
  function toggleGoalSound() {
    const enabled = !goalSoundEnabled;
    saveSoundPreference(enabled);
    setGoalSoundEnabled(enabled);
  }
  const currentEvents = useRef(sourceData.events);
  const currentMatches = useRef(sourceData.matches);
  useLayoutEffect(() => {
    currentEvents.current = sourceData.events;
    currentMatches.current = sourceData.matches;
  }, [sourceData.events, sourceData.matches]);
  const [notices, setNotices] = useState<MatchEvent[]>([]);
  const matchNotices = notices.filter(
    (event) => event.matchId === pollingMatchId,
  );
  const notice = matchNotices[0];
  const noticePlayer =
    notice && data.players.find((player) => player.id === notice.playerId);
  const [goalBurst, setGoalBurst] = useState<{
    matchId: string;
    started: number;
  } | null>(null);
  const previewGoal = useCallback(() => {
    const matchId = viewedMatchId;
    if (!matchId) return;
    const scorer =
      data.players.find((player) => player.active && player.number) ??
      data.players[0];
    const started = performance.now();
    const sample: MatchEvent = {
      id: `preview-${started}`,
      matchId,
      kind: "goal",
      team: "tbfc",
      playerId: scorer?.id,
      minute: 23,
      note: "Preview goal — curled into the top corner.",
    };
    setNotices((queue) => [...queue, sample]);
    goalSound.current();
    setGoalBurst({ matchId, started });
  }, [viewedMatchId, data.players, goalSound]);
  useEffect(() => {
    if (!viewedMatchId) return;
    const handleKey = (key: KeyboardEvent) => {
      if (
        key.key.toLowerCase() !== "g" ||
        key.repeat ||
        key.isComposing ||
        key.ctrlKey ||
        key.metaKey ||
        key.altKey ||
        key.defaultPrevented
      )
        return;
      if (
        key.target instanceof HTMLElement &&
        (key.target.isContentEditable ||
          key.target.closest(
            "input, textarea, select, [role=textbox], [role=dialog]",
          ))
      )
        return;
      previewGoal();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [viewedMatchId, previewGoal]);

  console.log(notice);
  useEffect(() => {
    if (!goalBurst) return;
    const timer = window.setTimeout(() => setGoalBurst(null), 5200);
    return () => window.clearTimeout(timer);
  }, [goalBurst]);
  useEffect(() => {
    const pollingMatch = sourceData.matches.find(
      (match) => match.id === pollingMatchId,
    );
    const start = pollingMatch ? kickoffTime(pollingMatch) : null;
    const liveWindow =
      start !== null && clockTime >= start && clockTime < start + 61 * 60_000;
    if (
      syncState === "loading" ||
      dirty ||
      (manageMode && !pollingMatchId) ||
      (pollingMatchId && !liveWindow)
    )
      return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading || document.visibilityState === "hidden") return;
      loading = true;
      try {
        if (pollingMatchId && syncState === "ready") {
          const { match, events } = await fetchMatchEvents(pollingMatchId);
          if (!active) return;
          const known = new Set(
            currentEvents.current
              .filter((event) => event.matchId === pollingMatchId)
              .map((event) => event.id),
          );
          const additions = events.filter((event) => !known.has(event.id));
          if (additions.length)
            setNotices((previous) => [...previous, ...additions]);
          const tbfcGoals = additions.filter(
            (event) => event.kind === "goal" && event.team !== "opponent",
          );
          additions
            .filter((event) => event.kind === "penalty_kick")
            .forEach(() => playWhistle.current());
          if (tbfcGoals.length) {
            tbfcGoals.forEach(() => goalSound.current());
            setGoalBurst({
              matchId: pollingMatchId,
              started: performance.now(),
            });
          }
          setData((current) => ({
            ...current,
            events: [
              ...current.events.filter(
                (event) => event.matchId !== pollingMatchId,
              ),
              ...events,
            ],
            matches: match
              ? current.matches.map((existing) =>
                  existing.id === pollingMatchId
                    ? {
                        ...match,
                        chat: existing.chat,
                        matchAuditComplete: existing.matchAuditComplete,
                      }
                    : existing,
                )
              : current.matches,
          }));
          return;
        }
        if (summaryOnly) {
          const summary = await fetchMatchday();
          if (active) applyMatchday(summary);
          return;
        }
        const remote = await fetchClubData();
        if (active && remote.data) {
          revision.current = remote.revision;
          setData(remote.data);
          if (syncState === "error") setSyncMessage("");
          setSyncState("ready");
        }
      } catch {
        // Keep the last available match data and retry at the next interval.
      } finally {
        loading = false;
      }
    };
    const timer = window.setInterval(
      () => void refresh(),
      pollingMatchId && syncState === "ready" ? 5_000 : 60_000,
    );
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [
    summaryOnly,
    applyMatchday,
    manageMode,
    dirty,
    pollingMatchId,
    syncState,
    goalSound,
    playWhistle,
    sourceData.matches,
    clockTime,
  ]);
  async function publishCurrentData() {
    if (!canEditClub || publishing || discarding) return;
    setPublishing(true);
    const minimumDisplayTime = new Promise<void>((resolve) =>
      window.setTimeout(resolve, 600),
    );
    const version = editVersion.current;
    try {
      await saveQueue.current;
      revision.current = await publishClubData(data, revision.current);
      if (version === editVersion.current) {
        await writeDraft({ data, revision: revision.current, dirty: false });
        setDirty(false);
      }
      setSyncState("ready");
      setSyncMessage("");
    } catch (error) {
      setSyncMessage(
        error instanceof Error ? error.message : "Could not publish club data.",
      );
    } finally {
      await minimumDisplayTime;
      setPublishing(false);
    }
  }
  async function discardCurrentChanges() {
    if (!canEditClub || !dirty || publishing || discarding) return;
    setDiscarding(true);
    const version = editVersion.current;
    try {
      await saveQueue.current;
      const remote = await fetchClubData();
      if (!remote.data) throw new Error("Published club data is unavailable.");
      if (version !== editVersion.current) return;
      await writeDraft({
        data: remote.data,
        revision: remote.revision,
        dirty: false,
      });
      revision.current = remote.revision;
      setData(remote.data);
      setDirty(false);
      setSyncMessage("");
    } catch (error) {
      setSyncMessage(
        error instanceof Error ? error.message : "Could not discard changes.",
      );
    } finally {
      setDiscarding(false);
    }
  }
  async function refreshMainPage() {
    if (dirty || publishing || discarding) return;
    const version = editVersion.current;
    try {
      if (summaryOnly) {
        // Ignore this response if navigation has started a full-club load.
        const summary = await fetchMatchday();
        if (summaryActive.current) applyMatchday(summary);
        return;
      }
      const remote = await fetchClubData();
      if (version !== editVersion.current) return;
      revision.current = remote.revision;
      if (remote.data) setData(remote.data);
      setClockTime(Date.now());
      setSyncState(remote.data ? "ready" : "empty");
      setSyncMessage("");
    } catch (error) {
      setSyncMessage(
        `Refresh failed: ${error instanceof Error ? error.message : "Could not load club data."}`,
      );
    }
  }
  const upcoming = useMemo(
    () =>
      data.matches
        .filter((m) => m.status === "scheduled")
        .sort(
          (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
        ),
    [data.matches],
  );
  const selected = data.matches.find((m) => m.id === matchRoute?.params.id);
  useEffect(() => {
    if (!selected || !requestedTab) return;
    const canonical = normalizeMatchTab(
      requestedTab,
      selected.status === "scheduled",
      canEditClub,
    );
    if (requestedTab === canonical) return;
    const params = new URLSearchParams(location.search);
    params.set("tab", canonical);
    navigate(`${location.pathname}?${params.toString()}`, { replace: true });
  }, [
    selected,
    requestedTab,
    location.pathname,
    location.search,
    navigate,
    manageMode,
  ]);
  const selectedTeam = data.opponents.find(
    (team) => team.id === teamRoute?.params.id,
  );
  const currentDate = new Date();
  const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;
  const liveMatch = data.matches
    .filter((match) => match.status === "in_progress")
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const nextMatch = liveMatch ?? upcoming.find((match) => match.date >= today);
  const monitoredMatchId =
    viewedMatchId ?? (page === "matches" ? nextMatch?.id : undefined);
  useEffect(() => {
    if (!monitoredMatchId) return;
    const stateAt = (now: number) => {
      const match = currentMatches.current.find(
        (item) => item.id === monitoredMatchId,
      );
      if (!match) return null;
      return {
        status: matchAtTime(match, now).status,
        phase: matchPhase(match, now)?.label,
      };
    };
    let previous = stateAt(Date.now());
    const check = () => {
      const now = Date.now();
      const current = stateAt(now);
      if (!current || !previous) {
        previous = current;
        return;
      }
      if (
        (previous.status === "scheduled" && current.status === "in_progress") ||
        (previous.status !== "completed" && current.status === "completed") ||
        (previous.status === "in_progress" &&
          previous.phase !== "HALF TIME" &&
          current.phase === "HALF TIME") ||
        (previous.phase === "HALF TIME" && current.phase === "SECOND HALF")
      ) {
        playWhistle.current();
      }
      if (
        previous.status !== current.status ||
        (previous.phase === "HALF TIME") !== (current.phase === "HALF TIME")
      )
        setClockTime(now);
      previous = current;
    };
    const timer = window.setInterval(check, 1000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [monitoredMatchId, playWhistle]);
  const noticeMatch = selected ?? (page === "matches" ? liveMatch : undefined);
  const tacticsMatches = [
    ...(nextMatch ? [nextMatch] : []),
    ...data.matches
      .filter(
        (match) => match.status !== "scheduled" && match.id !== nextMatch?.id,
      )
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5),
  ];
  const tacticsMatch =
    tacticsMatches.find((match) => match.id === tacticsMatchId) ??
    tacticsMatches[0];

  function saveMatch(match: Match) {
    if (!canEditClub) return;
    const existing = data.opponents.find(
      (o) =>
        o.id === match.opponentId ||
        o.name.toLowerCase() === match.opponent.trim().toLowerCase(),
    );
    const opponent =
      existing ??
      (match.opponent.trim()
        ? {
            id: crypto.randomUUID(),
            name: match.opponent.trim(),
            crestUrl: "",
            color: "",
            notes: "",
          }
        : undefined);
    const existingSeason = data.seasons.find(
      (s) =>
        s.id === match.seasonId ||
        s.name.toLowerCase() === match.season.trim().toLowerCase(),
    );
    const seasonRecord = existingSeason ?? {
      id: crypto.randomUUID(),
      name: match.season.trim(),
      notes: "",
    };
    const linked = {
      ...match,
      ...splitMatchLocation(match.venue, match.pitch),
      opponentId: opponent?.id,
      opponent: opponent?.name ?? "",
      seasonId: seasonRecord.id,
      season: seasonRecord.name,
    };
    const next = {
      ...data,
      opponents:
        existing || !opponent ? data.opponents : [...data.opponents, opponent],
      seasons: existingSeason ? data.seasons : [...data.seasons, seasonRecord],
      matches: data.matches.some((m) => m.id === match.id)
        ? data.matches.map((m) => (m.id === match.id ? linked : m))
        : [...data.matches, linked],
    };
    update(next);
    setEditing(null);
    setShowNew(false);
    navigate(`/match/${encodeURIComponent(match.id)}`);
  }

  if (location.pathname === "/arcade") {
    return (
      <Box
        sx={{
          height: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "#000",
        }}
      >
        <Button
          sx={{ display: "none", alignSelf: "flex-start", color: "#fff" }}
          onClick={() =>
            location.state?.fromClub
              ? navigate(-1)
              : navigate("/", { replace: true })
          }
        >
          ← Back to TBFC
        </Button>
        <iframe
          title="Turf Burners Arcade"
          src="/tbfc-arcade/play.html"
          allow="autoplay; gamepad; fullscreen"
          onLoad={(event) => event.currentTarget.focus()}
          style={{
            width: "min(100vw, 177.777778dvh)",
            aspectRatio: "16 / 9",
            flex: "none",
            border: 0,
          }}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        "--nav-rail-width": "0px",
        "--nav-bottom-height": "63px",
        "@media (width > 1200px)": {
          "--nav-rail-width": "88px",
          "--nav-bottom-height": "0px",
        },
        pl: "var(--nav-rail-width)",
      }}
    >
      <AppHeader
        onArcade={() => navigate("/arcade", { state: { fromClub: true } })}
        matchTab={
          selected
            ? normalizeMatchTab(
                requestedTab,
                selected.status === "scheduled",
                canEditClub,
              )
            : undefined
        }
        matchTabOptions={
          selected
            ? visibleMatchTabs(selected.status === "scheduled", canEditClub)
            : undefined
        }
        onMatchTabChange={(tab) => {
          const index = matchTabs.indexOf(tab);
          if (index >= 0) setActiveDetailTab(index);
        }}
        onBack={
          (playerRoute || teamRoute || matchRoute) && window.history.length > 1
            ? () => navigate(-1)
            : undefined
        }
        page={
          playerRoute
            ? "roster"
            : page === "seasons"
              ? "stats"
              : teamRoute
                ? "teams"
                : matchRoute
                  ? "schedule"
                  : (page ?? "matches")
        }
        onAdmin={() => {
          setNeedsFullClub(true);
          setAdminBackupOpen(true);
        }}
        onNavigate={(next) => navigate(pagePaths[next])}
      />
      <PullToRefresh
        enabled={
          Capacitor.getPlatform() === "ios" &&
          !matchRoute &&
          (page !== null || !!teamRoute || !!playerRoute) &&
          syncState !== "loading" &&
          !dirty &&
          !publishing &&
          !discarding
        }
        onRefresh={refreshMainPage}
      />
      <Container
        maxWidth={false}
        disableGutters
        sx={{
          overflowX: "clip",
          "--event-button-bottom": {
            xs: canEditClub && dirty && !publishing ? "184px" : "85px",
            sm: canEditClub && dirty && !publishing ? "150px" : "85px",
          },
          pt: 0,
          pb: {
            xs: `calc(${canEditClub && dirty && !publishing ? 220 : 82}px + env(safe-area-inset-bottom, 0px))`,
            sm: `calc(${canEditClub && dirty && !publishing ? 164 : 82}px + env(safe-area-inset-bottom, 0px))`,
          },
          "@media (width > 1200px)": {
            pb: canEditClub && dirty && !publishing ? 12 : 3,
            "--event-button-bottom":
              canEditClub && dirty && !publishing ? "88px" : "22px",
          },
          px: { xs: 0, sm: 2, md: 3, lg: 4 },
        }}
      >
        {canEditClub && dirty && !publishing && (
          <Box
            component="aside"
            aria-label="Unpublished changes"
            sx={{
              position: "fixed",
              left: "var(--nav-rail-width)",
              right: 0,
              bottom:
                "calc(var(--nav-bottom-height) + env(safe-area-inset-bottom, 0px))",
              zIndex: (theme) => theme.zIndex.appBar + 1,
              bgcolor: "#ffad45",
              color: "#21150a",
              boxShadow: "0 -3px 14px #0005",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: { xs: 1.5, sm: 3 },
              px: 1.5,
              py: 1,
              flexWrap: "wrap",
            }}
          >
            <Box role="status">
              <Typography fontWeight={800} lineHeight={1.2}>
                Unpublished changes
              </Typography>
              <Typography variant="body2">
                Only visible on this device.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              disabled={publishing || discarding}
              onClick={() => void discardCurrentChanges()}
              sx={{
                color: "#111",
                borderColor: "#111",
                minHeight: 44,
                flexShrink: 0,
                "&:hover": { borderColor: "#111", bgcolor: "#0001" },
              }}
            >
              {discarding ? "Discarding…" : "Discard Changes"}
            </Button>
            <Button
              variant="contained"
              disabled={publishing || discarding}
              onClick={() => void publishCurrentData()}
              sx={{
                bgcolor: "#CA5126",
                color: "#fff",
                minHeight: 44,
                flexShrink: 0,
                "&:hover": { bgcolor: "#d75f33" },
              }}
            >
              <img
                src={FlameIcon}
                alt=""
                style={{ marginRight: 10, height: 20 }}
              />
              {publishing ? "Publishing…" : "Publish"}
            </Button>
          </Box>
        )}
        {syncState === "empty" && (
          <Alert
            severity="warning"
            sx={{ mb: 2 }}
            action={
              canEditClub ? (
                <Button onClick={() => void publishCurrentData()}>
                  Publish This Browser’S Data
                </Button>
              ) : undefined
            }
          >
            The shared database is empty.{" "}
            {canEditClub
              ? "Review this browser’s records, then publish them for the team."
              : "Club records will appear after the first import."}
          </Alert>
        )}
        {syncState === "error" && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Shared database unavailable. Showing locally available data.{" "}
            {syncMessage}
          </Alert>
        )}
        {syncState !== "error" && syncMessage && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            onClose={() => setSyncMessage("")}
          >
            {syncMessage}
          </Alert>
        )}
        {backupMessage && (
          <Alert
            severity="success"
            onClose={() => setBackupMessage("")}
            sx={{ mb: 2 }}
          >
            {backupMessage}
          </Alert>
        )}
        {(syncState === "loading" && !hasDisplayData) ||
        (summaryLoaded && !summaryOnly) ? (
          <ClubDataSkeleton
            teamCount={data.opponents.length}
            view={
              playerRoute
                ? "player"
                : matchRoute
                  ? "match"
                  : teamRoute
                    ? "team"
                    : (page ?? "matches")
            }
          />
        ) : playerRoute ? (
          selectedPlayer ? (
            <PlayerDetail
              key={selectedPlayer.id}
              player={selectedPlayer}
              data={data}
              update={update}
            />
          ) : (
            <Alert severity="warning">Player not found. </Alert>
          )
        ) : matchRoute && !selected ? (
          <Alert severity="warning">
            Match not found.{" "}
            <Button onClick={() => navigate("/schedule")}>Open Schedule</Button>
          </Alert>
        ) : teamRoute && !selectedTeam ? (
          <Alert severity="warning">
            Team not found.{" "}
            <Button onClick={() => navigate("/teams")}>Open Teams</Button>
          </Alert>
        ) : selectedTeam ? (
          <TeamDetail
            data={data}
            team={selectedTeam}
            onOpenMatch={(match) =>
              navigate(`/match/${encodeURIComponent(match.id)}`)
            }
          />
        ) : selected ? (
          selected.status === "scheduled" ? (
            <MatchEventPage
              onPreviewGoal={previewGoal}
              key={selected.id}
              goalSoundEnabled={goalSoundEnabled}
              onGoalSoundToggle={() => void toggleGoalSound()}
              goalTime={
                goalBurst?.matchId === selected.id
                  ? goalBurst.started
                  : undefined
              }
              data={data}
              match={selected}
              update={update}
              onEdit={
                canEditClub ? () => setEditing({ ...selected }) : undefined
              }
            />
          ) : (
            <>
              <MatchNavigation data={data} match={selected} />
              <MatchReplay
                key={`replay-${selected.id}`}
                data={data}
                match={selected}
                publishBarVisible={canEditClub && dirty && !publishing}
                bannerProps={{
                  detail: true,
                  onPreviewGoal: previewGoal,
                  goalSoundEnabled,
                  onGoalSoundToggle: () => void toggleGoalSound(),
                  goalTime:
                    goalBurst?.matchId === selected.id
                      ? goalBurst.started
                      : undefined,
                  onEdit: canEditClub
                    ? () => setEditing({ ...selected })
                    : undefined,
                }}
              />
              {opponentFor(data, selected)?.notes && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  <strong>Team intel:</strong>{" "}
                  {opponentFor(data, selected)?.notes}
                </Alert>
              )}
              {issues(selected).map((issue) => (
                <Alert key={issue} severity="warning" sx={{ mt: 2 }}>
                  {issue}. Source row {selected.sourceRow ?? "new"} is preserved
                  for review.
                </Alert>
              ))}
              {activeDetailTab === 2 && (
                <MatchHistory
                  key={selected.id}
                  match={selected}
                  onAuditChange={
                    canEditClub
                      ? (matchAuditComplete) =>
                          update({
                            ...data,
                            matches: data.matches.map((match) =>
                              match.id === selected.id
                                ? { ...match, matchAuditComplete }
                                : match,
                            ),
                          })
                      : undefined
                  }
                  onSaveReport={
                    canEditClub
                      ? (report) =>
                          update({
                            ...data,
                            matches: data.matches.map((match) =>
                              match.id === selected.id
                                ? {
                                    ...match,
                                    report,
                                    reportAuthor:
                                      report && isTurfbotReport(match)
                                        ? "turfbot"
                                        : undefined,
                                  }
                                : match,
                            ),
                          })
                      : undefined
                  }
                />
              )}
              {activeDetailTab === 1 && (
                <Events data={data} match={selected} update={update} />
              )}
              {activeDetailTab === 0 && (
                <LineupEditor data={data} match={selected} update={update} />
              )}
              {activeDetailTab === 3 && (
                <PrivateScrapbook
                  key={selected.id}
                  matchId={selected.id}
                  players={data.players}
                />
              )}
              {activeDetailTab === 4 && (
                <MatchMedia
                  key={selected.id}
                  match={selected}
                  onSaveFullMatch={
                    canEditClub
                      ? (fullMatchYouTubeId) =>
                          update({
                            ...data,
                            matches: data.matches.map((match) =>
                              match.id === selected.id
                                ? { ...match, fullMatchYouTubeId }
                                : match,
                            ),
                          })
                      : undefined
                  }
                  onSavePhotos={
                    canEditClub
                      ? (photos) =>
                          update({
                            ...data,
                            matches: data.matches.map((match) =>
                              match.id === selected.id
                                ? { ...match, photos }
                                : match,
                            ),
                          })
                      : undefined
                  }
                  onSaveVideos={
                    canEditClub
                      ? (videos) =>
                          update({
                            ...data,
                            matches: data.matches.map((match) =>
                              match.id === selected.id
                                ? { ...match, videos }
                                : match,
                            ),
                          })
                      : undefined
                  }
                />
              )}
              {activeDetailTab === 5 && (
                <Matchboard data={data} match={selected} update={update} />
              )}
            </>
          )
        ) : location.pathname === "/lineup-builder" ? (
          <FreestyleLineupBuilder data={data} />
        ) : page === null ? (
          <Alert severity="warning">
            Page not found.{" "}
            <Button onClick={() => navigate("/")}>Open Matchday</Button>
          </Alert>
        ) : (
          <>
            {page === "matches" && (
              <Stack gap={3} sx={{ mb: 3 }}>
                {nextMatch && (
                  <MatchBanner
                    previousRecord={summaryOnly ? previousRecord : undefined}
                    goalSoundEnabled={goalSoundEnabled}
                    onGoalSoundToggle={() => void toggleGoalSound()}
                    goalTime={
                      goalBurst?.matchId === nextMatch.id
                        ? goalBurst.started
                        : undefined
                    }
                    data={data}
                    match={nextMatch}
                    onOpen={() =>
                      navigate(`/match/${encodeURIComponent(nextMatch.id)}`)
                    }
                  />
                )}
                <StandingsWidget
                  data={data}
                  update={update}
                  initialSeasonId={nextMatch?.seasonId}
                />
              </Stack>
            )}
            {page === "schedule" && (
              <SchedulePage
                data={data}
                update={update}
                season={season}
                setSeason={setSeason}
                onOpen={(match) => {
                  navigate(`/match/${encodeURIComponent(match.id)}`);
                }}
                onAddFixture={() => {
                  const latest = matchSeasons[0];
                  setNewMatch({
                    ...blankMatch(),
                    seasonId: latest?.id,
                    season: latest?.name ?? "",
                  });
                  setShowNew(true);
                }}
                onManageSeasons={() => navigate("/stats")}
              />
            )}
            {page === "tactics" && !canEditClub && <Navigate to="/" replace />}
            {page === "tactics" && canEditClub && (
              <Stack gap={2}>
                <Typography
                  variant="h5"
                  sx={{
                    bgcolor: "#111",
                    color: "#fff",
                    px: 2,
                    py: 1,
                    alignSelf: "flex-start",
                  }}
                >
                  Tactics
                </Typography>
                {tacticsMatch ? (
                  <>
                    <FormControl
                      sx={{
                        minWidth: 280,
                        alignSelf: "flex-start",
                        bgcolor: "#111",
                      }}
                    >
                      <InputLabel>Match</InputLabel>
                      <Select
                        label="Match"
                        value={tacticsMatch.id}
                        onChange={(event) =>
                          setTacticsMatchId(event.target.value)
                        }
                      >
                        {tacticsMatches.map((match) => (
                          <MenuItem key={match.id} value={match.id}>
                            {match.date} · {opponentName(data, match)}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    {canEditClub && (
                      <Button
                        variant="outlined"
                        sx={{ alignSelf: "flex-start" }}
                        onClick={() => {
                          navigate(
                            `/match/${encodeURIComponent(tacticsMatch.id)}?tab=lineup`,
                          );
                        }}
                      >
                        Edit Lineup
                      </Button>
                    )}
                    <Matchboard
                      key={tacticsMatch.id}
                      data={data}
                      match={tacticsMatch}
                      update={update}
                    />
                  </>
                ) : (
                  <Alert severity="info">
                    Add a match to start a coaching board.
                  </Alert>
                )}
              </Stack>
            )}
            {page === "stats" && (
              <Stats
                data={data}
                update={update}
                openSeason={(id) => {
                  setSeason(id);
                  navigate("/schedule");
                }}
              />
            )}
            {page === "roster" && <Roster data={data} update={update} />}
            {page === "teams" && (
              <Teams
                data={data}
                update={update}
                onOpen={(team) =>
                  navigate(`/team/${encodeURIComponent(team.id)}`)
                }
              />
            )}
            {page === "locations" && <Locations data={data} update={update} />}
            {page === "seasons" && <Navigate to="/stats" replace />}
          </>
        )}
      </Container>
      {syncState === "loading" && hasDisplayData && (
        <Stack
          role="status"
          aria-live="polite"
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{
            position: "fixed",
            bottom: "calc(12px + env(safe-area-inset-bottom))",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1200,
            px: 1.5,
            py: 0.75,
            borderRadius: 2,
            bgcolor: "background.paper",
            boxShadow: 2,
            pointerEvents: "none",
          }}
        >
          <CircularProgress size={14} color="inherit" />
          <Typography variant="caption" color="text.secondary">
            Updating…
          </Typography>
        </Stack>
      )}
      <PublishingMatchEventDialog open={publishing} />
      {notice && noticeMatch && (
        <MatchEventSnackbar
          key={notice.id}
          notice={notice}
          player={noticePlayer}
          opponent={opponentName(data, noticeMatch)}
          opponentCrestUrl={opponentFor(data, noticeMatch)?.crestUrl}
          creditedTeamColor={
            notice.team === "opponent"
              ? opponentFor(data, noticeMatch)?.color || "#828892"
              : "#CA5126"
          }
          match={noticeMatch}
          events={data.events}
          remaining={matchNotices.length - 1}
          publishBarVisible={canEditClub && dirty && !publishing}
          onDismiss={() =>
            setNotices((queue) => queue.filter((event) => event !== notice))
          }
        />
      )}
      {canEditClub && (
        <MatchDialog
          open={!!editing || showNew}
          match={editing ?? newMatch}
          matches={data.matches}
          teams={data.opponents}
          seasons={matchSeasons}
          locations={data.locations}
          onClose={() => {
            setEditing(null);
            setShowNew(false);
          }}
          onSave={saveMatch}
          onDelete={
            editing
              ? () => {
                  update(removeMatch(sourceData, editing.id));
                  setNotices((queue) =>
                    queue.filter((event) => event.matchId !== editing.id),
                  );
                  setEditing(null);
                  navigate("/schedule", { replace: true });
                }
              : undefined
          }
        />
      )}
      <AdminPanel
        soundsEnabled={goalSoundEnabled}
        onSoundToggle={toggleGoalSound}
        onPreviewGoal={() => goalSound.current()}
        open={adminBackupOpen}
        onClose={() => setAdminBackupOpen(false)}
        authenticated={adminAuthenticated}
        manageMode={manageMode}
        onAuthChange={changeAdminAuthentication}
        onManageModeChange={changeManageMode}
        onBackupTools={() => {
          setAdminBackupOpen(false);
          setBackupOpen(true);
        }}
      />
      {canEditClub && (
        <DataTransferDialog
          open={backupOpen}
          onClose={() => setBackupOpen(false)}
          onDownload={() => exportData(data)}
          onRestore={async (backup) => {
            const restored = {
              ...backup,
              locations: backup.locations ?? [],
              standings: backup.standings ?? [],
            };
            await saveQueue.current.catch(() => undefined);
            const remote = await fetchClubData();
            if (remote.data && backupMatchesLive(restored, remote.data)) {
              await writeDraft({
                data: remote.data,
                revision: remote.revision,
                dirty: false,
              });
              revision.current = remote.revision;
              editVersion.current += 1;
              setData(remote.data);
              setDirty(false);
              setSyncMessage("");
              setBackupMessage(
                "Backup matches live data. Loaded the latest production copy.",
              );
            } else {
              await writeDraft({
                data: restored,
                revision: revision.current,
                dirty: true,
              });
              editVersion.current += 1;
              setData(restored);
              setDirty(true);
              setBackupMessage(
                "Backup restored as a local draft. It differs from live data; review before publishing.",
              );
            }
            navigate("/");
          }}
        />
      )}
    </Box>
  );
}
