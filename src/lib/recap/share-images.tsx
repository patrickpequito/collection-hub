import type { CSSProperties, ReactNode } from "react";
import type { SharePayload } from "@/lib/recap/share-payload";
import type { RecapFavorite, RecapMoment } from "@/lib/recap/types";

/**
 * Recap share images (next/og), following the approved sketches: story 9:16 (1080 × 1920) and
 * post 4:5 (1080 × 1350), each as one summary image or a set of four. Satori only lays out flex
 * boxes, so every grid here is a row of fixed-width cells.
 */

export const GOLD = "#e3c15a";
const VOID = "#0b0d10";
const BONE = "#e9e7e2";
const ASH = "#8b9099";
const SOFT = "#c7cad0";
const DISPLAY = "Barlow Semi Condensed";
const B = "https://www.bungie.net";
const MODE = `${B}/common/destiny2_content/icons/DestinyActivityModeDefinition_`;
const MOMENT_ICONS: Record<string, string> = {
  raid: `${MODE}bfe80e3dafe6686a9dc42df0606bdc9b.png`,
  dungeon: `${MODE}f20ebb76bee675ca429e470cec58cc7b.png`,
  trials: `${MODE}e35792b49b249ca5dcdb1e7657ca42b6.png`,
  crucible: `${MODE}fb3e9149c43f7a2e8f8b66cbea7845fe.png`,
  gambit: `${MODE}96f7e9009d4f26e30cfd60564021925e.png`,
  ops: `${MODE}38e26baf417d26bb3548d97bf4872b54.png`,
  lostsector: `${MODE}7d11acd7d5a3daebc0a0c906452932d6.png`,
  explore: `${MODE}0aa1d7b0e0ac2c6820036b6b3dde3e5b.png`,
  social: `${MODE}f6de6d95f600f199c9a674c73cbefbcc.png`,
};
const CLOCK = MOMENT_ICONS.social;
const SWORD = MOMENT_ICONS.crucible;
const FAVORITE_LABELS: Record<RecapFavorite["kind"], string> = {
  raid: "Raid",
  dungeon: "Dungeon",
  exoticmission: "Exotic mission",
  crucible: "Crucible",
  ops: "Fireteam Ops",
  destination: "Destination",
};
const CLASS_NAMES: Record<number, string> = { 0: "Titan", 1: "Hunter", 2: "Warlock" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const STAT_ICONS: Record<string, string> = {
  kills: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  deaths:
    '<path d="M12 3a8 8 0 0 0-8 8c0 3 1.6 5 3.5 6v3.5h9V17c1.9-1 3.5-3 3.5-6a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.7"/><circle cx="15" cy="11" r="1.7"/>',
  precision: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="#e3c15a"/>',
  revives: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M12 8v8M8 12h8"/>',
  activity:
    '<path d="M12 2.5c1.6 3.6 6 5.2 6 10.5a6 6 0 0 1-12 0c0-2.9 1.7-4.4 2.3-6.8 1.6 1.2 2.6 2.8 3.2 4.3.6-2.6.3-5.6.5-8z"/>',
  day: '<rect x="3.5" y="5" width="17" height="15.5" rx="1"/><path d="M3.5 10h17M8 2.5v5M16 2.5v5"/>',
};

const fmt = (value: number) => value.toLocaleString("en-US");
const short = (value: number) => (value >= 100_000 ? `${Math.round(value / 1000)}K` : fmt(value));
const img = (path: string) => (path.startsWith("http") || path.startsWith("data:") ? path : `${B}${path}`);
const hours = (seconds: number) => Math.round(seconds / 3600);
const pad2 = (n: number) => String(n).padStart(2, "0");

export type ShareArt = { hero: string; logo: string };

// ---------------------------------------------------------------- primitives

const label = (size: number, color = ASH): CSSProperties => ({
  fontFamily: DISPLAY,
  fontWeight: 600,
  fontSize: size,
  letterSpacing: size * 0.18,
  textTransform: "uppercase",
  color,
  lineHeight: 1.1,
});
const display = (size: number, color = BONE, spacing = 0.06): CSSProperties => ({
  fontFamily: DISPLAY,
  fontWeight: 600,
  fontSize: size,
  letterSpacing: size * spacing,
  textTransform: "uppercase",
  color,
  lineHeight: 1.1,
});
const num = (size: number, color = "#fff"): CSSProperties => ({
  fontFamily: DISPLAY,
  fontWeight: 600,
  fontSize: size,
  color,
  lineHeight: 0.9,
});

function Frame({ children, gold = false, style }: { children?: ReactNode; gold?: boolean; style?: CSSProperties }) {
  const tick = gold ? GOLD : "rgba(255,255,255,0.7)";
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        border: `1px solid ${gold ? "rgba(227,193,90,0.45)" : "rgba(255,255,255,0.12)"}`,
        background: "rgba(255,255,255,0.025)",
        ...style,
      }}
    >
      {children}
      <div style={{ position: "absolute", left: -1, top: -1, width: 16, height: 16, borderLeft: `3px solid ${tick}`, borderTop: `3px solid ${tick}` }} />
      <div style={{ position: "absolute", right: -1, bottom: -1, width: 16, height: 16, borderRight: `3px solid ${tick}`, borderBottom: `3px solid ${tick}` }} />
    </div>
  );
}

