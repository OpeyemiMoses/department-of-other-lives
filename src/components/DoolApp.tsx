"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  SceneTransitionProvider,
  useSceneTransition,
} from "@/components/motion/SceneTransitionEngine";
import { EvidenceBookScene } from "@/components/opening/EvidenceBookScene";
import {
  BookRegistrationForm,
  RegisteredSubjectData,
} from "@/components/opening/BookRegistrationForm";
import { SubjectDossierReveal } from "@/components/opening/SubjectDossierReveal";
import { DepartmentShell } from "@/components/department/DepartmentShell";
import { NavSection, OfficeView } from "@/components/department/OfficeView";
import { MyFileView } from "@/components/department/MyFileView";
import { OtherLivesView } from "@/components/department/OtherLivesView";
import { RealitiesView } from "@/components/department/RealitiesView";
import { InvestigationsView } from "@/components/department/InvestigationsView";
import { GlobalIncidentsView } from "@/components/department/GlobalIncidentsView";
import { ClassifiedArchivesView } from "@/components/department/ClassifiedArchivesView";
import {
  AnomalyLabView,
  AnomalySubTab,
} from "@/components/department/AnomalyLabView";
import { RealityBleedEngine } from "@/components/weird/RealityBleedEngine";
import {
  WatsonCompanion,
  WatsonMessageItem,
} from "@/components/watson/WatsonCompanion";
import {
  WatsonAnimationState,
  WatsonExpression,
} from "@/components/watson/WatsonCanvas3D";
import { doolAudio } from "@/lib/audio";
import { watsonVoice } from "@/lib/watson-voice";
import { ManhuntStatePayload } from "@/lib/manhunt-types";

type AppPhase = "booting" | "book_scene" | "registration" | "dossier_reveal" | "department";

interface MePayload {
  authenticated: boolean;
  subject?: {
    id: string;
    subjectCode: string;
    displayName: string;
    originRealityCode: string;
    status: string;
    observationStatus: string;
    visitedRealities?: string[];
    discoveries?: Array<{
      id: string;
      title: string;
      detail: string;
      realityCode?: string;
    }>;
  };
  stats?: {
    realities: number;
    alternateLives: number;
    activeCases: number;
    unreadNotifications: number;
    globalIncidents: number;
  };
  clock?: {
    cycleNumber: number;
    eraLabel: string;
    anomalyIndex: number;
  } | null;
  sprite?: {
    reachable: boolean;
    runtime: string;
    connectorConfigured: boolean;
  } | null;
}

