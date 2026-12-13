import type { ReactNode } from "react";

type TranscriptCue = {
  time: string;
  text: string;
};

type ProductVideoProps = {
  src: string;
  poster: string;
  width: number;
  height: number;
  label: string;
  captions: string;
  description: ReactNode;
  transcript: TranscriptCue[];
};

export function ProductVideo({
  src,
  poster,
  width,
  height,
  label,
  captions,
  description,
  transcript,
}: ProductVideoProps) {
  return (
    <figure className="product-video">
      {/* R-501: with `height: auto` the poster state takes the poster image's
          aspect ratio rather than the media's. Reserve the declared ratio and
          cover-crop the poster so the box matches the video before it loads. */}
      <video
        controls
        preload="metadata"
        playsInline
        poster={poster}
        width={width}
        height={height}
        style={{ aspectRatio: `${width} / ${height}`, objectFit: "cover" }}
        aria-label={label}
      >
        <source src={src} type="video/mp4" />
        <track
          default
          kind="captions"
          src={captions}
          srcLang="en"
          label="English captions"
        />
        Your browser cannot play this video. The transcript below covers the
        recorded steps.
      </video>
      <figcaption>{description}</figcaption>
      <div className="product-transcript">
        <h3>Text transcript</h3>
        <ol>
          {transcript.map((cue) => (
            <li key={cue.time}>
              <span className="product-transcript-time">{cue.time}</span>
              <span>{cue.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
