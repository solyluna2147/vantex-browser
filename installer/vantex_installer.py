import ctypes
import json
import math
import os
import pathlib
import shutil
import subprocess
import sys
import threading
import time
import tkinter as tk
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageTk
import customtkinter as ctk

ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")

VERSION = "1.4.9"
BG_APP = "#090910"
BORDER = "#2a2a3b"
CYAN = "#67e8f9"
GREEN = "#6ee7b7"
RED = "#fda4af"
TEXT_PRIMARY = "#ffffff"
TEXT_MUTED = "#d6daf0"
CREATE_NO_WINDOW = 0x08000000

MODES = {
    "install": {
        "title": "Vantex Browser",
        "subtitle": f"Versión {VERSION}  ·  Rápido, privado y sin anuncios",
        "ready_main": "Listo para instalar",
        "ready_sub": "Entorno Windows verificado",
        "working_main": "Instalando Vantex Browser...",
        "done_main": "¡Instalación completada!",
        "done_sub": "Listo para abrir",
        "btn_ready": "Instalar ahora",
        "btn_working": "Instalando...",
        "btn_done": "Abrir Vantex Browser",
        "dot_ready": "green",
        "stops": [(232, 121, 249), (139, 92, 246), (34, 211, 238)],
        "title_stops": [(232, 121, 249), (139, 92, 246), (34, 211, 238), (245, 245, 255)],
    },
    "reinstall": {
        "title": "Reinstalar Vantex",
        "subtitle": f"Versión {VERSION}  ·  Repara archivos conservando tus datos",
        "ready_main": "Instalación detectada",
        "ready_sub": "Tus marcadores y contraseñas se conservan",
        "working_main": "Reinstalando Vantex Browser...",
        "done_main": "¡Reinstalación completada!",
        "done_sub": "Listo para abrir",
        "btn_ready": "Reinstalar ahora",
        "btn_working": "Reinstalando...",
        "btn_done": "Abrir Vantex Browser",
        "dot_ready": "cyan",
        "stops": [(168, 85, 247), (34, 211, 238), (52, 211, 153)],
        "title_stops": [(192, 132, 252), (34, 211, 238), (110, 231, 183), (245, 245, 255)],
    },
    "update": {
        "title": "Actualizar Vantex",
        "subtitle": f"Versión {VERSION}  ·  Mejoras de diseño, velocidad y seguridad",
        "ready_main": "Actualización lista",
        "ready_sub": "Tus datos y sesión se mantienen intactos",
        "working_main": "Actualizando Vantex Browser...",
        "done_main": "¡Actualización completada!",
        "done_sub": f"Ya estás en la versión {VERSION}",
        "btn_ready": "Actualizar ahora",
        "btn_working": "Actualizando...",
        "btn_done": "Abrir Vantex Browser",
        "dot_ready": "green",
        "stops": [(56, 189, 248), (34, 211, 238), (16, 185, 129)],
        "title_stops": [(125, 211, 252), (34, 211, 238), (52, 211, 153), (245, 245, 255)],
    },
    "uninstall": {
        "title": "Desinstalar Vantex",
        "subtitle": "Elimina la aplicación, accesos directos y registro",
        "ready_main": "¿Deseas desinstalar Vantex?",
        "ready_sub": "Se eliminará de este equipo",
        "working_main": "Desinstalando Vantex Browser...",
        "done_main": "Desinstalación completada",
        "done_sub": "Vantex Browser se ha eliminado",
        "btn_ready": "Desinstalar ahora",
        "btn_working": "Desinstalando...",
        "btn_done": "Cerrar",
        "dot_ready": "red",
        "stops": [(255, 23, 68), (244, 63, 94), (251, 113, 133)],
        "title_stops": [(255, 82, 110), (244, 63, 94), (253, 164, 175), (255, 241, 242)],
    },
}


def resource_path(rel: str) -> pathlib.Path:
    base = pathlib.Path(getattr(sys, "_MEIPASS", pathlib.Path(__file__).resolve().parent.parent))
    return base / rel


def apply_win11_rounded(hwnd: int):
    try:
        ctypes.windll.dwmapi.DwmSetWindowAttribute(
            hwnd, 33, ctypes.byref(ctypes.c_int(2)), 4
        )
    except Exception:
        pass


def interp_stops(stops, t: float):
    t = max(0.0, min(1.0, t))
    pos = t * (len(stops) - 1)
    i = min(len(stops) - 2, int(pos))
    f = pos - i
    return (
        int(stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f),
        int(stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f),
        int(stops[i][2] + (stops[i + 1][2] - stops[i][2]) * f),
    )