function Diamond({ size, filled = false, color = GOLD }: { size: number; filled?: boolean; color?: string }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        transform: "rotate(45deg)",
        ...(filled ? { background: color } : { border: `2px solid ${color}` }),
      }}
    />
  );
}

function Heading({ text, size = 26 }: { text: string; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <Diamond size={14} />
      <div style={{ ...label(size, GOLD), letterSpacing: size * 0.24 }}>{text}</div>
      <div style={{ flex: 1, height: 1, backgroundImage: "linear-gradient(90deg, rgba(255,255,255,0.25), rgba(255,255,255,0))" }} />
    </div>
  );
}

function Bar({ value, height = 10, muted = false, width }: { value: number; height?: number; muted?: boolean; width?: number | string }) {
  return (
    <div style={{ display: "flex", height, background: "rgba(255,255,255,0.08)", ...(width ? { width } : { flex: 1 }) }}>
      <div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: "100%", background: muted ? ASH : GOLD }} />
    </div>
  );
}

function StatIcon({ name, size }: { name: string; size: number }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${STAT_ICONS[name]}</svg>`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} width={size} height={size} alt="" />;
}

function Year({ year, size }: { year: number; size: number }) {
  return (
    <div
      style={{
        ...num(size),
        display: "flex",
        backgroundImage: `linear-gradient(180deg, #ffffff 35%, ${GOLD} 100%)`,
        backgroundClip: "text",
        color: "transparent",
      }}
    >
      {String(year)}
    </div>
  );
}

function Player({ payload, size = 46 }: { payload: SharePayload; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.48 }}>
      <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: size, color: "#fff" }}>{payload.player.name}</div>
      {payload.player.guardianRank ? (
        <div style={{ ...label(size * 0.52, GOLD) }}>{`Guardian Rank ${payload.player.guardianRank}`}</div>
      ) : null}
    </div>
  );
}

function TopBar({ top }: { top: number }) {
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top, display: "flex", alignItems: "center", gap: 14 }}>
      <svg width="34" height="38" viewBox="0 0 34 38" fill="none" stroke={BONE} strokeWidth="2">
        <path d="M17 2 31 10v18L17 36 3 28V10z" />
        <circle cx="17" cy="19" r="6" />
      </svg>
      <div style={{ ...label(24, BONE), letterSpacing: 24 * 0.32 }}>Collection HUB</div>
    </div>
  );
}

function YearTag({ top, year }: { top: number; year: number }) {
  return (
    <div style={{ position: "absolute", right: 60, top: top + 6, display: "flex", ...label(24, GOLD), letterSpacing: 24 * 0.2 }}>{`${year} Recap`}</div>
  );
}

function Footer({ bottom, pad, index, total }: { bottom: number; pad: number; index?: number; total?: number }) {
  const pager = index !== undefined && total !== undefined;
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        bottom,
        display: "flex",
        justifyContent: pager ? "space-between" : "center",
        alignItems: "center",
        borderTop: "1px solid rgba(255,255,255,0.14)",
        paddingTop: pad,
      }}
    >
      <div style={{ display: "flex", gap: 10, ...label(24, ASH), letterSpacing: 24 * 0.16 }}>
        <div>Make yours at</div>
        <div style={{ color: GOLD }}>d2collector.site/recap</div>
      </div>
      {pager ? (
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {Array.from({ length: total }, (_, i) => (
            <Diamond key={i} size={13} filled={i === index} color={i === index ? GOLD : "rgba(255,255,255,0.35)"} />
          ))}
          <div style={{ ...label(24, ASH), letterSpacing: 24 * 0.16, marginLeft: 10 }}>{`${pad2(index + 1)} / ${pad2(total)}`}</div>
          {index < total - 1 ? <div style={{ ...display(28, GOLD, 0) }}>→</div> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Hero crop with the dark fade into the page, plus the DESTINY 2 wordmark on the sphere. */
function Hero({ art, height, fade, wordmark }: { art: string; height: number; fade: number; wordmark: { top: number; size: number } }) {
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height, display: "flex" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art} width={1080} height={height} alt="" />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: fade,
            backgroundImage: `linear-gradient(0deg, ${VOID} 30%, rgba(11,13,16,0.55) 70%, rgba(11,13,16,0))`,
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 0, top: wordmark.top, width: 1080, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            ...display(wordmark.size, "#fff", 0.42),
            whiteSpace: "nowrap",
            paddingLeft: wordmark.size * 0.42,
            textShadow: "0 2px 14px rgba(0,0,0,0.6)",
          }}
        >
          Destiny 2
        </div>
      </div>
    </>
  );
}