function DoolExperienceInner() {
  const { triggerTransition } = useSceneTransition();
  const [phase, setPhase] = useState<AppPhase>("booting");
  const [showingBoard, setShowingBoard] = useState<boolean>(true);
  const [freshSubject, setFreshSubject] = useState<RegisteredSubjectData | null>(null);
  const [me, setMe] = useState<MePayload | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>("office");
  const [pendingPortalCode, setPendingPortalCode] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  // Master Game Loop: Collectible Brass Key Shards (unlocks Interactive Vault Door -> R20!)
  const [shardIds, setShardIds] = useState<string[]>([]);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [shardToast, setShardToast] = useState<string | null>(null);

  // Weird Uncle Edition: Fourth-Wall Reality Bleed, Anomaly Lab sub-tab, Form 44-B & Reverse-Prune Retaliation
  const [bleedLevel, setBleedLevel] = useState<number>(1);
  const [anomalySubTab, setAnomalySubTab] = useState<AnomalySubTab>("convergence");
  const [forcedFormIdx, setForcedFormIdx] = useState<number | null>(null);
  const [reversePruneActive, setReversePruneActive] = useState(false);
  const [reversePruneCaller, setReversePruneCaller] = useState<string>("");

  const triggerReversePrune = useCallback((callerName: string) => {
    doolAudio.playPortalTransit();
    setReversePruneCaller(callerName);
    setReversePruneActive(true);
    window.setTimeout(() => {
      setReversePruneActive(false);
    }, 4500);
  }, []);

  useEffect(() => {
    try {
      const savedShards = JSON.parse(localStorage.getItem("dool_shards") || "[]");
      if (Array.isArray(savedShards)) setShardIds(savedShards);
      if (localStorage.getItem("dool_vault_open") === "1") setVaultOpen(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const awardShard = useCallback((sourceId: string, label: string) => {
    setShardIds((prev) => {
      if (prev.includes(sourceId)) return prev;
      const next = [...prev, sourceId];
      try {
        localStorage.setItem("dool_shards", JSON.stringify(next));
      } catch {
        // ignore
      }
      setShardToast(`🔑 +1 BRASS KEY SHARD (${Math.min(next.length, 5)}/5): ${label}`);
      window.setTimeout(() => setShardToast(null), 4600);
      return next;
    });
  }, []);

  const handleUnlockVault = useCallback(() => {
    setVaultOpen(true);
    try {
      localStorage.setItem("dool_vault_open", "1");
    } catch {
      // ignore
    }
    setShardToast("🔓 ANNEX R19 BRASS VAULT UNSEALED: R20 SECRETS REVEALED!");
    window.setTimeout(() => setShardToast(null), 5200);
  }, []);

  // Persistent Watson companion state
  const [watsonMessages, setWatsonMessages] = useState<WatsonMessageItem[]>([]);
  const [watsonExpression, setWatsonExpression] = useState<WatsonExpression>("curious");
  const [watsonAnimation, setWatsonAnimation] = useState<WatsonAnimationState>("perching");
  const [trustScore, setTrustScore] = useState(58);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [watsonSending, setWatsonSending] = useState(false);

  // Notifications & Global Wire
  const [notifications, setNotifications] = useState<
    Array<{
      id: string;
      category: string;
      title: string;
      body: string;
      linkTarget?: string | null;
      isRead: boolean;
    }>
  >([]);
  const [worldEvents, setWorldEvents] = useState<
    Array<{ id: string; title: string; summary: string; realityCode?: string | null }>
  >([]);
  const [suspicionHeat, setSuspicionHeat] = useState<number>(0);
  const [manhuntState, setManhuntState] = useState<ManhuntStatePayload | null>(null);

  const refreshManhunt = useCallback(async () => {
    try {
      const res = await fetch("/api/world/manhunt", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (data.manhunt) {
        setManhuntState(data.manhunt);
        if (typeof data.manhunt.heat === "number") {
          setSuspicionHeat(data.manhunt.heat);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const notifRes = await fetch("/api/notifications", { cache: "no-store" });
      const notifData = await notifRes.json().catch(() => ({}));
      if (notifData.notifications) setNotifications(notifData.notifications);
      if (notifData.worldEvents) setWorldEvents(notifData.worldEvents);
    } catch {
      // ignore
    }
  }, []);

  const loadDepartmentSession = useCallback(async (isFirstArrival = false) => {
    const [meRes, watsonRes, notifRes] = await Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }),
      fetch("/api/watson", { cache: "no-store" }),
      fetch("/api/notifications", { cache: "no-store" }),
    ]);

    const meData: MePayload = await meRes.json();
    if (!meData.authenticated || !meData.subject) {
      setPhase("book_scene");
      return;
    }

    setMe(meData);

    const watsonData = await watsonRes.json().catch(() => ({}));
    if (watsonData.conversation?.messages) {
      setWatsonMessages(watsonData.conversation.messages);
    }
    if (watsonData.relationship) {
      setTrustScore(watsonData.relationship.trustScore ?? 58);
      if (watsonData.relationship.lastExpression) {
        setWatsonExpression(
          watsonData.relationship.lastExpression as WatsonExpression
        );
      }
    }

    const notifData = await notifRes.json().catch(() => ({}));
    if (notifData.notifications) setNotifications(notifData.notifications);
    if (notifData.worldEvents) setWorldEvents(notifData.worldEvents);

    // Load persisted Internal Affairs suspicion heat & haunted board state
    refreshManhunt();

    setPhase("department");

    // Staged Watson fly-in sequence on entering Office!
    setWatsonAnimation("flying_in");
    setBubbleOpen(false);
    doolAudio.playOwlFlutter();

    window.setTimeout(() => {
      setWatsonAnimation("adjusting_glasses");
      setWatsonExpression(isFirstArrival ? "excited" : "amused");
    }, 1250);

    window.setTimeout(() => {
      setWatsonAnimation("speaking");
      doolAudio.playWatsonChirp();
    }, 1700);

    window.setTimeout(() => {
      setWatsonAnimation("perching");
    }, 3400);

    // Event-driven returning player world progression
    if (!isFirstArrival) {
      fetch("/api/world/tick", { method: "POST" })
        .then((r) => r.json())
        .then((tick) => {
          if (tick.progression?.briefing) {
            triggerProactiveWatson({
              eventType: "RETURN_VISIT",
              eventDetail: tick.progression.briefing,
              force: true,
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: MePayload) => {
        if (data.authenticated && data.subject) {
          loadDepartmentSession(false);
        } else {
          setPhase("book_scene");
        }
      })
      .catch(() => setPhase("book_scene"));
  }, [loadDepartmentSession]);

  const sendWatsonMessage = async (text: string) => {
    if (!text.trim() || watsonSending) return;
    setWatsonSending(true);
    setWatsonAnimation("thinking");
    setBubbleOpen(true);

    try {
      const res = await fetch("/api/watson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          contextTag: activeSection,
        }),
      });
      const data = await res.json();
      if (res.ok && data.userMessage && data.watsonMessage) {
        setWatsonMessages((prev) => [
          ...prev,
          data.userMessage,
          data.watsonMessage,
        ]);
        if (data.proposal?.expression) {
          setWatsonExpression(data.proposal.expression as WatsonExpression);
        }
        if (data.proposal?.animation) {
          setWatsonAnimation(data.proposal.animation as WatsonAnimationState);
        } else {
          setWatsonAnimation("speaking");
        }
        if (data.relationship?.trustScore !== undefined) {
          setTrustScore(data.relationship.trustScore);
        }
        doolAudio.playWatsonChirp();
        window.setTimeout(() => setWatsonAnimation("perching"), 2400);
      }
    } finally {
      setWatsonSending(false);
    }
  };

  const triggerProactiveWatson = async (opts: {
    eventType:
      | "WELCOME"
      | "ENTER_REALITY"
      | "INSPECT_EVIDENCE"
      | "MEET_ALTERNATE"
      | "GLOBAL_INCIDENT_UPDATE"
      | "CASE_DECISION"
      | "RETURN_VISIT";
    eventDetail: string;
    realityCode?: string;
    caseCode?: string;
    force?: boolean;
  }) => {
    try {
      const res = await fetch("/api/watson/proactive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opts),
      });
      const data = await res.json();
      if (res.ok && !data.skipped && data.message) {
        setWatsonMessages((prev) => [...prev, data.message]);
        if (data.proposal?.expression) {
          setWatsonExpression(data.proposal.expression as WatsonExpression);
        }
        setWatsonAnimation(
          (data.proposal?.animation as WatsonAnimationState) || "reacting"
        );
        setBubbleOpen(true);
        doolAudio.playWatsonChirp();
        window.setTimeout(() => setWatsonAnimation("perching"), 2600);
      }
    } catch {
      // ignore non-critical proactive failures
    }
  };

  const navigateSection = (section: NavSection, transitionLabel?: string) => {
    if (!showingBoard && section === activeSection) return;
    triggerTransition(
      {
        kind: section === "my-file" ? "book-open" : "scene-reveal",
        title: transitionLabel || `Opening ${section.replace("-", " ")}...`,
        durationMs: 420,
      },
      () => {
        setActiveSection(section);
        setShowingBoard(false);
      }
    );
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    doolAudio.setMuted(next);
  };

  const handleLogout = async () => {
    watsonVoice.stop();
    await fetch("/api/auth/logout", { method: "POST" });
    setMe(null);
    setFreshSubject(null);
    setWatsonMessages([]);
    setActiveSection("office");
    setShowingBoard(true);
    setPhase("book_scene");
  };

  const markOneNotificationRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  };

  const markNotificationsRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleManhuntUpdated = useCallback(
    (heat: number, watsonReaction?: string) => {
      setSuspicionHeat(heat);
      refreshNotifications();
      refreshManhunt();
      if (watsonReaction) {
        setWatsonMessages((prev) => [
          ...prev,
          {
            id: `watson-crime-${Date.now()}`,
            sender: "WATSON",
            content: watsonReaction,
            expression: heat >= 60 ? "shocked" : "nervous",
            createdAt: new Date().toISOString(),
          },
        ]);
        setWatsonExpression(heat >= 60 ? "shocked" : "nervous");
      }
    },
    [refreshNotifications, refreshManhunt]
  );

  const handleReturnToR01 = useCallback(async () => {
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "IDENTITY", action: "RETURN_TO_R01" }),
      });
      const data = await res.json();
      if (res.ok && data.proposal?.manhunt) {
        setManhuntState(data.proposal.manhunt);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleDismissSticky = useCallback(async (stickyId: string) => {
    setManhuntState((prev) =>
      prev
        ? {
            ...prev,
            stickyNotes: (prev.stickyNotes || []).filter((s) => s.id !== stickyId),
          }
        : prev
    );
    try {
      const res = await fetch("/api/world/manhunt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "IDENTITY",
          action: "DISMISS_STICKY",
          stickyId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.proposal?.manhunt) {
        setManhuntState(data.proposal.manhunt);
      }
    } catch {
      // ignore
    }
  }, []);

  if (phase === "booting") {
    return (
      <div className="min-h-screen w-full bg-dool-obsidian flex items-center justify-center">
        <div className="font-mono text-xs tracking-[0.28em] text-dool-muted uppercase animate-pulse">
          ILLUMINATING ARCHIVE DESK...
        </div>
      </div>
    );
  }

  if (phase === "book_scene") {
    return (
      <EvidenceBookScene
        onBookEntered={() => setPhase("registration")}
        onReturningLoginSuccess={() => loadDepartmentSession(false)}
      />
    );
  }

  if (phase === "registration") {
    return (
      <BookRegistrationForm
        onBackToDesk={() => setPhase("book_scene")}
        onReturningLoginSuccess={() => loadDepartmentSession(false)}
        onRegistered={(subject) => {
          setFreshSubject(subject);
          setPhase("dossier_reveal");
        }}
      />
    );
  }

  if (phase === "dossier_reveal" && freshSubject) {
    return (
      <SubjectDossierReveal
        subject={freshSubject}
        onProceedToDepartment={() => loadDepartmentSession(true)}
      />
    );
  }

  if (!me?.subject) return null;

  return (
    <>
      <DepartmentShell
        showingBoard={showingBoard}
        onShowBoard={() => setShowingBoard(true)}
        activeSection={activeSection}
        activeSubTab={anomalySubTab}
        onSelectSection={navigateSection}
        onOpenDinnerTable={() => {
          setAnomalySubTab("convergence");
          setActiveSection("anomaly-lab");
          setShowingBoard(false);
        }}
        subjectCode={me.subject.subjectCode}
        subjectName={me.subject.displayName}
        unreadCount={notifications.filter((n) => !n.isRead).length}
        notifications={notifications}
        onMarkOneRead={markOneNotificationRead}
        onMarkAllRead={markNotificationsRead}
        onSendInboxReply={(msg) => {
          setBubbleOpen(true);
          sendWatsonMessage(msg);
        }}
        suspicionHeat={suspicionHeat}
        onOpenCoverUp={() => {
          setAnomalySubTab("rifts");
          setActiveSection("anomaly-lab");
          setShowingBoard(false);
        }}
        onOpenBarnabyLocker={() => {
          setAnomalySubTab("barnaby");
          setActiveSection("anomaly-lab");
          setShowingBoard(false);
        }}
        manhunt={manhuntState}
        onReturnToR01={handleReturnToR01}
        onDismissSticky={handleDismissSticky}
        clock={me.clock}
        sprite={me.sprite}
        muted={muted}
        onToggleMute={handleToggleMute}
        onLogout={handleLogout}
        shardCount={shardIds.length}
        vaultOpen={vaultOpen}
        bleedLevel={bleedLevel}
        reversePruneActive={reversePruneActive}
      >
      {/* Celebratory Brass Key Shard / Vault Unlock Notice (Rectangular Brass Plaque) */}
      {shardToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] px-5 py-2.5 rounded-[2px] bg-gradient-to-r from-[#3a1f10] via-[#5c3216] to-[#3a1f10] border-2 border-[#d8ad64] text-[#fff6e0] font-mono text-xs sm:text-sm font-bold shadow-[0_14px_38px_rgba(0,0,0,0.85)]">
          {shardToast}
        </div>
      )}

      {activeSection === "office" && (
        <OfficeView
          subject={me.subject}
          stats={
            me.stats ?? {
              realities: 20,
              alternateLives: 5,
              activeCases: 3,
              globalIncidents: 3,
            }
          }
          notifications={notifications}
          worldEvents={worldEvents}
          watsonMessages={watsonMessages}
          watsonExpression={watsonExpression}
          watsonAnimation={watsonAnimation}
          trustScore={trustScore}
          bubbleOpen={bubbleOpen}
          setBubbleOpen={setBubbleOpen}
          watsonSending={watsonSending}
          onSendWatson={sendWatsonMessage}
          onNavigate={navigateSection}
          onLaunchPortal={(code) => {
            setPendingPortalCode(code);
            setActiveSection("realities");
          }}
          onMarkNotificationsRead={markNotificationsRead}
          shardCount={shardIds.length}
          vaultOpen={vaultOpen}
        />
      )}

      {activeSection === "my-file" && (
        <MyFileView onManhuntUpdated={handleManhuntUpdated} />
      )}

      {activeSection === "other-lives" && (
        <OtherLivesView
          onWatsonProactive={triggerProactiveWatson}
          onMinimizeWatson={() => setBubbleOpen(false)}
          onAwardShard={awardShard}
          onTriggerReversePrune={triggerReversePrune}
          onManhuntUpdated={handleManhuntUpdated}
          pilotedSelf={manhuntState?.pilotedSelf ?? null}
          onReturnToR01={handleReturnToR01}
          onOpenAnomalyTab={(tab) => {
            setAnomalySubTab(tab);
            navigateSection("anomaly-lab", "Opening the Gathering Room...");
          }}
        />
      )}

      {activeSection === "anomaly-lab" && (
        <AnomalyLabView
          subjectName={me.subject.displayName}
          subjectCode={me.subject.subjectCode}
          initialSubTab={anomalySubTab}
          bleedLevel={bleedLevel}
          onChangeBleedLevel={setBleedLevel}
          onTriggerFormAudit={(idx) => setForcedFormIdx(idx)}
          onTriggerReversePrune={triggerReversePrune}
          onAwardShard={awardShard}
          onManhuntUpdated={handleManhuntUpdated}
          onReturnToR01={handleReturnToR01}
          onJumpToOtherLives={() =>
            navigateSection("other-lives", "Opening Alternate Lives Gallery...")
          }
        />
      )}

      {activeSection === "realities" && (
        <RealitiesView
          initialPortalCode={pendingPortalCode}
          onClearInitialPortal={() => setPendingPortalCode(null)}
          onAwardShard={awardShard}
          onWatsonProactive={triggerProactiveWatson}
        />
      )}

      {activeSection === "investigations" && (
        <InvestigationsView
          onWatsonProactive={triggerProactiveWatson}
          onMinimizeWatson={() => setBubbleOpen(false)}
          onAwardShard={awardShard}
        />
      )}

      {activeSection === "global-incidents" && (
        <GlobalIncidentsView onWatsonProactive={triggerProactiveWatson} />
      )}

      {activeSection === "classified-archives" && (
        <ClassifiedArchivesView
          subjectName={me.subject.displayName}
          subjectCode={me.subject.subjectCode}
          shardCount={shardIds.length}
          vaultOpen={vaultOpen}
          onUnlockVault={handleUnlockVault}
          onJumpToReality={(code) => {
            setPendingPortalCode(code);
            setActiveSection("realities");
          }}
          onAskWatsonAboutArchive={(prompt) => {
            setBubbleOpen(true);
            sendWatsonMessage(prompt);
          }}
        />
      )}

      </DepartmentShell>

      {/* Persistent Circular Watson Companion on Board and every non-Office room */}
      {(showingBoard || activeSection !== "office") && (
        <WatsonCompanion
          mode="dock"
          messages={watsonMessages}
          expression={watsonExpression}
          animationState={watsonAnimation}
          trustScore={trustScore}
          bubbleOpen={bubbleOpen}
          setBubbleOpen={setBubbleOpen}
          sending={watsonSending}
          onSendMessage={sendWatsonMessage}
        />
      )}

      {/* Fourth-Wall Reality Bleed, Tab Hijacking, Ghost Typing Toasts & Mandatory Form 44-B */}
      <RealityBleedEngine
        subjectName={me.subject.displayName}
        bleedLevel={bleedLevel}
        forcedFormIdx={forcedFormIdx}
        onClearForcedForm={() => setForcedFormIdx(null)}
        reversePruneActive={reversePruneActive}
        reversePruneCaller={reversePruneCaller}
        onFormSealed={({ formCode, receiptStamp }) => {
          setShardToast(`${formCode} filed (${receiptStamp}), saved to Backroom Files.`);
          window.setTimeout(() => setShardToast(null), 4500);
          awardShard(`audit-${formCode}`, `Filed ${formCode} in the Backroom`);
        }}
        onJumpToSpriteDisk={() => {
          setAnomalySubTab("disk");
          navigateSection("anomaly-lab", "Opening Backroom Files...");
        }}
      />
    </>
  );
}

export function DoolApp() {
  return (
    <SceneTransitionProvider>
      <DoolExperienceInner />
    </SceneTransitionProvider>
  );
}
