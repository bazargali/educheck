import { el } from "../utils/dom.js";

export function BarChart({ data, label = "value", color, height = 200, title }) {
  const wrap = el("div", { class: "card tight" }, []);
  if (title) {
    wrap.appendChild(el("h3", { style: { marginBottom: "10px" } }, [title]));
  }
  const canvas = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  wrap.appendChild(canvas);

  const draw = () => {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(rect.width - 32, 200);
    canvas.style.width = w + "px";
    canvas.style.height = height + "px";
    canvas.width = w * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, height);

    if (!data || !data.length) {
      ctx.fillStyle = "#9aa3c2";
      ctx.font = "14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Нет данных", w / 2, height / 2);
      return;
    }

    const padL = 32, padR = 12, padT = 16, padB = 36;
    const innerW = w - padL - padR;
    const innerH = height - padT - padB;
    const max = Math.max(1, ...data.map((d) => d.count ?? d.value ?? 0));
    const barW = innerW / data.length * 0.66;
    const gap = innerW / data.length;

    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (innerH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillStyle = "#6b7392";
      ctx.font = "11px Inter, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(Math.round(max - (max * i) / 4), padL - 6, y + 3);
    }

    // bars
    data.forEach((d, i) => {
      const v = d.count ?? d.value ?? 0;
      const h = (v / max) * innerH;
      const x = padL + i * gap + (gap - barW) / 2;
      const y = padT + innerH - h;
      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, color || "#6c5ce7");
      grad.addColorStop(1, "#00cec9");
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, barW, h, 6);
      ctx.fill();

      ctx.fillStyle = "#9aa3c2";
      ctx.font = "11px Inter, sans-serif";
      ctx.textAlign = "center";
      const labelText = d.label || d.day || d.group || "";
      ctx.fillText(String(labelText), x + barW / 2, height - padB + 16);

      if (v > 0) {
        ctx.fillStyle = "#f1f3fa";
        ctx.font = "600 11px Inter, sans-serif";
        ctx.fillText(String(v), x + barW / 2, y - 5);
      }
    });

    if (label) {
      ctx.fillStyle = "#6b7392";
      ctx.font = "11px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(label, padL, padT - 4);
    }
  };

  setTimeout(draw, 30);
  window.addEventListener("resize", draw);
  return wrap;
}

export function DonutChart({ value, max = 100, label, color = "#6c5ce7", size = 140 }) {
  const wrap = el("div", { style: { display: "grid", placeItems: "center" } }, []);
  const canvas = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = size + "px";
  canvas.style.height = size + "px";
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const cx = size / 2, cy = size / 2, r = size / 2 - 10;
  const frac = Math.max(0, Math.min(1, max ? value / max : 0));

  ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  if (frac > 0) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "#00cec9");
    ctx.strokeStyle = grad;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#f1f3fa";
  ctx.font = "700 22px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(Math.round(value) + (label === "%" ? "%" : ""), cx, cy + 2);
  if (label && label !== "%") {
    ctx.fillStyle = "#9aa3c2";
    ctx.font = "11px Inter, sans-serif";
    ctx.fillText(label, cx, cy + 22);
  }
  wrap.appendChild(canvas);
  return wrap;
}

function roundRect(ctx, x, y, w, h, r) {
  if (h < r * 2) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