function Group({ title, icon, accent, stats, size }: { title: string; icon: string; accent: string; stats: [string, string][]; size: number }) {
  return (
    <Frame style={{ flex: 1, padding: `${size * 0.3}px 6px ${size * 0.34}px 0`, borderLeft: `4px solid ${accent}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: `0 22px ${size * 0.22}px` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon} width={size * 0.34} height={size * 0.34} style={{ opacity: 0.8 }} alt="" />
        <div style={{ ...label(size * 0.28, accent), letterSpacing: size * 0.28 * 0.22 }}>{title}</div>
      </div>
      <div style={{ display: "flex" }}>
        {stats.map(([value, name], i) => (
          <div
            key={name}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              padding: "4px 22px",
              borderLeft: i === 0 ? "none" : "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div style={num(size)}>{value}</div>
            <div style={{ ...label(size * 0.25), marginTop: 10 }}>{name}</div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function FavoriteTile({ favorite, width, height, small }: { favorite: RecapFavorite; width: number; height: number; small: boolean }) {
  return (
    <Frame style={{ width, height, overflow: "hidden" }}>
      {favorite.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img(favorite.image)} width={width} height={height} style={{ position: "absolute", left: 0, top: 0, objectFit: "cover" }} alt="" />
      ) : null}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "linear-gradient(0deg, rgba(11,13,16,0.9) 0%, rgba(11,13,16,0.45) 32%, rgba(11,13,16,0) 62%)",
        }}
      />
      <div style={{ position: "absolute", left: 18, right: 18, bottom: 16, display: "flex", flexDirection: "column" }}>
        <div style={label(small ? 14 : 17, GOLD)}>{FAVORITE_LABELS[favorite.kind]}</div>
        <div style={{ ...display(small ? 24 : 34, "#fff", 0.03), marginTop: 4, lineHeight: 1.05 }}>{favorite.name}</div>
        <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: small ? 16 : 22, color: SOFT, marginTop: 4 }}>
          {`${fmt(favorite.value)} ${favorite.unit}`}
        </div>
      </div>
    </Frame>
  );
}

/** Moment as a row: icon, big stat, title and detail. */
function MomentRow({ moment, compact }: { moment: RecapMoment; compact: boolean }) {
  const gold = moment.tier === "gold";
  const color = gold ? GOLD : BONE;
  const box = compact ? 64 : 84;
  return (
    <Frame gold={gold} style={{ flexDirection: "row", alignItems: "center", gap: 22, padding: compact ? "16px 20px" : "32px 26px" }}>
      <div
        style={{
          width: box,
          height: box,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `1.5px solid ${gold ? GOLD : "rgba(255,255,255,0.25)"}`,
          background: gold ? "rgba(227,193,90,0.12)" : "rgba(255,255,255,0.04)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MOMENT_ICONS[moment.icon] ?? MOMENT_ICONS.social} width={box * 0.64} height={box * 0.64} alt="" />
      </div>
      <div style={{ ...num(compact ? 52 : 66, color), width: compact ? 130 : 150 }}>{moment.stat}</div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={display(compact ? 22 : 28, color, 0.05)}>{moment.title}</div>
        <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: compact ? 19 : 22, color: SOFT, marginTop: 5 }}>{moment.detail}</div>
      </div>
    </Frame>
  );
}

/** Moment as a column card (three side by side on the single images). */
function MomentColumn({ moment, width, size }: { moment: RecapMoment; width: number; size: number }) {
  const box = size;
  return (
    <Frame gold style={{ width, padding: `${size * 0.34}px ${size * 0.31}px`, gap: size * 0.22 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            width: box,
            height: box,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `1.5px solid ${GOLD}`,
            background: "rgba(227,193,90,0.12)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MOMENT_ICONS[moment.icon] ?? MOMENT_ICONS.social} width={box * 0.62} height={box * 0.62} alt="" />
        </div>
        <div style={num(size, GOLD)}>{moment.stat}</div>
      </div>
      <div style={{ ...display(size * 0.36, GOLD, 0.04) }}>{moment.title}</div>
      <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: size * 0.3, color: SOFT, lineHeight: 1.3 }}>{moment.detail}</div>
    </Frame>
  );
}

function SealsRow({ payload, icon, count }: { payload: SharePayload; icon: number; count: number }) {
  const done = payload.seals.filter((seal) => seal.complete).length;
  return (
    <Frame style={{ flexDirection: "row", alignItems: "center", padding: `16px 26px` }}>
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", paddingRight: 18 }}>
        {payload.seals.map((seal) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={seal.name}
            src={img(seal.iconPath)}
            width={icon}
            height={icon}
            style={seal.complete ? {} : { opacity: 0.45 }}
            alt=""
          />
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
        <div style={num(count, GOLD)}>{`${done} / ${payload.seals.length}`}</div>
        <div style={{ ...label(count * 0.34), marginTop: 4 }}>seals of the year</div>
      </div>
    </Frame>
  );
}

function SealsGrid({ payload, icon, columns, name, gap }: { payload: SharePayload; icon: number; columns: number; name: number; gap: number }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", rowGap: gap }}>
      {payload.seals.map((seal) => (
        <div key={seal.name} style={{ width: `${100 / columns}%`, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img(seal.iconPath)} width={icon} height={icon} style={seal.complete ? {} : { opacity: 0.5 }} alt="" />
          <div style={display(name, seal.complete ? GOLD : SOFT, 0.08)}>{seal.name}</div>
          <Bar value={seal.total ? seal.completed / seal.total : 0} height={7} muted={!seal.complete} width={icon * 0.9} />
          <div style={label(name * 0.75)}>{seal.complete ? "Completed" : `${seal.completed} / ${seal.total}`}</div>
        </div>
      ))}
    </div>
  );
}

function HoursBars({ payload, labelSize, numSize, rowGap, labelWidth }: { payload: SharePayload; labelSize: number; numSize: number; rowGap: number; labelWidth: number }) {
  const most = payload.hoursByKind[0]?.hours ?? 1;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {payload.hoursByKind.map((entry) => (
        <div key={entry.label} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: rowGap }}>
          <div style={{ ...display(labelSize, BONE, 0.08), width: labelWidth }}>{entry.label}</div>
          <Bar value={entry.hours / most} height={labelSize * 0.55} />
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "flex-end", width: numSize * 2.8 }}>
            <div style={num(numSize)}>{fmt(entry.hours)}</div>
            <div style={{ ...num(numSize * 0.52, ASH), marginLeft: 6 }}>h</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function MonthBars({ payload, height, letter }: { payload: SharePayload; height: number; letter: number }) {
  const max = Math.max(...payload.time.monthHours, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
      {payload.time.monthHours.map((value, month) => (
        <div key={month} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "flex-end", width: "100%", height }}>
            <div
              style={{
                width: "100%",
                height: Math.max(4, (value / max) * height),
                background: month === payload.time.busiestMonth ? GOLD : "rgba(255,255,255,0.16)",
              }}
            />
          </div>
          <div style={label(letter)}>{MONTHS[month][0]}</div>
        </div>
      ))}
    </div>
  );
}

function ClassBars({ payload, nameSize, width }: { payload: SharePayload; nameSize: number; width: number }) {
  const rows = Object.entries(payload.time.classShare)
    .map(([type, share]) => ({ name: CLASS_NAMES[Number(type)] ?? "Guardian", share }))
    .sort((a, b) => b.share - a.share);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {rows.map((row) => (
        <div key={row.name} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
          <div style={{ ...display(nameSize, BONE, 0.1), width }}>{row.name}</div>
          <Bar value={row.share} height={nameSize * 0.45} />
          <div style={{ ...num(nameSize * 1.4), width: nameSize * 3.2, display: "flex", justifyContent: "flex-end" }}>{`${Math.round(row.share * 100)}%`}</div>
        </div>
      ))}
    </div>
  );
}

function Collection({ payload, big, small, exoColumns }: { payload: SharePayload; big: number; small: number; exoColumns: number }) {
  const total = payload.collection.releases.reduce((sum, r) => sum + r.total, 0);
  const owned = payload.collection.releases.reduce((sum, r) => sum + r.owned, 0);
  const exotics = payload.collection.exotics;
  const exoSize = Math.floor((380 - (exoColumns - 1) * 8) / exoColumns);
  return (
    <Frame style={{ flexDirection: "row", gap: 30, padding: "26px 28px", marginTop: 20 }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1.15 }}>
        <div style={label(16)}>{"This year's releases"}</div>
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 10 }}>
          <div style={num(big)}>{fmt(owned)}</div>
          <div style={{ ...num(big * 0.42, ASH), marginLeft: 10 }}>{`/ ${fmt(total)}`}</div>
        </div>
        {payload.collection.releases.map((release) => (
          <div key={release.name} style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <div style={display(small, BONE, 0.08)}>{release.name}</div>
              <div style={{ display: "flex", alignItems: "baseline" }}>
                <div style={num(small * 1.27)}>{fmt(release.owned)}</div>
                <div style={{ ...num(small * 0.86, ASH), marginLeft: 6 }}>{`/ ${fmt(release.total)}`}</div>
              </div>
            </div>
            <Bar value={release.total ? release.owned / release.total : 0} width="100%" />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 380 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div style={label(16)}>{"This year's exotics"}</div>
          <div style={label(16)}>{`${exotics.filter((e) => e.owned).length} / ${exotics.length}`}</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
          {exotics.map((exotic, i) => (
            <div key={i} style={{ display: "flex", width: exoSize, height: exoSize, border: `1px solid ${exotic.owned ? GOLD : "rgba(255,255,255,0.18)"}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(exotic.iconPath)} width={exoSize - 2} height={exoSize - 2} style={exotic.owned ? {} : { opacity: 0.4 }} alt="" />
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

function CombatTile({ icon, value, name, note, width, size }: { icon: string; value: string; name: string; note?: string; width: number; size: number }) {
  return (
    <Frame style={{ width, padding: `${size * 0.31}px 28px` }}>
      <div style={{ position: "absolute", right: 26, top: 26, display: "flex" }}>
        <StatIcon name={icon} size={size * 0.48} />
      </div>
      <div style={num(size)}>{value}</div>
      <div style={{ ...display(size * 0.28, BONE, 0.1), marginTop: 16 }}>{name}</div>
      {note ? <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: 22, color: ASH, marginTop: 8 }}>{note}</div> : null}
    </Frame>
  );
}

function WideTile({ icon, value, name, note, size }: { icon: string; value: string; name: string; note: string; size: number }) {
  return (
    <Frame style={{ flexDirection: "row", alignItems: "center", gap: 26, padding: `${size * 0.25}px 28px` }}>
      <StatIcon name={icon} size={size * 0.56} />
      <div style={{ ...num(size), width: size * 2.6 }}>{value}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={display(size * 0.31, BONE, 0.1)}>{name}</div>
        <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: size * 0.25, color: ASH, marginTop: 6 }}>{note}</div>
      </div>
    </Frame>
  );
}