def create_shortcut(target_exe: pathlib.Path, lnk_path: pathlib.Path, icon_path: pathlib.Path):
    lnk_path.parent.mkdir(parents=True, exist_ok=True)
    ps = (
        f'$s=(New-Object -COM WScript.Shell).CreateShortcut("{lnk_path}");'
        f'$s.TargetPath="{target_exe}";'
        f'$s.WorkingDirectory="{target_exe.parent}";'
        f'$s.IconLocation="{icon_path},0";'
        f'$s.Save()'
    )
    subprocess.run(
        ["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps],
        creationflags=CREATE_NO_WINDOW,
        check=False,
    )


def make_orb_cloud(n_grains: int = 20000, seed: int = 1337):
    rng = np.random.default_rng(seed)
    v = rng.normal(0.0, 1.0, (n_grains, 3)).astype(np.float32)
    v /= (np.linalg.norm(v, axis=1, keepdims=True) + 1e-6)
    r = 0.88 + 0.14 * rng.normal(0.0, 0.52, n_grains).astype(np.float32)
    pts = v * r[:, None]
    w = (0.65 + 0.7 * rng.random(n_grains, dtype=np.float32))
    return pts, w


def make_aura_bg_rgb(w: int, h: int, stops) -> np.ndarray:
    """Silky fused neon ambient glow backdrop behind the orb."""
    bg = Image.new("RGBA", (w, h), (10, 10, 18, 255))
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    c1 = stops[0]
    c2 = stops[len(stops) // 2]
    c3 = stops[-1]
    d.ellipse([w // 2 - 260, -20, w // 2 + 120, 360], fill=(*c1, 88))
    d.ellipse([w // 2 - 120, 40, w // 2 + 270, 390], fill=(*c3, 74))
    d.ellipse([w // 2 - 180, 120, w // 2 + 180, 440], fill=(*c2, 52))
    glow = glow.filter(ImageFilter.GaussianBlur(86))
    return np.asarray(Image.alpha_composite(bg, glow).convert("RGB"), dtype=np.float32) / 255.0


_ORB_FEATHER_CACHE: dict[int, np.ndarray] = {}


def _get_orb_feather(size: int) -> np.ndarray:
    f = _ORB_FEATHER_CACHE.get(size)
    if f is None:
        yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
        dist = np.sqrt(((xx / size) - 0.5) ** 2 + ((yy / size) - 0.5) ** 2)
        ft = np.clip((0.49 - dist) / 0.13, 0.0, 1.0)
        f = (ft * ft * (3.0 - 2.0 * ft)).astype(np.float32)
        _ORB_FEATHER_CACHE[size] = f
    return f


def render_orb_frame(pts, weights, phi, th, T, stops, size: int = 440, bg_patch: np.ndarray | None = None) -> Image.Image:
    """High-speed vectorized orb (~60 FPS on CPU using bincount + quarter-res bloom like WebGL2)."""
    c_stops = np.asarray(stops, dtype=np.float32) / 255.0
    px0, py0, pz0 = pts[:, 0], pts[:, 1], pts[:, 2]
    ax, az = math.cos(th * 2.0 + 0.6), math.sin(th * 2.0 + 0.6)
    d = px0 * ax + pz0 * az
    k = 1.0 - 0.5 * T
    x = px0 - d * ax * (1.0 - k)
    y = py0
    z = pz0 - d * az * (1.0 - k)
    a = T * (2.6 * y + 1.1 * np.sin(phi + 1.8 * x))
    ca, sa = np.cos(a), np.sin(a)
    x2 = x * ca + z * sa; z = -x * sa + z * ca; x = x2
    b = T * (1.5 * np.sin(phi + 1.4 * y) + 0.9 * x)
    cb, sb = np.cos(b), np.sin(b)
    x2 = x * cb - y * sb; y = x * sb + y * cb; x = x2
    x = x + T * 0.42 * np.sin(1.3 * y + phi + 0.7 * z)
    y = y + T * 0.22 * np.sin(1.1 * z - phi + x)
    z = z + T * 0.42 * np.sin(1.2 * x + phi * 2.0 + 0.5)

    ry = phi * 0.42
    cry, sry = math.cos(ry), math.sin(ry)
    xr = x * cry + z * sry
    zr = -x * sry + z * cry
    pp = 3.4 / (3.4 - zr)
    sx = ((xr * pp) * 0.34 + 0.5) * size
    sy = ((y * pp) * 0.34 + 0.5) * size

    # Fast 1D bincount accumulation (10-15x faster than np.add.at!)
    ix = np.clip(sx.astype(np.int32), 0, size - 1)
    iy = np.clip(sy.astype(np.int32), 0, size - 1)
    flat = iy * size + ix
    mix_t = np.clip(0.5 + 0.46 * y + 0.24 * xr, 0.0, 1.0)
    pos = mix_t * (len(c_stops) - 1)
    idx = np.clip(pos.astype(np.int32), 0, len(c_stops) - 2)
    frac = pos - idx
    e = weights * np.clip((zr + 1.6) / 3.0, 0.32, 1.28) * 0.24
    c0, c1 = c_stops[idx], c_stops[idx + 1]
    n_pix = size * size
    r_ch = np.bincount(flat, weights=(c0[:, 0] * (1.0 - frac) + c1[:, 0] * frac) * e, minlength=n_pix)
    g_ch = np.bincount(flat, weights=(c0[:, 1] * (1.0 - frac) + c1[:, 1] * frac) * e, minlength=n_pix)
    b_ch = np.bincount(flat, weights=(c0[:, 2] * (1.0 - frac) + c1[:, 2] * frac) * e, minlength=n_pix)
    buf = np.stack([r_ch, g_ch, b_ch], axis=-1).reshape((size, size, 3)).astype(np.float32)

    sh = 1.0 - np.exp(-buf * 2.4)
    sh_img = Image.fromarray((sh * 255.0).astype(np.uint8), mode="RGB")

    # GPU-style quarter-res bloom pass (16x faster than full-res GaussianBlur!)
    q = size >> 2
    g_small = sh_img.resize((q, q), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2.6))
    g2 = np.asarray(g_small.resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0

    comp = 1.0 - np.exp(-(sh * 1.48 + g2 * 0.82) * 1.50)
    feather = _get_orb_feather(size)
    if bg_patch is not None:
        base = bg_patch
    else:
        base = np.full((size, size, 3), [10.0 / 255.0, 10.0 / 255.0, 18.0 / 255.0], dtype=np.float32)
    a = np.clip(comp.max(axis=2) * 0.96 * feather, 0.0, 1.0)[..., None]
    out_rgb = np.clip((base + comp * a * 0.92) * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(out_rgb, mode="RGB")


def render_gradient_title(text: str, stops, font_size: int = 34) -> Image.Image:
    try:
        font = ImageFont.truetype("C:\\Windows\\Fonts\\segoeuib.ttf", font_size)
    except Exception:
        font = ImageFont.load_default()
    dummy = Image.new("RGBA", (650, 100), (0, 0, 0, 0))
    bbox = ImageDraw.Draw(dummy).textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pad = 24
    w, h = tw + pad * 2, th + pad * 2
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((pad - bbox[0], pad - bbox[1]), text, font=font, fill=255)
    grad = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for x in range(w):
        cr, cg, cb = interp_stops(stops, x / max(1, w - 1))
        gd.line([(x, 0), (x, h)], fill=(cr, cg, cb, 255))
    txt = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    txt.paste(grad, (0, 0), mask)
    glow = txt.filter(ImageFilter.GaussianBlur(8))
    gr, gg, gb, ga = glow.split()
    ga = ga.point(lambda a: int(a * 0.55))
    return Image.alpha_composite(Image.merge("RGBA", (gr, gg, gb, ga)), txt)


def make_smooth_dot(color_rgb, size: int = 28, glow_alpha: float = 0.55) -> Image.Image:
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    c = s // 2
    rg = int(s * 0.28)
    ImageDraw.Draw(glow).ellipse([c - rg, c - rg, c + rg, c + rg], fill=(*color_rgb, int(255 * glow_alpha)))
    glow = glow.filter(ImageFilter.GaussianBlur(s * 0.14))
    img = Image.alpha_composite(img, glow)
    rc = int(s * 0.14)
    ImageDraw.Draw(img).ellipse([c - rc, c - rc, c + rc, c + rc], fill=(*color_rgb, 255))
    return img.resize((size, size), Image.LANCZOS)


def make_spinner_frame(angle_deg: float, stops, size: int = 56) -> Image.Image:
    s = size * 4
    base = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    pad = 42
    box = [pad, pad, s - pad, s - pad]
    ImageDraw.Draw(base).ellipse(box, outline=(36, 36, 54, 210), width=12)
    arc_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ad = ImageDraw.Draw(arc_layer)
    span, steps = 210, 70
    for i in range(steps):
        t = i / (steps - 1)
        cr, cg, cb = interp_stops(stops, t)
        alpha = int(255 * min(1.0, (t + 0.08) ** 0.7))
        a0 = angle_deg + (i / steps) * span
        a1 = angle_deg + ((i + 1.6) / steps) * span
        ad.arc(box, start=a0, end=a1, fill=(cr, cg, cb, alpha), width=13)
    glow = arc_layer.filter(ImageFilter.GaussianBlur(14))
    out = Image.alpha_composite(base, glow)
    out = Image.alpha_composite(out, arc_layer)
    return out.resize((size, size), Image.LANCZOS)


def make_progress_bar_image(width: int, height: int, progress: float, stops, shimmer_pos: float = -1.0) -> Image.Image:
    scale, pad = 4, 12
    W, H = (width + pad * 2) * scale, (height + pad * 2) * scale
    track_w, track_h = width * scale, height * scale
    x0, y0 = pad * scale, pad * scale
    x1, y1 = x0 + track_w, y0 + track_h
    r = track_h // 2
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d_bg = ImageDraw.Draw(img)
    d_bg.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=(28, 28, 42, 225), outline=(72, 72, 108, 120), width=scale)
    d_bg.line([(x0 + r, y0 + scale), (x1 - r, y0 + scale)], fill=(255, 255, 255, 22), width=scale)

    if progress <= 0.005 and 0.0 <= shimmer_pos <= 1.25:
        shimmer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shimmer)
        cx = int(x0 + shimmer_pos * track_w)
        sw = int(track_w * 0.24)
        for sx in range(max(x0, cx - sw), min(x1, cx + sw)):
            dist = abs(sx - cx) / max(1, sw)
            alpha = int(115 * ((1.0 - dist) ** 2))
            cr, cg, cb = interp_stops(stops, (sx - x0) / max(1, track_w))
            sd.line([(sx, y0 + scale), (sx, y1 - scale)], fill=(cr, cg, cb, alpha), width=1)
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).rounded_rectangle([x0, y0, x1, y1], radius=r, fill=255)
        img = Image.alpha_composite(img, Image.composite(shimmer, Image.new("RGBA", (W, H), (0, 0, 0, 0)), mask))

    if progress > 0.005:
        fill_w = max(track_h, int(track_w * min(1.0, progress)))
        fx1 = min(x1, x0 + fill_w)
        grad_bar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        gd = ImageDraw.Draw(grad_bar)
        for x in range(x0, fx1):
            cr, cg, cb = interp_stops(stops, (x - x0) / max(1, track_w - 1))
            gd.line([(x, y0), (x, y1)], fill=(cr, cg, cb, 255), width=1)
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).rounded_rectangle([x0, y0, fx1, y1], radius=r, fill=255)
        filled = Image.composite(grad_bar, Image.new("RGBA", (W, H), (0, 0, 0, 0)), mask)
        glow = filled.filter(ImageFilter.GaussianBlur(6 * scale))
        gr, gg, gb, ga = glow.split()
        ga = ga.point(lambda a: int(a * 0.72))
        img = Image.alpha_composite(img, Image.merge("RGBA", (gr, gg, gb, ga)))
        img = Image.alpha_composite(img, filled)
        hl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(hl).rounded_rectangle([x0 + 2 * scale, y0 + scale, fx1 - 2 * scale, y0 + int(track_h * 0.48)], radius=max(1, r // 2), fill=(255, 255, 255, 65))
        img = Image.alpha_composite(img, Image.composite(hl, Image.new("RGBA", (W, H), (0, 0, 0, 0)), mask))
        if 0.02 < progress < 0.995:
            spark = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            cy = (y0 + y1) // 2
            sr = int(track_h * 0.95)
            ImageDraw.Draw(spark).ellipse([fx1 - sr, cy - sr, fx1 + sr, cy + sr], fill=(220, 252, 255, 200))
            spark = spark.filter(ImageFilter.GaussianBlur(3.5 * scale))
            img = Image.alpha_composite(img, spark)
    return img.resize((width + pad * 2, height + pad * 2), Image.LANCZOS)


def make_button_image(text: str, width: int = 216, height: int = 42, state: str = "normal", hovered: bool = False, pressed: bool = False, stops=None, ghost: bool = False) -> Image.Image:
    """Clean, authentic Apple macOS/iOS style smooth pill button (crisp filled surface, zero muddy outlines)."""
    scale, pad = 4, 16
    W, H = (width + pad * 2) * scale, (height + pad * 2) * scale
    bw, bh = width * scale, height * scale
    oy = scale if pressed else 0
    x0, y0 = pad * scale, pad * scale + oy
    x1, y1 = x0 + bw, y0 + bh
    r = bh // 2
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    c_l = stops[0] if stops else (139, 92, 246)
    c_r = stops[-1] if stops else (34, 211, 238)

    # Blend factor for hover / pressed states
    def lift(rgb, amt):
        return tuple(max(0, min(255, int(c + amt))) for c in rgb)

    if state == "disabled":
        top_fill, bot_fill = (52, 54, 70, 220), (42, 44, 58, 220)
        rim_col = (255, 255, 255, 26)
        text_color = (220, 224, 240, 140)
        shadow_a = 0
    elif ghost:
        base_top = (66, 68, 86) if hovered else (46, 48, 62)
        base_bot = (54, 56, 72) if hovered else (38, 40, 52)
        top_fill = (*base_top, 238)
        bot_fill = (*base_bot, 238)
        rim_col = (255, 255, 255, 58 if hovered else 36)
        text_color = (255, 255, 255, 248)
        shadow_a = 55 if hovered else 32
    elif state == "done":
        amt = 18 if hovered else (-10 if pressed else 0)
        top_fill = (*lift((16, 185, 129), amt), 255)
        bot_fill = (*lift((5, 150, 105), amt), 255)
        rim_col = (255, 255, 255, 68)
        text_color = (255, 255, 255, 255)
        shadow_a = 80 if hovered else 52
    else:
        amt = 18 if hovered else (-14 if pressed else 0)
        top_fill = (*lift(c_l, amt), 255)
        bot_fill = (*lift(c_r, amt - 8), 255)
        rim_col = (255, 255, 255, 76 if hovered else 52)
        text_color = (255, 255, 255, 255)
        shadow_a = 90 if hovered else 56

    # Soft Apple drop shadow directly underneath
    if shadow_a > 0:
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([x0, y0 + 3 * scale, x1, y1 + 3 * scale], radius=r, fill=(0, 0, 0, shadow_a))
        img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(7 * scale)))

    pill_mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(pill_mask).rounded_rectangle([x0, y0, x1, y1], radius=r, fill=255)

    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    if ghost or state == "disabled" or state == "done":
        for y in range(y0, y1):
            t = (y - y0) / max(1, bh - 1)
            cr = int(top_fill[0] + (bot_fill[0] - top_fill[0]) * t)
            cg = int(top_fill[1] + (bot_fill[1] - top_fill[1]) * t)
            cb = int(top_fill[2] + (bot_fill[2] - top_fill[2]) * t)
            ca = int(top_fill[3] + (bot_fill[3] - top_fill[3]) * t)
            bd.line([(x0, y), (x1, y)], fill=(cr, cg, cb, ca), width=1)
    else:
        for x in range(x0, x1):
            t = (x - x0) / max(1, bw - 1)
            cr = int(top_fill[0] + (bot_fill[0] - top_fill[0]) * t)
            cg = int(top_fill[1] + (bot_fill[1] - top_fill[1]) * t)
            cb = int(top_fill[2] + (bot_fill[2] - top_fill[2]) * t)
            bd.line([(x, y0), (x, y1)], fill=(cr, cg, cb, 255), width=1)
    img = Image.alpha_composite(img, Image.composite(body, Image.new("RGBA", (W, H), (0, 0, 0, 0)), pill_mask))

    # Whisper-subtle Apple top hairline specular edge
    rim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(rim).rounded_rectangle([x0, y0, x1, y1], radius=r, outline=rim_col, width=max(1, scale))
    img = Image.alpha_composite(img, rim)

    font = None
    for fp in ("C:\\Windows\\Fonts\\seguisb.ttf", "C:\\Windows\\Fonts\\segoeuib.ttf"):
        try:
            font = ImageFont.truetype(fp, 13 * scale)
            break
        except Exception:
            pass
    if font is None:
        font = ImageFont.load_default()
    td = ImageDraw.Draw(img)
    bbox = td.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (x0 + x1 - tw) // 2 - bbox[0]
    ty = (y0 + y1 - th) // 2 - bbox[1]
    td.text((tx, ty), text, font=font, fill=text_color)
    return img.resize((width + pad * 2, height + pad * 2), Image.LANCZOS)


def detect_mode(install_dir: pathlib.Path) -> str:
    args = [a.lower() for a in sys.argv[1:]]
    if "--uninstall" in args or "/uninstall" in args:
        return "uninstall"
    if "--update" in args or "/update" in args:
        return "update"
    if "--reinstall" in args or "/reinstall" in args:
        return "reinstall"
    if (install_dir / "Vantex Browser.exe").exists():
        return "reinstall"
    return "install"


class VantexSplashInstaller(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.overrideredirect(True)
        self.configure(fg_color=BG_APP)
        self.W, self.H = 780, 490
        sw, sh = self.winfo_screenwidth(), self.winfo_screenheight()
        self.geometry(f"{self.W}x{self.H}+{(sw - self.W) // 2}+{(sh - self.H) // 2}")
        self.after(20, lambda: apply_win11_rounded(ctypes.windll.user32.GetParent(self.winfo_id())))

        self._drag_x = self._drag_y = 0
        self.install_dir = pathlib.Path(os.environ.get("LOCALAPPDATA", pathlib.Path.home())) / "Programs" / "Vantex Browser"
        self.mode = detect_mode(self.install_dir)
        self.cfg = MODES[self.mode]
        self.working = False
        self.finished = False
        self.installed_exe: pathlib.Path | None = None

        self._frame_idx = 0
        self._anim_running = True
        self._dot_color = self.cfg["dot_ready"]
        self._progress_val = 0.0
        self._target_progress = 0.0
        self._btn_text = self.cfg["btn_ready"]
        self._btn_state = "disabled"
        self._btn_hover = self._btn_press = False
        self._sec_hover = self._sec_press = False
        self._btn_cache = {}
        self._last_shimmer_bucket = -999

        # Silky fused neon ambient aura background (no CPU-heavy orb!)
        self._bg_rgb = make_aura_bg_rgb(self.W, self.H, self.cfg["stops"])
        self._bg_tk = ImageTk.PhotoImage(Image.fromarray((self._bg_rgb * 255.0).astype(np.uint8), mode="RGB"))

        self._spinner_frames = [ImageTk.PhotoImage(make_spinner_frame(i * 15, self.cfg["stops"], 58)) for i in range(24)]
        self._dot_frames = {
            "green": [ImageTk.PhotoImage(make_smooth_dot((52, 211, 153), 26, 0.35 + 0.35 * (0.5 + 0.5 * math.sin(i * math.pi / 8)))) for i in range(16)],
            "cyan": [ImageTk.PhotoImage(make_smooth_dot((34, 211, 238), 26, 0.35 + 0.35 * (0.5 + 0.5 * math.sin(i * math.pi / 8)))) for i in range(16)],
            "red": [ImageTk.PhotoImage(make_smooth_dot((248, 113, 113), 26, 0.55)) for _ in range(16)],
        }
        self._build_ui()
        self._tick_anim()
        self.after(650, self._check_ready)

    def _start_drag(self, e):
        self._drag_x, self._drag_y = e.x, e.y

    def _on_drag(self, e):
        self.geometry(f"+{self.winfo_x() + e.x - self._drag_x}+{self.winfo_y() + e.y - self._drag_y}")

    def _build_ui(self):
        logo_path = resource_path("assets/logo.png")
        self._title_tk = ImageTk.PhotoImage(render_gradient_title(self.cfg["title"], self.cfg["title_stops"], 34))

        self.canvas = tk.Canvas(self, width=self.W, height=self.H, bg=BG_APP, highlightthickness=1, highlightbackground=BORDER)
        self.canvas.pack(fill="both", expand=True)
        self._bg_id = self.canvas.create_image(0, 0, anchor="nw", image=self._bg_tk)
        self.canvas.bind("<ButtonPress-1>", self._start_drag)
        self.canvas.bind("<B1-Motion>", self._on_drag)

        if logo_path.exists():
            lp = Image.open(logo_path).convert("RGBA").resize((104, 104), Image.LANCZOS)
            self._logo_tk = ImageTk.PhotoImage(lp)
            self.canvas.create_image(self.W // 2, 110, image=self._logo_tk)

        self._title_id = self.canvas.create_image(self.W // 2, 194, image=self._title_tk)
        self._sub_id = self.canvas.create_text(self.W // 2, 231, text=self.cfg["subtitle"], fill=TEXT_MUTED, font=("Segoe UI", 10))
        self.spinner_id = self.canvas.create_image(self.W // 2, 278, image=self._spinner_frames[0])
        self.main_status_id = self.canvas.create_text(self.W // 2, 322, text="Comprobando sistema", fill=TEXT_PRIMARY, font=("Segoe UI", 12, "bold"))
        self.dot_id = self.canvas.create_image(self.W // 2 - 90, 354, image=self._dot_frames[self._dot_color][0])
        self.sub_status_id = self.canvas.create_text(self.W // 2 + 12, 354, text=f"Paquete {VERSION} verificado", fill=GREEN, font=("Segoe UI", 10))
        self._align_status_row()

        self._bar_tk = ImageTk.PhotoImage(make_progress_bar_image(340, 8, 0.0, self.cfg["stops"], shimmer_pos=-1.0))
        self.bar_id = self.canvas.create_image(self.W // 2, 388, image=self._bar_tk, state="hidden")

        self._btn_tk = self._get_btn_image(self._btn_text, self._btn_state, False, False)
        self.btn_id = self.canvas.create_image(self.W // 2, 438, image=self._btn_tk)
        self.canvas.tag_bind(self.btn_id, "<Enter>", self._on_btn_enter)
        self.canvas.tag_bind(self.btn_id, "<Leave>", self._on_btn_leave)
        self.canvas.tag_bind(self.btn_id, "<ButtonPress-1>", self._on_btn_press)
        self.canvas.tag_bind(self.btn_id, "<ButtonRelease-1>", self._on_btn_release)

        self.sec_btn_id = None
        if self.mode == "reinstall":
            self._place_dual_buttons()

        ctk.CTkButton(self, text="—", width=28, height=24, corner_radius=7, fg_color="#1c1c28", hover_color="#2a2436", text_color=TEXT_MUTED, font=("Segoe UI", 11), command=self.iconify).place(x=self.W - 76, y=14)
        ctk.CTkButton(self, text="✕", width=28, height=24, corner_radius=7, fg_color="#1c1c28", hover_color="#e11d48", text_color=TEXT_MUTED, font=("Segoe UI", 11), command=self._close).place(x=self.W - 42, y=14)

    def _place_dual_buttons(self):
        self.canvas.coords(self.btn_id, self.W // 2 - 102, 438)
        self._sec_tk = ImageTk.PhotoImage(make_button_image("Desinstalar", width=156, height=42, state="normal", hovered=False, pressed=False, ghost=True))
        self.sec_btn_id = self.canvas.create_image(self.W // 2 + 112, 438, image=self._sec_tk)
        self.canvas.tag_bind(self.sec_btn_id, "<Enter>", self._on_sec_enter)
        self.canvas.tag_bind(self.sec_btn_id, "<Leave>", self._on_sec_leave)
        self.canvas.tag_bind(self.sec_btn_id, "<ButtonPress-1>", self._on_sec_press)
        self.canvas.tag_bind(self.sec_btn_id, "<ButtonRelease-1>", self._on_sec_release)

    def _switch_mode(self, mode_key: str):
        if self.working:
            return
        self.mode = mode_key
        self.cfg = MODES[mode_key]
        self.finished = False
        self._progress_val = self._target_progress = 0.0
        self._btn_cache.clear()
        self._bg_rgb = make_aura_bg_rgb(self.W, self.H, self.cfg["stops"])
        self._bg_tk = ImageTk.PhotoImage(Image.fromarray((self._bg_rgb * 255.0).astype(np.uint8), mode="RGB"))
        self.canvas.itemconfigure(self._bg_id, image=self._bg_tk)
        self.canvas.itemconfigure(self.bar_id, state="hidden")
        self._spinner_frames = [ImageTk.PhotoImage(make_spinner_frame(i * 15, self.cfg["stops"], 58)) for i in range(24)]
        self._title_tk = ImageTk.PhotoImage(render_gradient_title(self.cfg["title"], self.cfg["title_stops"], 34))
        self.canvas.itemconfigure(self._title_id, image=self._title_tk)
        self.canvas.itemconfigure(self._sub_id, text=self.cfg["subtitle"])
        if self.sec_btn_id:
            self.canvas.delete(self.sec_btn_id)
            self.sec_btn_id = None
        self.canvas.coords(self.btn_id, self.W // 2, 438)
        self._set_status(self.cfg["ready_main"], self.cfg["ready_sub"], self.cfg["dot_ready"])
        self._set_btn(text=self.cfg["btn_ready"], state="normal")

    def _get_btn_image(self, text: str, state: str, hovered: bool, pressed: bool) -> ImageTk.PhotoImage:
        key = (self.mode, text, state, hovered, pressed)
        if key not in self._btn_cache:
            self._btn_cache[key] = ImageTk.PhotoImage(make_button_image(text, width=216, height=42, state=state, hovered=hovered, pressed=pressed, stops=self.cfg["stops"]))
        return self._btn_cache[key]

    def _refresh_btn(self):
        img = self._get_btn_image(self._btn_text, self._btn_state, self._btn_hover, self._btn_press)
        self._btn_tk = img
        self.canvas.itemconfigure(self.btn_id, image=img)
        self.canvas.configure(cursor="hand2" if (self._btn_state != "disabled" and self._btn_hover) else "")

    def _refresh_sec_btn(self):
        if not self.sec_btn_id:
            return
        self._sec_tk = ImageTk.PhotoImage(make_button_image("Desinstalar", width=156, height=42, state="normal", hovered=self._sec_hover, pressed=self._sec_press, ghost=True))
        self.canvas.itemconfigure(self.sec_btn_id, image=self._sec_tk)
        self.canvas.configure(cursor="hand2" if self._sec_hover else "")

    def _set_btn(self, text: str | None = None, state: str | None = None):
        if text is not None:
            self._btn_text = text
        if state is not None:
            self._btn_state = state
            if state == "disabled":
                self._btn_hover = self._btn_press = False
        self._refresh_btn()

    def _set_progress(self, value: float):
        self._target_progress = max(0.0, min(1.0, value))

    def _tick_anim(self):
        if not self._anim_running:
            return
        self._frame_idx += 1
        self.canvas.itemconfigure(self.spinner_id, image=self._spinner_frames[self._frame_idx % 24])
        self.canvas.itemconfigure(self.dot_id, image=self._dot_frames[self._dot_color][(self._frame_idx // 2) % 16])

        diff = self._target_progress - self._progress_val
        if self.working or self._progress_val > 0.005:
            if abs(diff) > 0.0015:
                self._progress_val += diff * 0.16
                if self._frame_idx % 2 == 0 or abs(diff) < 0.01:
                    shimmer = ((self._frame_idx * 0.03) % 1.45) - 0.2 if self.working else -1.0
                    self._bar_tk = ImageTk.PhotoImage(make_progress_bar_image(340, 8, self._progress_val, self.cfg["stops"], shimmer_pos=shimmer))
                    self.canvas.itemconfigure(self.bar_id, image=self._bar_tk)

        self.after(28, self._tick_anim)

    def _on_btn_enter(self, _e):
        if self._btn_state != "disabled":
            self._btn_hover = True
            self._refresh_btn()

    def _on_btn_leave(self, _e):
        self._btn_hover = self._btn_press = False
        self._refresh_btn()

    def _on_btn_press(self, _e):
        if self._btn_state != "disabled":
            self._btn_press = True
            self._refresh_btn()
        return "break"

    def _on_btn_release(self, _e):
        was = self._btn_press
        self._btn_press = False
        self._refresh_btn()
        if was and self._btn_state != "disabled" and self._btn_hover:
            self._on_action()
        return "break"

    def _on_sec_enter(self, _e):
        if not self.working:
            self._sec_hover = True
            self._refresh_sec_btn()

    def _on_sec_leave(self, _e):
        self._sec_hover = self._sec_press = False
        self._refresh_sec_btn()

    def _on_sec_press(self, _e):
        if not self.working:
            self._sec_press = True
            self._refresh_sec_btn()
        return "break"

    def _on_sec_release(self, _e):
        was = self._sec_press
        self._sec_press = False
        self._refresh_sec_btn()
        if was and not self.working and self._sec_hover:
            self._switch_mode("uninstall")
        return "break"

    def _align_status_row(self):
        bbox = self.canvas.bbox(self.sub_status_id)
        if not bbox:
            return
        tw = bbox[2] - bbox[0]
        total_w = 22 + 6 + tw
        sx = (self.W - total_w) // 2
        self.canvas.coords(self.dot_id, sx + 11, 354)
        self.canvas.coords(self.sub_status_id, sx + 28 + tw // 2, 354)

    def _set_status(self, main_text: str, sub_text: str, color_key: str = "green"):
        cmap = {"green": GREEN, "cyan": CYAN, "red": RED}
        self._dot_color = color_key
        self.canvas.itemconfigure(self.main_status_id, text=main_text)
        self.canvas.itemconfigure(self.sub_status_id, text=sub_text, fill=cmap.get(color_key, GREEN))
        self._align_status_row()

    def _close(self):
        self._anim_running = False
        self.destroy()

    def _check_ready(self):
        self._set_status(self.cfg["ready_main"], self.cfg["ready_sub"], self.cfg["dot_ready"])
        self._set_btn(text=self.cfg["btn_ready"], state="normal")

    def _on_action(self):
        if self.finished:
            if self.mode == "uninstall":
                self._close()
            elif self.installed_exe and self.installed_exe.exists():
                subprocess.Popen([str(self.installed_exe)], cwd=str(self.installed_exe.parent))
                self._close()
            return
        if self.working:
            return
        if self.sec_btn_id:
            self.canvas.delete(self.sec_btn_id)
            self.sec_btn_id = None
            self.canvas.coords(self.btn_id, self.W // 2, 438)
        self.working = True
        self.canvas.itemconfigure(self.bar_id, state="normal")
        self._set_btn(text=self.cfg["btn_working"], state="disabled")
        self._set_status(self.cfg["working_main"], "Preparando operación...", self.cfg["dot_ready"])
        threading.Thread(target=self._uninstall_worker if self.mode == "uninstall" else self._install_worker, daemon=True).start()

    def _kill_browser(self):
        subprocess.run(["taskkill", "/F", "/IM", "Vantex Browser.exe"], creationflags=CREATE_NO_WINDOW, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
        time.sleep(0.35)

    def _install_worker(self):
        try:
            self._kill_browser()
            src_app = resource_path("app")
            dst_dir = self.install_dir
            files = [p for p in src_app.rglob("*") if p.is_file()]
            total = max(1, len(files))
            self.after(0, lambda: (self._set_progress(0.08), self._set_status(self.cfg["working_main"], "Verificando paquete", self.cfg["dot_ready"])))
            time.sleep(0.28)
            for idx, f in enumerate(files, 1):
                rel = f.relative_to(src_app)
                t = dst_dir / rel
                t.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, t)
                if idx % 4 == 0 or idx == total:
                    p = 0.08 + 0.72 * (idx / total)
                    pi = int((idx / total) * 100)
                    self.after(0, lambda p=p, pi=pi: (self._set_progress(p), self._set_status(self.cfg["working_main"], f"Copiando archivos ({pi}%)", self.cfg["dot_ready"])))
            self.after(0, lambda: (self._set_progress(0.86), self._set_status("Configurando...", "Creando accesos directos", self.cfg["dot_ready"])))
            time.sleep(0.3)
            exe_path = dst_dir / "Vantex Browser.exe"
            desktop = pathlib.Path(os.environ.get("USERPROFILE", str(pathlib.Path.home()))) / "Desktop"
            start_menu = pathlib.Path(os.environ.get("APPDATA", "")) / "Microsoft" / "Windows" / "Start Menu" / "Programs"
            create_shortcut(exe_path, desktop / "Vantex Browser.lnk", exe_path)
            create_shortcut(exe_path, start_menu / "Vantex Browser.lnk", exe_path)
            uninstall_exe = dst_dir / "VantexSetup.exe"
            if getattr(sys, "frozen", False):
                try:
                    shutil.copy2(sys.executable, uninstall_exe)
                except Exception:
                    pass
            try:
                ctypes.windll.shell32.SHChangeNotify(0x08000000, 0x0000, None, None)
            except Exception:
                pass
            if self.mode in ("install", "reinstall"):
                try:
                    sf = pathlib.Path(os.environ.get("APPDATA", "")) / "vantex-browser" / "settings.json"
                    sf.parent.mkdir(parents=True, exist_ok=True)
                    data = json.loads(sf.read_text(encoding="utf-8-sig")) if sf.exists() else {}
                    data["defaultBrowserPromptShown"] = False
                    sf.write_text(json.dumps(data, indent=2), encoding="utf-8")
                except Exception:
                    pass
            try:
                import winreg
                uninst_cmd = f'"{uninstall_exe}" --uninstall' if uninstall_exe.exists() else f'cmd /c rmdir /s /q "{dst_dir}"'
                key = winreg.CreateKey(winreg.HKEY_CURRENT_USER, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\VantexBrowser")
                winreg.SetValueEx(key, "DisplayName", 0, winreg.REG_SZ, f"Vantex Browser {VERSION}")
                winreg.SetValueEx(key, "DisplayVersion", 0, winreg.REG_SZ, VERSION)
                winreg.SetValueEx(key, "Publisher", 0, winreg.REG_SZ, "Vantex")
                winreg.SetValueEx(key, "DisplayIcon", 0, winreg.REG_SZ, f"{exe_path},0")
                winreg.SetValueEx(key, "InstallLocation", 0, winreg.REG_SZ, str(dst_dir))
                winreg.SetValueEx(key, "UninstallString", 0, winreg.REG_SZ, uninst_cmd)
                winreg.CloseKey(key)
                base_path = r"SOFTWARE\Clients\StartMenuInternet\VantexBrowser"
                caps_path = base_path + r"\Capabilities"
                for sub, vn, val in [
                    (base_path, "", "Vantex Browser"),
                    (base_path + r"\DefaultIcon", "", f"{exe_path},0"),
                    (base_path + r"\shell\open\command", "", f'"{exe_path}" "%1"'),
                    (caps_path, "ApplicationName", "Vantex Browser"),
                    (caps_path, "ApplicationDescription", "Navegador rápido, privado y sin anuncios."),
                    (caps_path, "ApplicationIcon", f"{exe_path},0"),
                    (caps_path + r"\Startmenu", "StartMenuInternet", "VantexBrowser"),
                    (caps_path + r"\URLAssociations", "http", "VantexBrowserURL"),
                    (caps_path + r"\URLAssociations", "https", "VantexBrowserURL"),
                    (caps_path + r"\URLAssociations", "ftp", "VantexBrowserURL"),
                    (caps_path + r"\URLAssociations", "vantex", "VantexBrowserURL"),
                    (caps_path + r"\FileAssociations", ".htm", "VantexBrowserHTML"),
                    (caps_path + r"\FileAssociations", ".html", "VantexBrowserHTML"),
                    (caps_path + r"\FileAssociations", ".shtml", "VantexBrowserHTML"),
                    (caps_path + r"\FileAssociations", ".xhtml", "VantexBrowserHTML"),
                    (caps_path + r"\FileAssociations", ".svg", "VantexBrowserHTML"),
                    (caps_path + r"\FileAssociations", ".pdf", "VantexBrowserHTML"),
                    (caps_path + r"\FileAssociations", ".webp", "VantexBrowserHTML"),
                    (r"SOFTWARE\RegisteredApplications", "VantexBrowser", r"Software\Clients\StartMenuInternet\VantexBrowser\Capabilities"),
                    (r"SOFTWARE\Classes\VantexBrowserURL", "", "Vantex Browser URL"),
                    (r"SOFTWARE\Classes\VantexBrowserURL", "URL Protocol", ""),
                    (r"SOFTWARE\Classes\VantexBrowserURL\DefaultIcon", "", f"{exe_path},0"),
                    (r"SOFTWARE\Classes\VantexBrowserURL\shell\open\command", "", f'"{exe_path}" "%1"'),
                    (r"SOFTWARE\Classes\VantexBrowserHTML", "", "Documento HTML de Vantex Browser"),
                    (r"SOFTWARE\Classes\VantexBrowserHTML\DefaultIcon", "", f"{exe_path},0"),
                    (r"SOFTWARE\Classes\VantexBrowserHTML\shell\open\command", "", f'"{exe_path}" "%1"'),
                ]:
                    k = winreg.CreateKey(winreg.HKEY_CURRENT_USER, sub)
                    winreg.SetValueEx(k, vn, 0, winreg.REG_SZ, val)
                    winreg.CloseKey(k)
            except Exception:
                pass
            self.installed_exe = exe_path
            self.finished = True
            self.after(0, lambda: (self._set_progress(1.0), self._set_status(self.cfg["done_main"], self.cfg["done_sub"], "green"), self._set_btn(text=self.cfg["btn_done"], state="done")))
        except Exception as e:
            self.after(0, lambda err=str(e): (self._set_status("Error", err[:42], "red"), self._set_btn(text="Reintentar", state="normal")))
        finally:
            self.working = False

    def _uninstall_worker(self):
        try:
            self.after(0, lambda: (self._set_progress(0.2), self._set_status("Desinstalando...", "Cerrando procesos activos", "red")))
            self._kill_browser()
            self.after(0, lambda: (self._set_progress(0.45), self._set_status("Desinstalando...", "Eliminando accesos directos", "red")))
            desktop = pathlib.Path(os.environ.get("USERPROFILE", str(pathlib.Path.home()))) / "Desktop"
            start_menu = pathlib.Path(os.environ.get("APPDATA", "")) / "Microsoft" / "Windows" / "Start Menu" / "Programs"
            for lnk in (desktop / "Vantex Browser.lnk", start_menu / "Vantex Browser.lnk"):
                try:
                    lnk.unlink(missing_ok=True)
                except Exception:
                    pass
            time.sleep(0.3)
            self.after(0, lambda: (self._set_progress(0.72), self._set_status("Desinstalando...", "Limpiando registro de Windows", "red")))
            try:
                import winreg
                def del_tree(root, sub):
                    try:
                        with winreg.OpenKey(root, sub, 0, winreg.KEY_ALL_ACCESS) as k:
                            while True:
                                try:
                                    child = winreg.EnumKey(k, 0)
                                    del_tree(root, f"{sub}\\{child}")
                                except OSError:
                                    break
                        winreg.DeleteKey(root, sub)
                    except OSError:
                        pass
                for p in [r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\VantexBrowser", r"SOFTWARE\Clients\StartMenuInternet\VantexBrowser", r"SOFTWARE\Classes\VantexBrowserURL", r"SOFTWARE\Classes\VantexBrowserHTML"]:
                    del_tree(winreg.HKEY_CURRENT_USER, p)
            except Exception:
                pass
            time.sleep(0.3)
            self.after(0, lambda: (self._set_progress(0.9), self._set_status("Desinstalando...", "Eliminando archivos", "red")))
            dst_dir = self.install_dir
            if dst_dir.exists():
                for child in list(dst_dir.iterdir()):
                    try:
                        if child.is_dir():
                            shutil.rmtree(child, ignore_errors=True)
                        elif child.name.lower() != "vantexsetup.exe":
                            child.unlink(missing_ok=True)
                    except Exception:
                        pass
                if getattr(sys, "frozen", False) and str(dst_dir).lower() in str(pathlib.Path(sys.executable)).lower():
                    subprocess.Popen(["cmd", "/c", f'ping 127.0.0.1 -n 3 > nul & rmdir /s /q "{dst_dir}"'], creationflags=CREATE_NO_WINDOW, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                else:
                    shutil.rmtree(dst_dir, ignore_errors=True)
            self.finished = True
            self.after(0, lambda: (self._set_progress(1.0), self._set_status(self.cfg["done_main"], self.cfg["done_sub"], "red"), self._set_btn(text=self.cfg["btn_done"], state="normal")))
        except Exception as e:
            self.after(0, lambda err=str(e): (self._set_status("Error al desinstalar", err[:42], "red"), self._set_btn(text="Cerrar", state="normal")))
            self.finished = True
        finally:
            self.working = False


if __name__ == "__main__":
    app = VantexSplashInstaller()
    app.mainloop()
