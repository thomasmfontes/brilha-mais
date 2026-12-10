import { useEffect, useRef, useState } from "react";
import { GradientAvatar } from "@outpacelabs/avatars";
import { ArrowsOutSimple, DotsThree, Microphone, MicrophoneSlash } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";

/* ══ Huddle ════════════════════════════════════════════════
   A voice room with two people in it. Join and your orb pops in
   beside theirs, the others shuffle up to make room, and a sound
   wave plays in the middle of whoever is talking; leave and the room closes up
   again.

   ── THE ROOM MAKES ROOM ───────────────────────────────────
   The orbs are a row that lays itself out, and each one animates its
   own change of place. So a fourth arriving is not a fourth being
   placed: it is three moving over and one growing into the gap they
   leave, and it leaving is the same thing backwards. Who is talking
   only shows while you are in the room; before that nobody is marked
   as talking and nothing runs. */

/* ── inlined from site/orb ──────────────────────── */
/* ══ the orb ═══════════════════════════════════════════════
   A voice, drawn. Lifted out of Sounds.tsx when the overlay
   arrived and needed the same disc at three times the size —
   one file, because the alternative is two hue tables that
   agree until somebody retunes a note.

   Everything here is derived from VOICES. Nothing about a
   sound is written down twice. */

function family(hue: number): string[] {
  return [hsl(hue, 88, 64), hsl(hue + 34, 84, 58), hsl(hue - 20, 90, 68)];
}

/* hsl to hex, because the library takes hex and the palette
   above is reasoned about in degrees */
function hsl(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + ((h % 360) + 360) / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * v)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/* two people by default, the sign-up sheet's own candid photos (the
   same files public/crowd serves there); you join as a peach orb
   (2026-11-21) */
const ROOM = [
  { name: "Ines", face: "/crowd/four.jpg" },
  { name: "Tom", face: "/crowd/one.jpg" },
];
const YOU = { name: "You", face: "" };
const ME = ROOM.length;   // your index in the row once you are in

export interface HuddleParticipant {
  id: string;
  name: string;
  face?: string;
  isSpeaking?: boolean;
  isMuted?: boolean;
  isLocal?: boolean;
}

export interface HuddleProps {
  title?: string;
  liveParticipants?: HuddleParticipant[];
  liveMuted?: boolean;
  onToggleMute?: () => void;
  onExpand?: () => void;
  onLeave?: () => void;
}

function hueFromName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 360;
  }
  return hash;
}

export function Huddle({
  title = "Huddle",
  liveParticipants,
  liveMuted,
  onToggleMute,
  onExpand,
  onLeave,
}: HuddleProps = {}) {
  const isLiveMode = Array.isArray(liveParticipants);
  const [demoJoined, setDemoJoined] = useState(false);
  const [demoTalking, setDemoTalking] = useState(0);
  const [demoMuted, setDemoMuted] = useState(false);
  const mutedRef = useRef(demoMuted);
  mutedRef.current = demoMuted;

  const joined = isLiveMode ? true : demoJoined;
  const muted = isLiveMode ? Boolean(liveMuted) : demoMuted;
  const people: HuddleParticipant[] = isLiveMode
    ? liveParticipants
    : (demoJoined ? [...ROOM, YOU] : ROOM).map((p, idx) => ({
        id: `${p.name}-${idx}`,
        name: p.name,
        face: p.face,
        isSpeaking: demoJoined && demoTalking === idx,
        isMuted: p === YOU && demoMuted,
        isLocal: p === YOU,
      }));

  /* while you are muted the wave never lands on you */
  useEffect(() => {
    if (isLiveMode) return;
    if (!demoJoined) { setDemoTalking(0); setDemoMuted(false); return; }
    const id = window.setInterval(() => setDemoTalking((t) => {
      let n = (t + 1 + Math.floor(Math.random() * 2)) % (ME + 1);
      if (mutedRef.current && n === ME) n = 0;
      return n;
    }), 1700);
    return () => window.clearInterval(id);
  }, [demoJoined, isLiveMode]);
  useEffect(() => {
    if (!isLiveMode && demoMuted && demoTalking === ME) setDemoTalking(0);
  }, [demoMuted, demoTalking, isLiveMode]);

  const handleMuteClick = () => {
    if (isLiveMode) {
      onToggleMute?.();
    } else {
      setDemoMuted(!demoMuted);
    }
  };

  const handleLeaveOrJoin = () => {
    if (isLiveMode) {
      onLeave?.();
    } else {
      setDemoJoined(!demoJoined);
    }
  };

  return (
    <div className="hdl" data-live={joined || undefined} data-stroke="on" style={{ width: 300 }}>
      <div className="hdl-head">
        <span className="hdl-title truncate">{title}</span>
        {isLiveMode && (
          <span className="hdl-meta">{people.length} na sala</span>
        )}
      </div>
      <div className="hdl-room">
        <AnimatePresence initial={false} mode="popLayout">
          {people.slice(0, 4).map((p) => (
            <motion.div
              key={p.id}
              layout
              /* only when someone joins or leaves (2026-11-22). Left to
                 measure on every render, a block that MOVED (the overlay's
                 panel folding, the wall reflowing) read as the people
                 moving, and they sprang after it on their own */
              layoutDependency={people.length}
              className="hdl-person"
              data-talking={p.isSpeaking || undefined}
              data-muted={p.isMuted || undefined}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
            >
              <span className="hdl-orb">
                {p.face
                  ? <img src={p.face} alt="" width={52} height={52} draggable={false} />
                  : <GradientAvatar seed={p.name} size={52} radius={0} colors={family(p.isLocal ? 22 : hueFromName(p.name))} />}
                {/* a small sound wave in the middle of whoever is talking */}
                <span className="hdl-wave" aria-hidden="true"><i /><i /><i /><i /></span>
              </span>
              <span className="hdl-name max-w-[64px] truncate">{p.isLocal ? "Você" : p.name}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {/* once you are in, a round mute key and a round more key sit beside Leave */}
      <div className="hdl-keys">
        {joined && (
          <button type="button" className="hdl-go hdl-mute" data-muted={muted || undefined} aria-pressed={muted} aria-label={muted ? "Ativar som" : "Silenciar"} onClick={handleMuteClick}>
            <span key={muted ? "u" : "m"}>{muted ? <MicrophoneSlash size={18} weight="fill" aria-hidden="true" /> : <Microphone size={18} weight="fill" aria-hidden="true" />}</span>
          </button>
        )}
        {joined && (
          <button
            type="button"
            className="hdl-go hdl-more"
            aria-label={onExpand ? "Expandir reunião" : "More options"}
            title={onExpand ? "Voltar para a reunião" : "Mais opções"}
            onClick={() => onExpand?.()}
          >
            <span>
              {onExpand
                ? <ArrowsOutSimple size={18} weight="bold" aria-hidden="true" />
                : <DotsThree size={20} weight="bold" aria-hidden="true" />}
            </span>
          </button>
        )}
        <button type="button" className="hdl-go" data-in={joined || undefined} onClick={handleLeaveOrJoin}>
          <span key={joined ? "l" : "j"}>{joined ? (isLiveMode ? "Sair" : "Leave") : "Join huddle"}</span>
        </button>
      </div>
    </div>
  );
}