function combatTiles(payload: SharePayload) {
  const c = payload.combat;
  return {
    tiles: [
      ["kills", fmt(c.kills), "Enemies defeated", "Mostly Taken. Sorry, Taken."],
      ["deaths", fmt(c.deaths), "Times you died", "Your Ghost revived you every time."],
      ["precision", fmt(c.precisionKills), "Precision kills", "Right between the eyes."],
      ["revives", fmt(c.revives), "Allies revived", "Nobody gets left behind."],
    ] as const,
    wide: [
      c.mostKillsActivity ? (["activity", fmt(c.mostKillsActivity.kills), "Most kills in one activity", `${c.mostKillsActivity.name} · ${c.mostKillsActivity.date}`] as const) : null,
      c.biggestDay ? (["day", fmt(c.biggestDay.kills), "Biggest day", `Kills in a single day · ${c.biggestDay.date}`] as const) : null,
    ].filter((entry) => entry !== null),
  };
}

function Card({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div style={{ position: "relative", display: "flex", width: 1080, height, background: VOID, color: BONE, fontFamily: "Barlow", overflow: "hidden" }}>
      {children}
    </div>
  );
}

/** Content block between the heading and the footer, centred vertically (set pages 2–4). */
function Body({ top, bottom, title, children, titleSize }: { top: number; bottom: number; title: string; children: ReactNode; titleSize?: number }) {
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top, bottom, display: "flex", flexDirection: "column" }}>
      <Heading text={title} size={titleSize} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingBottom: 30 }}>{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------- story 9:16

export function storySingle(p: SharePayload, art: ShareArt) {
  const favorites = p.favorites.filter((f) => ["raid", "dungeon", "destination"].includes(f.kind)).slice(0, 3);
  const moments = p.moments.slice(0, 3);
  return (
    <Card height={1920}>
      <Hero art={art.hero} height={540} fade={335} wordmark={{ top: 196, size: 40 }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art.logo} width={150} height={139} alt="" />
          <div style={{ width: 2, height: 150, background: "rgba(255,255,255,0.25)" }} />
          <Year year={p.year} size={180} />
        </div>
        <div style={{ display: "flex", marginTop: 14 }}>
          <Player payload={p} />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 20, marginTop: 22 }}>
          <div style={num(140)}>{fmt(hours(p.time.seconds))}</div>
          <div style={{ display: "flex", flexDirection: "column", paddingBottom: 16 }}>
            <div style={{ ...display(48, ASH, 0), lineHeight: 1 }}>hours</div>
            <div style={{ display: "flex", gap: 6, fontFamily: "Barlow", fontWeight: 500, fontSize: 23, color: ASH, marginTop: 6 }}>
              <div>in the Light ·</div>
              <div style={{ color: GOLD }}>{p.time.playStyle}</div>
              <div>player</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 26 }}>
          <Group
            title="Time in the Light"
            icon={CLOCK}
            accent={GOLD}
            size={60}
            stats={[
              [fmt(p.time.daysPlayed), "days played"],
              [fmt(p.time.longestStreak), "day streak"],
              [fmt(p.time.activities), "activities"],
            ]}
          />
          <Group
            title="Combat record"
            icon={SWORD}
            accent={BONE}
            size={60}
            stats={[
              [fmt(p.combat.kills), "kills"],
              [fmt(p.combat.deaths), "deaths"],
              [fmt(p.combat.revives), "revives"],
            ]}
          />
        </div>
        {favorites.length ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", marginTop: 26, marginBottom: 12 }}>
              <Heading text="Favorites" />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              {favorites.map((f) => (
                <FavoriteTile key={f.kind} favorite={f} width={312} height={180} small />
              ))}
            </div>
          </div>
        ) : null}
        {moments.length ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", marginTop: 26, marginBottom: 12 }}>
              <Heading text="Moments of the year" />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              {moments.map((m) => (
                <MomentColumn key={m.id} moment={m} width={312} size={64} />
              ))}
            </div>
          </div>
        ) : null}
        {p.seals.length ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
            <SealsRow payload={p} icon={92} count={44} />
          </div>
        ) : null}
      </div>
      <TopBar top={70} />
      <YearTag top={70} year={p.year} />
      <Footer bottom={64} pad={30} />
    </Card>
  );
}

