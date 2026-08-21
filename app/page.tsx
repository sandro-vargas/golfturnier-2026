"use client";

import React, { useState, useEffect, useRef } from "react";
import { Trophy, Edit3, Info, Award, User, Target, Zap, Shield, Sparkles, RefreshCw, CheckCircle2, Settings, Wifi, WifiOff, Cloud, Download, Upload, Database } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";

interface Player {
  id: string;
  name: string;
  hcp: number;
  companyRole?: string;
}

interface DayConfig {
  day: number;
  date: string;
  course: string;
  mode: string;
  tee: string;
  cr: number;
  slope: number;
  par: number;
  ntp: string;
  ld: string;
}

const DEFAULT_PLAYERS: Player[] = [
  { id: "patrick", name: "Patrick Berger", hcp: 19.9, companyRole: "Golfclub Geier" },
  { id: "robin", name: "Robin Helbling", hcp: 23.7, companyRole: "Golfclub Geier" },
  { id: "sandro", name: "Sandro Galli", hcp: 27.3, companyRole: "Golfclub Geier" },
  { id: "alec", name: "Alec Pfändler", hcp: 48.4, companyRole: "Golfclub Geier" },
];

const DAYS: DayConfig[] = [
  { day: 1, date: "10.08.2026", course: "Thracian Cliffs", mode: "2er-Scramble", tee: "Silver", cr: 71.2, slope: 132, par: 72, ntp: "Loch 6", ld: "Loch 7" },
  { day: 2, date: "11.08.2026", course: "BlackSeaRama", mode: "Einzel Netto", tee: "Silver", cr: 71.4, slope: 134, par: 72, ntp: "Loch 13", ld: "Loch 5" },
  { day: 3, date: "12.08.2026", course: "Thracian Cliffs", mode: "Einzel Netto", tee: "Silver", cr: 71.2, slope: 132, par: 72, ntp: "Loch 6", ld: "Loch 7" },
  { day: 4, date: "13.08.2026", course: "Lighthouse Golf", mode: "Einzel Netto", tee: "Yellow", cr: 70.0, slope: 124, par: 71, ntp: "Loch 12", ld: "Loch 11" },
  { day: 5, date: "15.08.2026", course: "Lighthouse Golf", mode: "Einzel Netto Finale", tee: "Yellow", cr: 70.0, slope: 124, par: 71, ntp: "Loch 12", ld: "Loch 11" },
];

const TOURNAMENT_ID = "geier_golf_2026";

function calcCourseHcp(hcp: number, cr: number, slope: number, par: number): number {
  return Math.round(hcp * (slope / 113) + (cr - par));
}

function calcScrambleTeamHcp(p1Hcp: number, p2Hcp: number): number {
  const lower = Math.min(p1Hcp, p2Hcp);
  const higher = Math.max(p1Hcp, p2Hcp);
  return Math.round(lower * 0.35 + higher * 0.15);
}

