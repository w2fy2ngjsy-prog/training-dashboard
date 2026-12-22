import { ART, Figure, poseFor } from "../illustrations";
import { usePhoto } from "../lib/photos";

/** Drawing for a routine item, or the user's own photo if they added one. */
export function StretchArt({ id, name, size = "thumb" }: { id: string; name: string; size?: "thumb" | "large" }) {
  const key = ART[id];
  const photo = usePhoto(key);
  return (
    <div className={`illus ${size}`}>
      {photo ? <img src={photo} alt={name} /> : key ? <Figure pose={poseFor(key)} title={name} crop={size === "thumb"} /> : null}
    </div>
  );
}