function storyCover(p: SharePayload, art: ShareArt) {
  const peak = `${pad2(p.time.peakWindow[0])}:00 – ${pad2(p.time.peakWindow[1])}:00`;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, display: "flex" }}>
      <Hero art={art.hero} height={900} fade={558} wordmark={{ top: 430, size: 46 }} />
      <div style={{ position: "absolute", left: 60, width: 960, top: 560, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Diamond size={14} filled />
          <div style={{ ...label(22, GOLD), letterSpacing: 22 * 0.28 }}>Celebrating Destiny · Year in review</div>
        </div>
        <div style={{ display: "flex", marginTop: 12 }}>
          <Year year={p.year} size={200} />
        </div>
        <div style={{ display: "flex", marginTop: 12 }}>
          <Player payload={p} />
        </div>
        <div style={{ display: "flex", marginTop: 72 }}>
          <Heading text="I · Time in the Light" />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 20, marginTop: 44 }}>
          <div style={num(170)}>{fmt(hours(p.time.seconds))}</div>
          <div style={{ display: "flex", flexDirection: "column", paddingBottom: 16 }}>
            <div style={{ ...display(48, ASH, 0), lineHeight: 1 }}>hours</div>
            <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: 23, color: ASH, marginTop: 6 }}>
              {`That's ${fmt(Math.round(hours(p.time.seconds) / 24))} days without leaving the Tower.`}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 44 }}>
          <Group
            title="Time in the Light"
            icon={CLOCK}
            accent={GOLD}
            size={64}
            stats={[
              [fmt(p.time.daysPlayed), "days played"],
              [fmt(p.time.longestStreak), "day streak"],
              [fmt(p.time.activities), "activities"],
            ]}
          />
        </div>
        <div style={{ display: "flex", gap: 20, marginTop: 20 }}>
          <Frame style={{ flex: 1, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={label(15)}>Hours by month</div>
              <div style={label(15, GOLD)}>{`${MONTHS[p.time.busiestMonth].slice(0, 3)} · ${fmt(p.time.monthHours[p.time.busiestMonth])} h`}</div>
            </div>
            <MonthBars payload={p} height={200} letter={16} />
          </Frame>
          <Frame gold style={{ flex: 1, padding: 20 }}>
            <div style={label(15)}>{`Play style · ${peak}`}</div>
            <div style={{ ...num(56, GOLD), marginTop: 14, marginBottom: 30 }}>{p.time.playStyle}</div>
            <ClassBars payload={p} nameSize={20} width={120} />
          </Frame>
        </div>
      </div>
    </div>
  );
}