export default function VarnaGolfApp() {
  const [activeTab, setActiveTab] = useState<"leaderboard" | "input" | "info">("leaderboard");
  const [players, setPlayers] = useState<Player[]>(DEFAULT_PLAYERS);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [ntpWinners, setNtpWinners] = useState<Record<number, string>>({});
  const [ldWinners, setLdWinners] = useState<Record<number, string>>({});
  const [savedNotification, setSavedNotification] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCloudActive, setIsCloudActive] = useState<boolean>(isSupabaseConfigured);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load Initial Data (localStorage fallback + Supabase Cloud Fetch)
  useEffect(() => {
    // 1. Initial Local Storage Load for instant rendering
    const localData = localStorage.getItem("varna_golf_trophy_v1") || localStorage.getItem("varna_golf_data");
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        if (parsed.scores) setScores(parsed.scores);
        if (parsed.ntp) setNtpWinners(parsed.ntp);
        if (parsed.ld) setLdWinners(parsed.ld);
        if (parsed.players && Array.isArray(parsed.players)) setPlayers(parsed.players);
      } catch (e) {
        console.error("Fehler beim Laden aus localStorage", e);
      }
    }

    // 2. Fetch from Supabase Cloud if configured
    if (isSupabaseConfigured) {
      const fetchCloudData = async () => {
        try {
          const { data, error } = await supabase
            .from("tournament_data")
            .select("*")
            .eq("id", TOURNAMENT_ID)
            .maybeSingle();

          if (error) {
            console.error("Supabase fetch error:", error);
            showToast(`⚠️ Cloud-Fehler beim Laden: ${error.message}`);
            return;
          }

          if (data) {
            if (data.scores) setScores(data.scores);
            if (data.ntp_winners) setNtpWinners(data.ntp_winners);
            if (data.ld_winners) setLdWinners(data.ld_winners);
            if (data.players && Array.isArray(data.players) && data.players.length > 0) {
              setPlayers(data.players);
            }
            // Also sync to localStorage so offline fallback stays current
            const payload = JSON.stringify({
              scores: data.scores || {},
              ntp: data.ntp_winners || {},
              ld: data.ld_winners || {},
              players: data.players || DEFAULT_PLAYERS,
            });
            localStorage.setItem("varna_golf_trophy_v1", payload);
            localStorage.setItem("varna_golf_data", payload);
            setIsCloudActive(true);
          } else {
            // First time load: Create initial tournament record in Supabase
            const { error: upsertErr } = await supabase.from("tournament_data").upsert({
              id: TOURNAMENT_ID,
              scores: scores || {},
              ntp_winners: ntpWinners || {},
              ld_winners: ldWinners || {},
              players: players || DEFAULT_PLAYERS,
              updated_at: new Date().toISOString(),
            });
            if (upsertErr) {
              console.error("Supabase init upsert error:", upsertErr);
              showToast(`⚠️ Cloud-Init Fehler: ${upsertErr.message}`);
            } else {
              setIsCloudActive(true);
            }
          }
        } catch (err: any) {
          console.error("Cloud Sync fetch failed", err);
          showToast(`⚠️ Verbindungsfehler: ${err?.message || err}`);
          setIsCloudActive(false);
        }
      };

      fetchCloudData();

      // 3. Realtime Subscription for instant cross-device updates!
      const channel = supabase
        .channel("realtime_tournament_data")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "tournament_data",
            filter: `id=eq.${TOURNAMENT_ID}`,
          },
          (payload) => {
            const newData = payload.new as any;
            if (newData) {
              if (newData.scores) setScores(newData.scores);
              if (newData.ntp_winners) setNtpWinners(newData.ntp_winners);
              if (newData.ld_winners) setLdWinners(newData.ld_winners);
              if (newData.players && Array.isArray(newData.players)) setPlayers(newData.players);

              const p = JSON.stringify({
                scores: newData.scores || {},
                ntp: newData.ntp_winners || {},
                ld: newData.ld_winners || {},
                players: newData.players || DEFAULT_PLAYERS,
              });
              localStorage.setItem("varna_golf_trophy_v1", p);
              localStorage.setItem("varna_golf_data", p);
              showToast("🔄 Live-Update von Mitspieler empfangen!");
            }
          }
        )
        .subscribe((status) => {
          console.log("Supabase Realtime Status:", status);
        });

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, []);

  const manualReload = async () => {
    if (!isSupabaseConfigured) {
      showToast("Supabase nicht konfiguriert");
      return;
    }
    showToast("Lade Daten aus Cloud...");
    try {
      const { data, error } = await supabase
        .from("tournament_data")
        .select("*")
        .eq("id", TOURNAMENT_ID)
        .maybeSingle();

      if (error) {
        showToast(`❌ Fehler: ${error.message}`);
        return;
      }
      if (data) {
        if (data.scores) setScores(data.scores);
        if (data.ntp_winners) setNtpWinners(data.ntp_winners);
        if (data.ld_winners) setLdWinners(data.ld_winners);
        if (data.players && Array.isArray(data.players)) setPlayers(data.players);
        showToast("✅ Daten erfolgreich aus Cloud synchronisiert!");
      } else {
        showToast("Keine Daten in Cloud gefunden.");
      }
    } catch (e: any) {
      showToast(`❌ Fehler: ${e?.message || e}`);
    }
  };

  const saveData = async (
    newScores = scores,
    newNtp = ntpWinners,
    newLd = ldWinners,
    newPlayers = players
  ) => {
    // Save to LocalStorage immediately
    const payload = JSON.stringify({ scores: newScores, ntp: newNtp, ld: newLd, players: newPlayers });
    localStorage.setItem("varna_golf_trophy_v1", payload);
    localStorage.setItem("varna_golf_data", payload);

    setSavedNotification(true);
    setTimeout(() => setSavedNotification(false), 2000);

    // Save to Supabase Cloud
    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from("tournament_data").upsert({
          id: TOURNAMENT_ID,
          scores: newScores,
          ntp_winners: newNtp,
          ld_winners: newLd,
          players: newPlayers,
          updated_at: new Date().toISOString(),
        });

        if (!error) {
          setIsCloudActive(true);
        } else {
          console.error("Supabase upsert error", error);
          showToast(`❌ Cloud-Speicherfehler: ${error.message} (${error.details || error.hint || ""})`);
        }
      } catch (err: any) {
        console.error("Fehler beim Cloud-Speichern", err);
        showToast(`❌ Cloud-Fehler: ${err?.message || err}`);
      }
    }
  };

  const handleHcpChange = (playerId: string, value: string) => {
    const numericValue = parseFloat(value);
    const updatedPlayers = players.map((p) =>
      p.id === playerId ? { ...p, hcp: isNaN(numericValue) ? 0 : numericValue } : p
    );
    setPlayers(updatedPlayers);
    saveData(scores, ntpWinners, ldWinners, updatedPlayers);
  };

  const handleScoreChange = (day: number, playerId: string, value: string) => {
    let updated = { ...scores };
    const key = `${day}_${playerId}`;

    if (value === "" || value === undefined) {
      delete updated[key];
      if (day === 1) {
        if (playerId === "patrick" || playerId === "alec") {
          delete updated[`1_patrick`];
          delete updated[`1_alec`];
        } else if (playerId === "robin" || playerId === "sandro") {
          delete updated[`1_robin`];
          delete updated[`1_sandro`];
        }
      }
    } else {
      const val = parseInt(value, 10);
      const cleanVal = isNaN(val) ? 0 : val;
      updated[key] = cleanVal;

      if (day === 1) {
        if (playerId === "patrick" || playerId === "alec") {
          updated[`1_patrick`] = cleanVal;
          updated[`1_alec`] = cleanVal;
        } else if (playerId === "robin" || playerId === "sandro") {
          updated[`1_robin`] = cleanVal;
          updated[`1_sandro`] = cleanVal;
        }
      }
    }

    setScores(updated);
    saveData(updated, ntpWinners, ldWinners, players);
  };

  const handleBonusChange = (day: number, type: "ntp" | "ld", playerId: string) => {
    if (type === "ntp") {
      const updated = { ...ntpWinners, [day]: playerId };
      setNtpWinners(updated);
      saveData(scores, updated, ldWinners, players);
    } else {
      const updated = { ...ldWinners, [day]: playerId };
      setLdWinners(updated);
      saveData(scores, ntpWinners, updated, players);
    }
  };

  // Resets scores only, preserving custom Stamm-Handicaps
  const resetAllScores = async () => {
    if (confirm("Möchtest du wirklich alle Ergebnisse zurücksetzen?\n\nHINWEIS: Die Stamm-Handicaps aller Spieler bleiben dabei sicher erhalten!")) {
      const emptyScores = {};
      const emptyNtp = {};
      const emptyLd = {};

      setScores(emptyScores);
      setNtpWinners(emptyNtp);
      setLdWinners(emptyLd);

      // Preserve current players with their customized Stamm-Handicaps!
      await saveData(emptyScores, emptyNtp, emptyLd, players);
      showToast("Ergebnisse zurückgesetzt — Stamm-Handicaps wurden beibehalten! ⛳");
    }
  };

  const exportDataJson = () => {
    const data = {
      scores,
      ntpWinners,
      ldWinners,
      players,
      exportedAt: new Date().toISOString(),
      company: "Golfclub Geier",
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `golf_trophy_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Daten-Backup heruntergeladen 📥");
  };

  const restoreDataJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);

        const restoredScores = parsed.scores || {};
        const restoredNtp = parsed.ntpWinners || parsed.ntp || {};
        const restoredLd = parsed.ldWinners || parsed.ld || {};

        // Merge handicaps to guarantee handicaps are not deleted
        let mergedPlayers = [...players];
        if (parsed.players && Array.isArray(parsed.players)) {
          mergedPlayers = players.map((existingPlayer) => {
            const importedPlayer = parsed.players.find((p: Player) => p.id === existingPlayer.id);
            if (importedPlayer && typeof importedPlayer.hcp === "number" && !isNaN(importedPlayer.hcp)) {
              return { ...existingPlayer, hcp: importedPlayer.hcp };
            }
            return existingPlayer;
          });
        }

        setScores(restoredScores);
        setNtpWinners(restoredNtp);
        setLdWinners(restoredLd);
        setPlayers(mergedPlayers);

        await saveData(restoredScores, restoredNtp, restoredLd, mergedPlayers);
        showToast("Daten wiederhergestellt! Stamm-Handicaps wurden beibehalten. 🛡️");
      } catch (err) {
        alert("Fehler beim Lesen der Backup-Datei. Ungültiges JSON-Format.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const getPlayerStats = (playerId: string) => {
    let nettoTotal = 0;
    let bonusTotal = 0;

    DAYS.forEach((d) => {
      const score = scores[`${d.day}_${playerId}`] || 0;
      nettoTotal += score;
      if (ntpWinners[d.day] === playerId) bonusTotal += 2;
      if (ldWinners[d.day] === playerId) bonusTotal += 2;
    });

    return { nettoTotal, bonusTotal, grandTotal: nettoTotal + bonusTotal };
  };

  const sortedPlayers = [...players]
    .map((p) => ({ ...p, ...getPlayerStats(p.id) }))
    .sort((a, b) => b.grandTotal - a.grandTotal);

  // Dynamic Scramble Team HCPs
  const patrick = players.find((p) => p.id === "patrick")?.hcp || 19.9;
  const alec = players.find((p) => p.id === "alec")?.hcp || 48.4;
  const robin = players.find((p) => p.id === "robin")?.hcp || 23.7;
  const sandro = players.find((p) => p.id === "sandro")?.hcp || 27.3;

  const team1Hcp = calcScrambleTeamHcp(patrick, alec);
  const team2Hcp = calcScrambleTeamHcp(robin, sandro);

  return (
    <div className="min-h-screen bg-[#3b3d40] text-slate-100 pb-16 antialiased selection:bg-[#fe5600] selection:text-white">
      {/* Top Branding Header with Supabase Live Sync Status */}
      <div className="bg-[#292a2c] border-b border-slate-700/80 py-1.5 px-4 text-center">
        <div className="max-w-md mx-auto flex items-center justify-between text-[11px] font-semibold text-slate-300">
          <span className="flex items-center gap-1.5 text-[#fe5600] tracking-wider uppercase font-bold">
            <Shield className="w-3.5 h-3.5 fill-[#fe5600] text-[#292a2c]" /> GOLFCLUB GEIER
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={manualReload}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700/60 transition-colors"
              title="Daten jetzt manuell aus der Cloud synchronisieren"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
            {isCloudActive ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-700/60 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Cloud Live Sync
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full" title="Cloud Sync deaktiviert - Speicherung in localStorage">
                <WifiOff className="w-3 h-3 text-amber-400" />
                Local Storage
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="bg-[#292a2c]/95 backdrop-blur-md border-b border-slate-700 sticky top-0 z-50 shadow-md">
        <div className="max-w-md mx-auto px-4 py-3.5 text-center">
          <div className="inline-flex items-center justify-center gap-2.5 px-3.5 py-1.5 bg-[#fe5600]/10 rounded-xl mb-1 border border-[#fe5600]/30 shadow-inner">
            <img src="/golfclub_geier_logo.jpg" alt="Golfclub Geier Zürich" className="w-8 h-8 rounded-full border border-[#fe5600]/60 object-cover shadow-sm" />
            <h1 className="text-lg font-black tracking-tight text-white font-heading">
              GEIER GOLF TROPHY 2026
            </h1>
          </div>
          <p className="text-[11px] text-slate-300 font-medium tracking-wide">
            10. – 15. August 2026 | Kap Kaliakra, Bulgarien
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-md mx-auto px-2 flex gap-1.5 pb-2.5">
          <button
            onClick={() => setActiveTab("leaderboard")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "leaderboard"
                ? "bg-[#fe5600] text-white shadow-lg shadow-[#fe5600]/30 border border-[#fe5600]"
                : "bg-[#53565A]/80 text-slate-300 hover:text-white border border-slate-600/50"
            }`}
          >
            <Trophy className="w-4 h-4" />
            Ranking
          </button>
          <button
            onClick={() => setActiveTab("input")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "input"
                ? "bg-[#fe5600] text-white shadow-lg shadow-[#fe5600]/30 border border-[#fe5600]"
                : "bg-[#53565A]/80 text-slate-300 hover:text-white border border-slate-600/50"
            }`}
          >
            <Edit3 className="w-4 h-4" />
            Eingabe
          </button>
          <button
            onClick={() => setActiveTab("info")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "info"
                ? "bg-[#fe5600] text-white shadow-lg shadow-[#fe5600]/30 border border-[#fe5600]"
                : "bg-[#53565A]/80 text-slate-300 hover:text-white border border-slate-600/50"
            }`}
          >
            <Info className="w-4 h-4" />
            Info
          </button>
        </div>
      </header>

      {/* Auto Saved Toast & Custom Toasts */}
      {toastMessage ? (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-50 bg-[#fe5600] text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 border border-white/20 animate-bounce">
          <Shield className="w-4 h-4 text-white" /> {toastMessage}
        </div>
      ) : savedNotification ? (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-50 bg-[#fe5600] text-white text-xs font-bold px-4 py-2 rounded-full shadow-xl flex items-center gap-1.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4" /> {isCloudActive ? "Live Cloud Synced ☁️" : "Gespeichert in localStorage"}
        </div>
      ) : null}

      <main className="max-w-md mx-auto px-4 mt-5">
        {/* LEADERBOARD TAB */}
        {activeTab === "leaderboard" && (
          <div className="space-y-4">
            {/* Tournament Performance Summary Box */}
            <div className="bg-gradient-to-br from-[#292a2c] via-[#323438] to-[#292a2c] border-2 border-[#fe5600]/80 rounded-2xl p-4 shadow-xl space-y-3.5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#fe5600]/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-[#fe5600]/20 text-[#fe5600] border border-[#fe5600]/40">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold text-[#fe5600] uppercase tracking-wider block">
                      Abschlussbericht 2026
                    </span>
                    <h2 className="text-sm font-black text-white font-heading tracking-tight">
                      Turnier-Zusammenfassung & Analyse
                    </h2>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Sieger: Sandro 🏆
                </span>
              </div>

              {/* Quick Summary / Key Highlights */}
              <div className="bg-[#212224]/90 rounded-xl p-3 border border-slate-700/80 space-y-2 text-xs">
                <p className="text-slate-200 leading-relaxed text-[11px]">
                  <strong>Sandro Galli</strong> holt sich mit <strong>149 Punkten</strong> den Turniersieg der Geier Golf Trophy 2026! Den Grundstein legte er mit der Turnier-Bestleistung von <strong>37 Netto</strong> auf BlackSeaRama sowie zwei souveränen 30er-Runden auf Lighthouse.
                </p>

                {/* Day by Day Mini Matrix */}
                <div className="overflow-x-auto pt-1">
                  <table className="w-full text-center text-[10px] border-collapse">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-700">
                        <th className="text-left py-1 font-semibold">Spieler</th>
                        <th className="py-1">T1</th>
                        <th className="py-1">T2</th>
                        <th className="py-1">T3</th>
                        <th className="py-1">T4</th>
                        <th className="py-1">T5</th>
                        <th className="py-1 text-[#fe5600] font-bold">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-200">
                      <tr className="bg-[#fe5600]/10 font-bold">
                        <td className="text-left py-1 text-white flex items-center gap-1">
                          🥇 Sandro
                        </td>
                        <td>30</td>
                        <td className="text-amber-400 font-extrabold">37</td>
                        <td>19</td>
                        <td>31</td>
                        <td>30</td>
                        <td className="text-[#fe5600] font-black">149 Pkt</td>
                      </tr>
                      <tr>
                        <td className="text-left py-1 text-slate-300">🥈 Patrick</td>
                        <td>32</td>
                        <td>31</td>
                        <td className="text-emerald-400 font-bold">26</td>
                        <td>24</td>
                        <td>26</td>
                        <td className="text-slate-100 font-bold">143 Pkt</td>
                      </tr>
                      <tr>
                        <td className="text-left py-1 text-slate-300">🥉 Alec</td>
                        <td>32</td>
                        <td>28</td>
                        <td>22</td>
                        <td>27</td>
                        <td>25</td>
                        <td className="text-slate-100 font-bold">138 Pkt</td>
                      </tr>
                      <tr>
                        <td className="text-left py-1 text-slate-300">🎖️ Robin</td>
                        <td>30</td>
                        <td>26</td>
                        <td>25</td>
                        <td>27</td>
                        <td>23</td>
                        <td className="text-slate-100 font-bold">135 Pkt</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Special Awards Overview */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-[#212224]/80 p-2.5 rounded-lg border border-slate-700/80">
                  <span className="text-[10px] font-bold text-[#fe5600] flex items-center gap-1 mb-1">
                    <Target className="w-3.5 h-3.5" /> Nearest to the Pin
                  </span>
                  <div className="text-slate-300 space-y-0.5 text-[10px]">
                    <div>• T2: <strong>Sandro</strong> (Loch 13)</div>
                    <div>• T5: <strong>Patrick</strong> (Loch 12)</div>
                  </div>
                </div>
                <div className="bg-[#212224]/80 p-2.5 rounded-lg border border-slate-700/80">
                  <span className="text-[10px] font-bold text-[#fe5600] flex items-center gap-1 mb-1">
                    <Zap className="w-3.5 h-3.5" /> Longest Drive
                  </span>
                  <div className="text-slate-300 space-y-0.5 text-[10px]">
                    <div>• T1: <strong>Patrick</strong> (Loch 7)</div>
                    <div>• T2/T3: <strong>Robin (2x)</strong></div>
                    <div>• T4/T5: <strong>Alec (2x)</strong></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#fe5600]" />
                Live Gesamtwertung
              </h2>
              <span className="text-[10px] text-slate-400 bg-[#292a2c] px-2 py-0.5 rounded border border-slate-700">
                4 Spieler | 5 Tage
              </span>
            </div>

            <div className="space-y-3">
              {sortedPlayers.map((player, idx) => {
                const isFirst = idx === 0;
                return (
                  <div
                    key={player.id}
                    className={`relative overflow-hidden p-4 rounded-xl border transition-all ${
                      isFirst
                        ? "bg-gradient-to-r from-[#292a2c] via-[#3b3d40] to-[#292a2c] border-[#fe5600] shadow-xl shadow-[#fe5600]/20"
                        : "bg-[#292a2c]/90 border-slate-700"
                    }`}
                  >
                    {isFirst && (
                      <div className="absolute top-0 right-0 bg-[#fe5600] text-white font-black text-[10px] uppercase px-3 py-0.5 rounded-bl-lg tracking-widest flex items-center gap-1 shadow">
                        <Sparkles className="w-3 h-3 fill-white" /> LEADER
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shadow-sm ${
                            isFirst
                              ? "bg-[#fe5600] text-white border border-[#fe5600]"
                              : "bg-[#53565A] text-slate-200 border border-slate-600"
                          }`}
                        >
                          #{idx + 1}
                        </div>
                        <div>
                          <div className="font-bold text-slate-100 text-sm flex items-center gap-1.5">
                            {player.name}
                          </div>
                          <div className="text-xs text-slate-400 font-medium flex items-center gap-2">
                            <span>Stamm-HCP: <strong className="text-slate-200">{player.hcp}</strong></span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-2xl font-black text-[#fe5600] tracking-tight font-heading">
                          {player.grandTotal} <span className="text-xs font-semibold text-slate-400">Pkt</span>
                        </div>
                        <div className="text-[11px] text-slate-300 font-medium">
                          Netto: <strong>{player.nettoTotal}</strong> | Bonus: <span className="text-[#fe5600] font-bold">+{player.bonusTotal}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Scramble Teams Info Box */}
            <div className="mt-5 p-4 rounded-xl bg-[#292a2c]/80 border border-slate-700 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
                <h3 className="text-xs font-bold uppercase text-slate-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-[#fe5600]" />
                  Tag 1 Scramble Teams (Thracian Cliffs)
                </h3>
                <span className="text-[10px] font-semibold text-slate-300 bg-[#3b3d40] px-2 py-0.5 rounded border border-slate-600/80">
                  Zufällig gelost 🎲
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mb-2.5">
                * Diese Team-Zusammenstellung wurde per Zufallsauslosung ermittelt.
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-[#3b3d40] border border-slate-600/60">
                  <span className="font-bold text-[#fe5600] block mb-0.5">Team 1 (HCP {team1Hcp})</span>
                  <span className="text-slate-200 font-medium">Patrick & Alec</span>
                </div>
                <div className="p-3 rounded-lg bg-[#3b3d40] border border-slate-600/60">
                  <span className="font-bold text-[#fe5600] block mb-0.5">Team 2 (HCP {team2Hcp})</span>
                  <span className="text-slate-200 font-medium">Robin & Sandro</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* INPUT TAB */}
        {activeTab === "input" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#fe5600]" />
                Tages-Ergebnisse Eintragen
              </h2>
              <button
                onClick={resetAllScores}
                title="Setzt nur die Punktzahlen zurück. Stamm-Handicaps bleiben unverändert!"
                className="text-[10px] text-red-400 hover:text-red-300 bg-red-950/40 border border-red-800/60 px-2 py-1 rounded flex items-center gap-1 transition-colors font-medium"
              >
                <RefreshCw className="w-3 h-3" /> Ergebnisse zurücksetzen
              </button>
            </div>

            {DAYS.map((d) => (
              <div key={d.day} className="bg-[#292a2c] border border-slate-700 rounded-xl p-4 space-y-4 shadow-md">
                <div className="border-b border-slate-700 pb-3 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-extrabold text-[#fe5600] uppercase tracking-wider block">
                      TAG {d.day} • {d.date}
                    </span>
                    <h3 className="font-bold text-base text-white font-heading">{d.course}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Modus: <strong className="text-slate-200">{d.mode}</strong> | Abschlag: {d.tee} (CR {d.cr} / SR {d.slope} / Par {d.par})
                    </p>
                  </div>
                </div>

                {/* Player Score Inputs */}
                <div className="space-y-2.5">
                  {players.map((p) => {
                    const courseHcp = calcCourseHcp(p.hcp, d.cr, d.slope, d.par);
                    const currentScore = scores[`${d.day}_${p.id}`];
                    const displayValue = currentScore !== undefined ? currentScore : "";

                    return (
                      <div key={p.id} className="flex items-center justify-between bg-[#3b3d40] p-3 rounded-lg border border-slate-600/60">
                        <div>
                          <span className="text-sm font-semibold text-slate-100 block">{p.name}</span>
                          <span className="text-[11px] text-slate-400">
                            Spiel-HCP: <strong className="text-[#fe5600] font-bold">{courseHcp}</strong> (Stamm: {p.hcp})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            inputMode="numeric"
                            placeholder="-"
                            value={displayValue}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => handleScoreChange(d.day, p.id, e.target.value)}
                            className="w-20 bg-[#292a2c] border border-slate-600 rounded-lg px-3 py-2 text-center text-base font-black text-white focus:outline-none focus:border-[#fe5600] focus:ring-1 focus:ring-[#fe5600]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* NTP & LD Selection */}
                <div className="pt-3 border-t border-slate-700 grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1 font-bold flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-[#fe5600]" /> NTP ({d.ntp})
                    </label>
                    <select
                      value={ntpWinners[d.day] || ""}
                      onChange={(e) => handleBonusChange(d.day, "ntp", e.target.value)}
                      className="w-full bg-[#3b3d40] border border-slate-600 rounded-lg p-2 text-slate-200 text-xs font-semibold focus:outline-none focus:border-[#fe5600]"
                    >
                      <option value="">-- Sieger (+2) --</option>
                      {players.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1 font-bold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-[#fe5600]" /> LD ({d.ld})
                    </label>
                    <select
                      value={ldWinners[d.day] || ""}
                      onChange={(e) => handleBonusChange(d.day, "ld", e.target.value)}
                      className="w-full bg-[#3b3d40] border border-slate-600 rounded-lg p-2 text-slate-200 text-xs font-semibold focus:outline-none focus:border-[#fe5600]"
                    >
                      <option value="">-- Sieger (+2) --</option>
                      {players.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* INFO TAB */}
        {activeTab === "info" && (
          <div className="space-y-4 text-xs text-slate-300">
            {/* Stamm-Handicap Edit Section */}
            <div className="bg-[#292a2c] border border-slate-700 rounded-xl p-4 shadow-md space-y-3">
              <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                <h3 className="font-bold text-sm text-[#fe5600] flex items-center gap-1.5">
                  <Settings className="w-4 h-4 text-[#fe5600]" /> Stamm-Handicaps anpassen
                </h3>
                <span className="text-[10px] text-slate-400">Dynamische Neuberechnung</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Ändere das Stamm-Handicap eines Spielers. Das jeweilige Spiel-HCP für jeden Spieltag wird automatisch neu berechnet. Diese Werte werden bei Daten-Resets/Wiederherstellungen geschützt.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-[#3b3d40] p-2.5 rounded-lg border border-slate-600">
                    <span className="font-semibold text-slate-100 text-xs">{p.name}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-400 font-medium">HCP:</span>
                      <input
                        type="number"
                        step="0.1"
                        value={p.hcp === 0 ? "" : p.hcp}
                        placeholder="0"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleHcpChange(p.id, e.target.value)}
                        className="w-16 bg-[#292a2c] border border-slate-600 rounded px-2 py-1 text-center text-xs font-bold text-white focus:outline-none focus:border-[#fe5600]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Backup & Data Protection Section */}
            <div className="bg-[#292a2c] border border-slate-700 rounded-xl p-4 shadow-md space-y-3">
              <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                <h3 className="font-bold text-sm text-[#fe5600] flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-[#fe5600]" /> Turnier-Daten Backup & Wiederherstellung
                </h3>
                <span className="text-[10px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded">
                  HCP-Schutz Aktiv 🛡️
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Exportiere ein JSON-Backup deiner Turnierergebnisse oder stelle ein bestehendes Backup wieder her. Beim Wiederherstellen werden deine Stamm-Handicaps geschützt und **nicht** gelöscht.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={exportDataJson}
                  className="flex-1 bg-[#fe5600] hover:bg-[#e04c00] text-white py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-colors"
                >
                  <Download className="w-4 h-4" /> Backup Herunterladen
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 bg-[#53565A] hover:bg-slate-600 text-white py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-600 shadow-md transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#fe5600]" /> Backup Wiederherstellen
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={restoreDataJson}
                  accept=".json"
                  className="hidden"
                />
              </div>
            </div>

            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 pt-2">
              <Info className="w-4 h-4 text-[#fe5600]" />
              Reglement & Informationen
            </h2>

            <div className="bg-[#292a2c] border border-slate-700 rounded-xl p-4 space-y-4 shadow-md leading-relaxed">
              <div>
                <h3 className="font-bold text-sm text-[#fe5600] flex items-center gap-1.5 mb-1">
                  1. Turniermodus & Wertung
                </h3>
                <p>
                  Das Turnier erstreckt sich über 5 Spieltage in Varna / Kap Kaliakra, Bulgarien. Gesamtsieger ist der Spieler mit den meisten akkumulierten Netto-Stableford-Punkten inklusive aller NTP/LD-Bonuspunkte (+2 Pkt pro Sonderwertung).
                </p>
              </div>

              <div>
                <h3 className="font-bold text-sm text-[#fe5600] flex items-center gap-1.5 mb-1">
                  2. Tag 1 Scramble Sonderregelung
                </h3>
                <p>
                  Am Tag 1 spielen wir ein 2er-Scramble auf Thracian Cliffs. Das vom Team erzielte Netto-Ergebnis zählt voll für beide Einzelspieler in der Gesamtwertung.
                </p>
              </div>

              <div>
                <h3 className="font-bold text-sm text-[#fe5600] flex items-center gap-1.5 mb-1">
                  3. Course Handicap Formel
                </h3>
                <p className="bg-[#3b3d40] p-2.5 rounded-lg border border-slate-600 font-mono text-[11px] text-slate-200">
                  Math.round(HCP × (Slope / 113) + (CR - Par))
                </p>
              </div>

              <div>
                <h3 className="font-bold text-sm text-[#fe5600] flex items-center gap-1.5 mb-1">
                  4. Tie-Breaker (Bei Punktgleichheit)
                </h3>
                <ol className="list-decimal list-inside space-y-1 text-slate-300">
                  <li>Besseres Netto-Einzelergebnis an Tag 3 (Thracian Cliffs).</li>
                  <li>Besseres Netto-Einzelergebnis an Tag 5 (Lighthouse Finale).</li>
                  <li>Niedrigeres Stamm-Handicap.</li>
                </ol>
              </div>

              <div className="pt-2 border-t border-slate-700 text-center text-[11px] text-slate-400">
                Golfclub Geier • Varna Golf Trophy 2026
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
