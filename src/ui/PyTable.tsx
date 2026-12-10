import { useMemo, useState } from "react";
import { FINAL_GROUPS, INITIALS, TONES, spell } from "../logic/spell";

export function PyTable({
  ch,
  onFill,
  onClear,
}: {
  ch: string;
  onFill: (py: string) => void;
  onClear: () => void;
}) {
  const [initial, setInitial] = useState("");
  const [final, setFinal] = useState("");
  const [tone, setTone] = useState<number | null>(null);
  const py = useMemo(() => (final && tone !== null ? spell(initial, final, tone) : ""), [initial, final, tone]);

  return (
    <div className="py-table">
      <p className="kicker">拼音表</p>
      <p className="py-ask">
        给「<b>{ch}</b>」选音
        <span className="py-preview">{py || "·"}</span>
      </p>
      <p className="quiet">声母</p>
      <div className="py-keys" role="group" aria-label="声母">
        <button type="button" className={initial === "" ? "py-key on" : "py-key"} onClick={() => setInitial("")}>
          无
        </button>
        {INITIALS.map((item) => (
          <button key={item} type="button" className={initial === item ? "py-key on" : "py-key"} onClick={() => setInitial(item)}>
            {item}
          </button>
        ))}
      </div>
      {FINAL_GROUPS.map((group) => (
        <div key={group.name}>
          <p className="quiet">{group.name}</p>
          <div className="py-keys" role="group" aria-label={group.name}>
            {group.items.map((item) => (
              <button key={item} type="button" className={final === item ? "py-key on" : "py-key"} onClick={() => setFinal(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="quiet">声调</p>
      <div className="py-keys" role="group" aria-label="声调">
        {TONES.map((item) => (
          <button key={item.id} type="button" className={tone === item.id ? "py-key tone on" : "py-key tone"} onClick={() => setTone(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" className="btn btn-primary" disabled={!py} onClick={() => onFill(py)}>
          填上
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setInitial("");
            setFinal("");
            setTone(null);
            onClear();
          }}
        >
          擦掉
        </button>
      </div>
    </div>
  );
}