function storyFavorites(p: SharePayload) {
  return (
    <Body top={190} bottom={190} title="II · Your favorites">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {p.favorites.map((f) => (
          <FavoriteTile key={f.kind} favorite={f} width={473} height={280} small={false} />
        ))}
      </div>
      {p.hoursByKind.length ? (
        <Frame style={{ padding: "30px 30px 34px", marginTop: 20 }}>
          <div style={label(17)}>Where your hours went</div>
          <HoursBars payload={p} labelSize={24} numSize={50} rowGap={26} labelWidth={260} />
        </Frame>
      ) : null}
    </Body>
  );
}

function storyCombat(p: SharePayload) {
  const { tiles, wide } = combatTiles(p);
  return (
    <Body top={190} bottom={190} title="III · Combat record">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        {tiles.map(([icon, value, name, note]) => (
          <CombatTile key={name} icon={icon} value={value} name={name} note={note} width={470} size={96} />
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 20 }}>
        {wide.map(([icon, value, name, note]) => (
          <WideTile key={name} icon={icon} value={value} name={name} note={note} size={96} />
        ))}
      </div>
      <div style={{ display: "flex", marginTop: 56 }}>
        <Heading text="IV · Your collection" />
      </div>
      <Collection payload={p} big={80} small={22} exoColumns={3} />
    </Body>
  );
}

function storyMoments(p: SharePayload) {
  return (
    <Body top={190} bottom={190} title="V · Moments of the year">
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {p.moments.map((m) => (
          <MomentRow key={m.id} moment={m} compact={false} />
        ))}
      </div>
      {p.seals.length ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", marginTop: 56 }}>
            <Heading text="VI · Seals of the year" />
          </div>
          <Frame style={{ padding: "26px 14px", marginTop: 20 }}>
            <SealsGrid payload={p} icon={136} columns={6} name={18} gap={20} />
          </Frame>
        </div>
      ) : null}
    </Body>
  );
}

