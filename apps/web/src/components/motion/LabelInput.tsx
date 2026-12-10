import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/* ══ Label input ══════════════════════════════════════════
   A field whose label is its placeholder until you are in it.
   On focus the label lifts into the top edge with a small hop
   running along its letters, the outline darkens in place, and
   the top line parts under the label from its middle outward.

   ── ONE THING MOVES ─────────────────────────────────────
   It used to DRAW its outline out of the notch, both ways
   round the field — and that was the field performing, which
   is too much for a thing you focus forty times a day. Now the
   outline is always whole; focus only changes its ink and
   opens the gap. The label is the event, and the line makes
   room for it.

   The gap is two short paths across the notch, each from the
   middle to one side, retracted from the middle outward by a
   negative dash offset. */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const DEFAULT_W = 280;
const H = 52;
/* the lifted label's size, against its resting one */
const S = 0.78;
/* the stroke sits half a stroke inside the box so none of it
   is clipped by the svg's own edge */
const IN = 0.75;

export interface LabelInputProps {
  field?: string;
  label?: string;
  type?: React.HTMLInputTypeAttribute;
  /* the field's corner, px — at half the height it is a pill */
  corner?: number;
  /* a showcase, not a form: on a touch screen, keep the device's
     keyboard down. Off by default — a real field wants its
     keyboard — and the bench turns it on for its feed */
  showcase?: boolean;
  width?: number;
  fullWidth?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  autoFocus?: boolean;
  /* ── adornments ─────────────────────────────────────────
     icon sits before the text and the resting label moves past
     it; prefix is fixed text glued to the value ("/inscricao/"),
     so the label stays lifted — a placeholder can't share the
     line with it; suffix is fixed text after the value (".pdf");
     trailing is any element on the right edge (a button). */
  icon?: React.ReactNode;
  prefix?: string;
  suffix?: string;
  trailing?: React.ReactNode;
  error?: boolean;
  errorKey?: number;
  className?: string;
}

