import type { PixelDraw } from "./PixelDrawing";

export type PixelDrawingSpec = {
  draw: PixelDraw;
  alt: string;
  caption: string;
  frameCount: number;
};

// The insurance drawing (site-alignment copy, section 1): questionnaire
// lines enter on the left, each is checked against an evidence stack, and
// comes out on the right marked either proven (a filled square beside the
// line) or on the fix list (a hollow square). Nothing in the drawing
// suggests approval, a signature, a carrier logo, or a premium number
// going up or down — the two outcomes are proven and on-the-fix-list.

const INK = "#14231c";
const PROVEN = "#17633d";
const FIX = "#8a5a2b";
const FAINT = "#9db1a0";

export const insuranceAlt =
  "Questionnaire lines pass through an evidence check and come out either proven or on the fix list. Illustration, not a live review.";

export const insuranceCaption = "Illustration, not a live review.";

type Line = {
  question: string;
  proven: boolean;
  progress: number;
  speed: number;
};

const QUESTIONS: Array<[string, boolean]> = [
  ["MFA on email", true],
  ["Endpoint detection", true],
  ["Backup restored", false],
  ["Response plan", true],
  ["Training records", false],
  ["Remote access MFA", true],
  ["Admin accounts", false],
];

function seedLines(frame: number): Line[] {
  return QUESTIONS.map(([question, proven], index) => {
    const progress =
      ((frame / 30 + index * 0.55) % (QUESTIONS.length + 2)) - 1;
    return {
      question,
      proven,
      progress,
      speed: 1,
    };
  });
}

export const drawInsurance: PixelDraw = (ctx, frame, width, height) => {
  ctx.clearRect(0, 0, width, height);

  const inX = 24;
  const checkX = width * 0.42;
  const outX = width - 24;
  const top = 28;
  const bottom = height - 28;
  const rows = QUESTIONS.length;
  const rowGap = (bottom - top) / (rows - 1);

  // The evidence stack: a small pile of documents the checks run against.
  const stackX = checkX - 34;
  const stackY = height / 2;
  for (let i = 3; i >= 0; i--) {
    ctx.strokeStyle = i === 0 ? INK : FAINT;
    ctx.lineWidth = 2;
    ctx.strokeRect(stackX - 16 + i * 3, stackY - 22 + i * 4, 32, 44);
    for (let j = 0; j < 3; j++) {
      ctx.strokeStyle = i === 0 ? INK : FAINT;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(stackX - 8 + i * 3, stackY - 12 + i * 4 + j * 8);
      ctx.lineTo(stackX + 8 + i * 3, stackY - 12 + i * 4 + j * 8);
      ctx.stroke();
    }
  }

  // The check itself: a lens ring over the stack, breathing.
  const pulse = 1 + 0.06 * Math.sin(frame / 12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(checkX + 34, stackY, 20 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(checkX + 48, stackY + 14);
  ctx.lineTo(checkX + 58, stackY + 24);
  ctx.stroke();

  const lines = seedLines(frame);
  lines.forEach((line, index) => {
    const y = top + index * rowGap;
    const t = line.progress;
    // Each line travels left to right only while t is in 0..1; before 0 it
    // waits off stage, after 1 it has left with its mark.
    if (t < -0.2 || t > 1.35) return;
    const x = t < 0 ? inX : t > 1 ? outX : inX + (checkX - inX) * t;
    const label = `${line.question}`;

    ctx.font = "13px ui-monospace, monospace";
    ctx.fillStyle = t >= 1 ? (line.proven ? PROVEN : FIX) : INK;
    ctx.textBaseline = "middle";

    if (t < 1) {
      ctx.fillText(label, x + 10, y);
      ctx.strokeStyle = t < 0 ? "transparent" : INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 6, y);
      ctx.stroke();
    } else {
      // Past the check: the line re-forms with its square beside it.
      const outT = Math.min(t - 1, 1);
      const ox = checkX + (outX - checkX) * outT;
      ctx.fillText(label, ox - ctx.measureText(label).width - 26, y);
      if (line.proven) {
        ctx.fillStyle = PROVEN;
        ctx.fillRect(ox - 18, y - 6, 12, 12);
      } else {
        ctx.strokeStyle = FIX;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox - 18, y - 6, 12, 12);
      }
    }

    // While under the lens, the line is drawn as being checked: a dashed
    // segment from the stack to the lens centre.
    if (t >= 0.96 && t <= 1) {
      ctx.strokeStyle = INK;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(checkX + 10, y);
      ctx.lineTo(checkX + 30, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  // Column hints: "questionnaire" in, "evidence" over the stack,
  // "proven / fix list" out. Kept as faint labels, not claims.
  ctx.font = "11px ui-monospace, monospace";
  ctx.fillStyle = FAINT;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("questionnaire", inX, height - 8);
  ctx.fillText("evidence", stackX - 22, height - 8);
  ctx.fillText("proven / fix list", outX - 96, height - 8);
};


export const drawings: Record<string, PixelDrawingSpec> = {
  insurance: {
    draw: drawInsurance,
    alt: insuranceAlt,
    caption: insuranceCaption,
    frameCount: 240,
  },
};