export function storySet(p: SharePayload, art: ShareArt, page: number) {
  const pages = [() => storyCover(p, art), () => storyFavorites(p), () => storyCombat(p), () => storyMoments(p)];
  return (
    <Card height={1920}>
      {pages[page]()}
      <TopBar top={70} />
      <YearTag top={70} year={p.year} />
      <Footer bottom={64} pad={30} index={page} total={4} />
    </Card>
  );
}

// ---------------------------------------------------------------- post 4:5

export function postSingle(p: SharePayload, art: ShareArt) {
  const favorites = p.favorites.filter((f) => ["raid", "dungeon", "destination"].includes(f.kind)).slice(0, 3);
  const moments = p.moments.slice(0, 3);
  return (
    <Card height={1350}>
      <Hero art={art.hero} height={400} fade={248} wordmark={{ top: 128, size: 34 }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 212, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art.logo} width={120} height={111} alt="" />
          <div style={{ width: 2, height: 120, background: "rgba(255,255,255,0.25)" }} />
          <Year year={p.year} size={150} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", marginLeft: "auto" }}>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <div style={num(96)}>{fmt(hours(p.time.seconds))}</div>
              <div style={{ ...num(34, ASH), marginLeft: 8 }}>h</div>
            </div>
            <div style={{ ...label(18, GOLD), letterSpacing: 18 * 0.2 }}>{`${p.time.playStyle} player`}</div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 12 }}>
          <Player payload={p} size={38} />
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
          <Group
            title="Time"
            icon={CLOCK}
            accent={GOLD}
            size={50}
            stats={[
              [fmt(p.time.daysPlayed), "days"],
              [fmt(p.time.longestStreak), "streak"],
              [fmt(p.time.activities), "activities"],
            ]}
          />
          <Group
            title="Combat"
            icon={SWORD}
            accent={BONE}
            size={50}
            stats={[
              [short(p.combat.kills), "kills"],
              [fmt(p.combat.deaths), "deaths"],
              [fmt(p.combat.revives), "revives"],
            ]}
          />
        </div>
        {favorites.length ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", marginTop: 26, marginBottom: 12 }}>
              <Heading text="Favorites" />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              {favorites.map((f) => (
                <FavoriteTile key={f.kind} favorite={f} width={312} height={160} small />
              ))}
            </div>
          </div>
        ) : null}
        {moments.length ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", marginTop: 26, marginBottom: 12 }}>
              <Heading text="Moments of the year" />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              {moments.map((m) => (
                <MomentColumn key={m.id} moment={m} width={312} size={54} />
              ))}
            </div>
          </div>
        ) : null}
        {p.seals.length ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
            <SealsRow payload={p} icon={84} count={40} />
          </div>
        ) : null}
      </div>
      <TopBar top={50} />
      <YearTag top={50} year={p.year} />
      <Footer bottom={46} pad={24} />
    </Card>
  );
}