export function LabelInput({
  field = "Email",
  label: labelProp,
  type: typeProp,
  corner = 20,
  showcase = false,
  width,
  fullWidth = false,
  value: valueProp,
  onChange,
  name,
  required,
  disabled,
  autoComplete = "off",
  minLength,
  maxLength,
  inputMode: inputModeProp,
  onKeyDown,
  autoFocus,
  icon,
  prefix,
  suffix,
  trailing,
  error = false,
  errorKey = 0,
  className,
}: LabelInputProps = {}) {
  const r = clamp(corner, 0, H / 2);
  const secret = field === "Password";
  const label = labelProp ?? (secret ? "Password" : "Email");
  const id = `lbi-${useId().replace(/:/g, "")}`;

  const [focus, setFocus] = useState(false);
  const [quiet] = useState(() => showcase && typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const [internalValue, setInternalValue] = useState("");
  const isControlled = valueProp !== undefined;
  const value = isControlled ? valueProp : internalValue;
  const [show, setShow] = useState(false);
  const [flip, setFlip] = useState(0);
  const [shake, setShake] = useState(0);
  const prevError = useRef(false);
  const prevErrorKey = useRef(errorKey);
  const input = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState(width ?? DEFAULT_W);

  useLayoutEffect(() => {
    if (!fullWidth || width !== undefined) return;
    const el = boxRef.current;
    if (!el) return;

    const update = () => {
      if (el.offsetWidth > 0) setMeasuredWidth(el.offsetWidth);
    };
    update();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fullWidth, width]);

  const W = width ?? (fullWidth ? measuredWidth : DEFAULT_W);

  /* the notch is the label's own width, so it is measured */
  const lab = useRef<HTMLLabelElement | null>(null);
  const [lw, setLw] = useState(40);
  useLayoutEffect(() => {
    if (lab.current) setLw(lab.current.offsetWidth);
  }, [label]);

  /* a different kind of field starts empty — an email left in
     a password box would be shown in the clear */
  useEffect(() => {
    if (!isControlled) setInternalValue("");
    setShow(false);
  }, [field, isControlled]);

  /* restart the error shake when error turns on or errorKey bumps */
  useEffect(() => {
    if (error && (!prevError.current || prevErrorKey.current !== errorKey)) {
      setShake((s) => s + 1);
    }
    prevError.current = error;
    prevErrorKey.current = errorKey;
  }, [error, errorKey]);

  const up = focus || value.length > 0 || !!prefix;

  /* the adornments are measured, like the label, so the text
     starts and stops exactly where they leave room */
  const preRef = useRef<HTMLSpanElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [pw, setPw] = useState(0);
  const [ew, setEw] = useState(0);
  useLayoutEffect(() => {
    const p = preRef.current ? preRef.current.offsetWidth : 0;
    const e = endRef.current ? endRef.current.offsetWidth : 0;
    setPw((v) => (v === p ? v : p));
    setEw((v) => (v === e ? v : e));
  });

  /* ── where the label sits, and the gap it leaves ─────────
     Never inside the corner's curve: the notch has to open on
     the straight part of the top edge, so a rounder field
     starts its label further in. */
  const lx = Math.max(14, r + 4);
  const x0 = Math.max(r * 0.6, lx - 5);
  const x1 = Math.min(W - Math.max(r, 8), lx + lw * S + 5);
  /* the icon takes 16px and a gap; the text starts after it and
     after any prefix, and the resting label starts with the text */
  const iconSpace = icon ? 24 : 0;
  const textX = lx + iconSpace + pw;
  const restShift = iconSpace;
  const padRight = secret ? 48 : ew > 0 ? ew + 16 : lx;
  const a = r - IN;
  const R = W - IN;
  const B = H - IN;
  const mid = W / 2;
  /* the gap, as two halves from its middle to each side */
  const nm = (x0 + x1) / 2;
  const gapL = `M${nm},${IN} L${x0},${IN}`;
  const gapR = `M${nm},${IN} L${x1},${IN}`;
  /* right: from the notch, clockwise, to the bottom middle */
  const right = r > 0
    ? `M${x1},${IN} L${W - r},${IN} A${a},${a} 0 0 1 ${R},${r} L${R},${H - r} A${a},${a} 0 0 1 ${W - r},${B} L${mid},${B}`
    : `M${x1},${IN} L${R},${IN} L${R},${B} L${mid},${B}`;
  /* left: from the notch, the other way round, to the same point */
  const left = r > 0
    ? `M${x0},${IN} L${r},${IN} A${a},${a} 0 0 0 ${IN},${r} L${IN},${H - r} A${a},${a} 0 0 0 ${r},${B} L${mid},${B}`
    : `M${x0},${IN} L${IN},${IN} L${IN},${B} L${mid},${B}`;

  const reveal = () => {
    setShow((s) => !s);
    setFlip((f) => f + 1);
  };

  return (
    <div
      className={className ? `lbi ${className}` : "lbi"}
      data-up={up}
      data-focus={focus}
      data-filled={value.length > 0}
      data-full={fullWidth || undefined}
      data-error={error || undefined}
      data-shake={error && shake > 0 ? shake % 2 : undefined}
    >
      <div
        ref={boxRef}
        className="lbi-box"
        style={{
          width: fullWidth && width === undefined ? "100%" : W,
          height: H,
          borderRadius: r,
          "--lbi-x": `${lx}px`,
          "--lbi-shift": `${restShift}px`,
          "--lbi-end": `${padRight}px`,
        } as React.CSSProperties}
      >
        <svg className="lbi-ring" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <path d={right} />
          <path d={left} />
          <path className="lbi-gap" d={gapL} pathLength={1} />
          <path className="lbi-gap" d={gapR} pathLength={1} />
        </svg>

        <label className="lbi-label" htmlFor={id} ref={lab}>
          {[...label].map((ch, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}>{ch}</span>
          ))}
        </label>

        {icon && (
          <span className="lbi-icon" aria-hidden="true">
            {icon}
          </span>
        )}

        {prefix && (
          <span
            className="lbi-affix lbi-prefix"
            ref={preRef}
            style={{ left: lx + iconSpace }}
            aria-hidden="true"
          >
            {prefix}
          </span>
        )}
        <input
          ref={input}
          id={id}
          className="lbi-field"
          data-flip={flip % 2}
          /* ── no autofill, when it is only being shown ───────
             An email or password box is an invitation: the browser
             drops its saved addresses under it, a password manager
             pins its badge in it, the phone offers a contact. On
             the bench it is a preview, not a form, so it is a plain
             text field — a hidden password masked by the font
             rather than by the type — named so Safari takes it for
             a search, and marked off for the managers that read
             their own attribute. A real use keeps the real types. */
          type={showcase ? "text" : secret && !show ? "password" : secret ? "text" : (typeProp ?? (field === "Email" ? "email" : "text"))}
          name={showcase ? "search-preview" : name}
          data-1p-ignore={showcase || undefined}
          data-lpignore={showcase ? "true" : undefined}
          data-bwignore={showcase || undefined}
          data-form-type={showcase ? "other" : undefined}
          autoCorrect="off"
          autoCapitalize="off"
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            if (!isControlled) setInternalValue(next);
            onChange?.(next);
          }}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          autoComplete={showcase ? "off" : autoComplete}
          spellCheck={false}
          required={required}
          disabled={disabled}
          minLength={minLength}
          maxLength={maxLength}
          aria-invalid={error || undefined}
          /* ── no keyboard, when it is only being shown ─────
             In a feed you are scrolling on a phone, a tap that
             lands on the field threw the keyboard up over the
             page. inputMode "none" keeps everything the block is
             about — the focus, the label lifting, the gap
             opening — and only tells the device not to raise its
             keyboard. A mouse and a hardware keyboard are
             untouched, and so is any real use of this field. */
          inputMode={quiet ? "none" : inputModeProp}
          style={{
            paddingLeft: textX,
            paddingRight: padRight,
            ...(showcase && secret && !show ? { WebkitTextSecurity: "disc" } : {}),
          } as React.CSSProperties}
        />

        {!secret && (suffix || trailing) && (
          <div className="lbi-end" ref={endRef}>
            {suffix && (
              <span className="lbi-affix" aria-hidden="true">
                {suffix}
              </span>
            )}
            {trailing}
          </div>
        )}

        {secret && (
          <button
            className="lbi-eye"
            type="button"
            data-show={show}
            /* keep focus in the field: the eye is a toggle on
               what you are typing, not somewhere to go */
            onPointerDown={(e) => e.preventDefault()}
            onClick={reveal}
            aria-label={show ? "Hide password" : "Show password"}
          >
            <Eye size={16} strokeWidth={2} aria-hidden="true" />
            <EyeOff size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