function postCover(p: SharePayload, art: ShareArt) {
  const peak = `${pad2(p.time.peakWindow[0])}:00 – ${pad2(p.time.peakWindow[1])}:00`;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1350, display: "flex" }}>
      <Hero art={art.hero} height={620} fade={384} wordmark={{ top: 352, size: 36 }} />
      <div style={{ position: "absolute", left: 60, width: 960, top: 420, display: "flex", flexDirection: "column" }}>
        <Year year={p.year} size={150} />
        <div style={{ display: "flex", marginTop: 10 }}>
          <Player payload={p} size={38} />
        </div>
        <div style={{ display: "flex", marginTop: 30 }}>
          <Heading text="I · Time in the Light" />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18, marginTop: 18 }}>
          <div style={num(110)}>{fmt(hours(p.time.seconds))}</div>
          <div style={{ display: "flex", flexDirection: "column", paddingBottom: 12 }}>
            <div style={{ ...display(40, ASH, 0), lineHeight: 1 }}>hours</div>
            <div style={{ fontFamily: "Barlow", fontWeight: 500, fontSize: 20, color: ASH, marginTop: 5 }}>
              {`That's ${fmt(Math.round(hours(p.time.seconds) / 24))} days without leaving the Tower.`}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 22 }}>
          <Group
            title="Time in the Light"
            icon={CLOCK}
            accent={GOLD}
            size={54}
            stats={[
              [fmt(p.time.daysPlayed), "days played"],
              [fmt(p.time.longestStreak), "day streak"],
              [fmt(p.time.activities), "activities"],
            ]}
          />
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 16 }}>
          <Frame style={{ flex: 1, padding: "16px 18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={label(14)}>Hours by month</div>
              <div style={label(14, GOLD)}>{`${MONTHS[p.time.busiestMonth].slice(0, 3)} · ${fmt(p.time.monthHours[p.time.busiestMonth])} h`}</div>
            </div>
            <MonthBars payload={p} height={90} letter={14} />
          </Frame>
          <Frame gold style={{ flex: 1, padding: "16px 18px" }}>
            <div style={label(14)}>{`Play style · ${peak}`}</div>
            <div style={{ ...num(44, GOLD), marginTop: 8, marginBottom: 14 }}>{p.time.playStyle}</div>
            <ClassBars payload={p} nameSize={17} width={100} />
          </Frame>
        </div>
      </div>
    </div>
  );
}

function postFavorites(p: SharePayload) {
  return (
    <Body top={140} bottom={130} title="II · Your favorites">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {p.favorites.map((f) => (
          <FavoriteTile key={f.kind} favorite={f} width={312} height={230} small />
        ))}
      </div>
      {p.hoursByKind.length ? (
        <Frame style={{ padding: "22px 26px 26px", marginTop: 16 }}>
          <div style={label(15)}>Where your hours went</div>
          <HoursBars payload={p} labelSize={20} numSize={36} rowGap={14} labelWidth={230} />
        </Frame>
      ) : null}
    </Body>
  );
}

function postCombat(p: SharePayload) {
  const { tiles, wide } = combatTiles(p);
  return (
    <Body top={140} bottom={130} title="III · Combat record">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {tiles.map(([icon, value, name]) => (
          <CombatTile key={name} icon={icon} value={value} name={name} width={472} size={66} />
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
        {wide.map(([icon, value, name, note]) => (
          <WideTile key={name} icon={icon} value={value} name={name} note={note} size={64} />
        ))}
      </div>
      <div style={{ display: "flex", marginTop: 30 }}>
        <Heading text="IV · Your collection" />
      </div>
      <Collection payload={p} big={60} small={20} exoColumns={5} />
    </Body>
  );
}

function postMoments(p: SharePayload) {
  return (
    <Body top={140} bottom={130} title="V · Moments of the year">
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {p.moments.map((m) => (
          <MomentRow key={m.id} moment={m} compact />
        ))}
      </div>
      {p.seals.length ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", marginTop: 28 }}>
            <Heading text="VI · Seals of the year" />
          </div>
          <Frame style={{ padding: "18px 12px", marginTop: 14 }}>
            <SealsGrid payload={p} icon={96} columns={6} name={15} gap={12} />
          </Frame>
        </div>
      ) : null}
    </Body>
  );
}

export function postSet(p: SharePayload, art: ShareArt, page: number) {
  const pages = [() => postCover(p, art), () => postFavorites(p), () => postCombat(p), () => postMoments(p)];
  return (
    <Card height={1350}>
      {pages[page]()}
      <TopBar top={50} />
      <YearTag top={50} year={p.year} />
      <Footer bottom={46} pad={24} index={page} total={4} />
    </Card>
  );
}
