import os
import sys
import json
import shutil
import asyncio
import zipfile
import tempfile
import aiohttp
import traceback
from pathlib import Path
from datetime import datetime
from urllib.parse import quote

from server import PromptServer
from aiohttp import web

routes = PromptServer.instance.routes

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _safe_path(raw: str) -> str:
    """Resolve a path and ensure it's absolute. Prevents trivial traversal."""
    p = os.path.realpath(os.path.expanduser(raw))
    return p


def _format_size(size_bytes: int) -> str:
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if abs(size_bytes) < 1024:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024
    return f"{size_bytes:.1f} PB"


def _comfyui_base() -> str:
    """Best-effort detection of ComfyUI root directory."""
    # server.py lives at the ComfyUI root
    import folder_paths
    return os.path.dirname(os.path.abspath(folder_paths.__file__))


# ---------------------------------------------------------------------------
# Quick-nav settings (customizable top directories)
# ---------------------------------------------------------------------------

def _default_shortcuts():
    """Built-in quick-nav directories, used when no custom config exists."""
    import folder_paths
    base = _comfyui_base()
    return [
        {"label": "Models", "path": folder_paths.models_dir},
        {"label": "Output", "path": folder_paths.get_output_directory()},
        {"label": "Input", "path": folder_paths.get_input_directory()},
        {"label": "Custom Nodes", "path": os.path.join(base, "custom_nodes")},
    ]


def _user_dir() -> str:
    """ComfyUI user directory (persistent, writable). Falls back to plugin dir."""
    try:
        import folder_paths
        for fn_name in ("get_user_directory", "get_user_config_path"):
            fn = getattr(folder_paths, fn_name, None)
            if callable(fn):
                try:
                    return fn()
                except Exception:
                    pass
    except Exception:
        pass
    return os.path.dirname(os.path.abspath(__file__))


def _config_path() -> str:
    return os.path.join(_user_dir(), "kotari_settings.json")


def _load_config() -> dict:
    p = _config_path()
    try:
        with open(p, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def _save_config(cfg: dict) -> str:
    p = _config_path()
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    os.replace(tmp, p)
    return p


def _normalize_shortcuts(raw):
    """Validate/clean the shortcut list coming from the client."""
    out = []
    seen = set()
    for i, item in enumerate(raw or []):
        if not isinstance(item, dict):
            continue
        path = str(item.get("path", "")).strip()
        if not path:
            continue
        label = str(item.get("label", "")).strip()
        if not label:
            label = os.path.basename(path.rstrip("\\/")) or f"Folder {i + 1}"
        key = (label.lower(), path)
        if key in seen:
            continue
        seen.add(key)
        out.append({"label": label, "path": path})
    return out


def _effective_shortcuts():
    """Custom list if the user saved one (even an empty one), else defaults."""
    cfg = _load_config()
    if "shortcuts" in cfg:
        return _normalize_shortcuts(cfg.get("shortcuts"))
    return _default_shortcuts()


# ---------------------------------------------------------------------------
# GET /kotari/system_info — base path + effective quick-nav paths
# ---------------------------------------------------------------------------

@routes.get("/kotari/system_info")
async def kotari_system_info(request):
    try:
        import folder_paths
        base = _comfyui_base()
        info = {
            "comfyui_base": base,
            "shortcuts": _effective_shortcuts(),
        }
        return web.json_response(info)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# Quick-nav settings endpoints
# ---------------------------------------------------------------------------

@routes.get("/kotari/settings")
async def kotari_get_settings(request):
    try:
        return web.json_response({
            "ok": True,
            "shortcuts": _effective_shortcuts(),
            "defaults": _default_shortcuts(),
            "config_path": _config_path(),
        })
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@routes.post("/kotari/settings")
async def kotari_set_settings(request):
    try:
        data = await request.json()
        if "shortcuts" not in data:
            return web.json_response({"error": "shortcuts required"}, status=400)
        shortcuts = _normalize_shortcuts(data.get("shortcuts"))
        _save_config({"shortcuts": shortcuts})
        return web.json_response({"ok": True, "shortcuts": shortcuts})
    except Exception as e:
        traceback.print_exc()
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# GET /kotari/browse?path=...
# ---------------------------------------------------------------------------

@routes.get("/kotari/browse")
async def kotari_browse(request):
    raw = request.query.get("path", "/")
    target = _safe_path(raw)

    if not os.path.isdir(target):
        return web.json_response({"error": f"Not a directory: {target}"}, status=400)

    items = []
    try:
        for entry in sorted(os.scandir(target), key=lambda e: (not e.is_dir(), e.name.lower())):
            try:
                stat = entry.stat(follow_symlinks=False)
                items.append({
                    "name": entry.name,
                    "is_dir": entry.is_dir(follow_symlinks=False),
                    "size": stat.st_size if not entry.is_dir() else None,
                    "size_h": _format_size(stat.st_size) if not entry.is_dir() else None,
                    "modified": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                    "is_symlink": entry.is_symlink(),
                })
            except PermissionError:
                items.append({
                    "name": entry.name,
                    "is_dir": False,
                    "size": None,
                    "size_h": None,
                    "modified": None,
                    "is_symlink": False,
                    "error": "permission denied",
                })
    except PermissionError:
        return web.json_response({"error": "Permission denied"}, status=403)

    return web.json_response({
        "path": target,
        "parent": os.path.dirname(target),
        "items": items,
    })


# ---------------------------------------------------------------------------
# GET /kotari/read_file?path=...&max_lines=200
# ---------------------------------------------------------------------------

@routes.get("/kotari/read_file")
async def kotari_read_file(request):
    raw = request.query.get("path", "")
    max_lines = int(request.query.get("max_lines", "200"))
    target = _safe_path(raw)

    if not os.path.isfile(target):
        return web.json_response({"error": "Not a file"}, status=400)

    size = os.path.getsize(target)
    # Don't try to read binary files larger than 5 MB as text
    if size > 5 * 1024 * 1024:
        return web.json_response({
            "path": target,
            "size": size,
            "size_h": _format_size(size),
            "truncated": True,
            "content": "[File too large to preview]",
        })

    try:
        with open(target, "r", errors="replace") as f:
            lines = []
            for i, line in enumerate(f):
                if i >= max_lines:
                    break
                lines.append(line)
        content = "".join(lines)
        return web.json_response({
            "path": target,
            "size": size,
            "size_h": _format_size(size),
            "truncated": len(lines) >= max_lines,
            "content": content,
        })
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# GET /kotari/disk_usage?path=/
# ---------------------------------------------------------------------------

@routes.get("/kotari/disk_usage")
async def kotari_disk_usage(request):
    raw = request.query.get("path", "/")
    target = _safe_path(raw)
    try:
        usage = shutil.disk_usage(target)
        return web.json_response({
            "total": usage.total,
            "used": usage.used,
            "free": usage.free,
            "total_h": _format_size(usage.total),
            "used_h": _format_size(usage.used),
            "free_h": _format_size(usage.free),
            "percent_used": round(usage.used / usage.total * 100, 1),
        })
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# POST /kotari/mkdir  {path}
# ---------------------------------------------------------------------------

@routes.post("/kotari/mkdir")
async def kotari_mkdir(request):
    data = await request.json()
    target = _safe_path(data.get("path", ""))
    try:
        os.makedirs(target, exist_ok=True)
        return web.json_response({"ok": True, "path": target})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# POST /kotari/delete  {path, confirm: true}
# ---------------------------------------------------------------------------

@routes.post("/kotari/delete")
async def kotari_delete(request):
    data = await request.json()
    target = _safe_path(data.get("path", ""))
    if not data.get("confirm"):
        return web.json_response({"error": "confirm flag required"}, status=400)

    if not os.path.exists(target):
        return web.json_response({"error": "Path does not exist"}, status=404)

    try:
        if os.path.isdir(target):
            shutil.rmtree(target)
        else:
            os.remove(target)
        return web.json_response({"ok": True})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# POST /kotari/move  {source, destination}
# ---------------------------------------------------------------------------

@routes.post("/kotari/move")
async def kotari_move(request):
    data = await request.json()
    src = _safe_path(data.get("source", ""))
    dst = _safe_path(data.get("destination", ""))

    if not os.path.exists(src):
        return web.json_response({"error": "Source does not exist"}, status=404)

    try:
        shutil.move(src, dst)
        return web.json_response({"ok": True, "destination": dst})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# POST /kotari/download  {url} or {urls: [...], destination}
# ---------------------------------------------------------------------------

async def _download_one(session, url, dest_dir, filename, progress_cb=None):
    """Download a single URL to dest_dir. Returns (filepath, size, filename)."""
    async with session.get(url, allow_redirects=True) as resp:
        if resp.status != 200:
            raise RuntimeError(f"HTTP {resp.status} from remote")

        # Determine filename
        if not filename:
            # Try Content-Disposition header
            cd = resp.headers.get("Content-Disposition", "")
            if "filename=" in cd:
                filename = cd.split("filename=")[-1].strip(' "\'')
            else:
                filename = url.split("/")[-1].split("?")[0]
            if not filename:
                filename = "downloaded_file"
            # Clean up filename: remove semicolons and other problematic chars
            filename = filename.split(";")[0].strip()

        filepath = os.path.join(dest_dir, filename)
        total = resp.content_length or 0
        downloaded = 0

        with open(filepath, "wb") as f:
            async for chunk in resp.content.iter_chunked(1024 * 256):
                f.write(chunk)
                downloaded += len(chunk)
                if progress_cb:
                    progress_cb(filename, downloaded, total)

        return filepath, downloaded, filename


async def _kotari_download_batch(data, urls):
    """Download several URLs sequentially into the same destination."""
    dest_dir = _safe_path(data.get("destination", "."))
    os.makedirs(dest_dir, exist_ok=True)

    results = []
    timeout = aiohttp.ClientTimeout(total=None, connect=30)
    async with aiohttp.ClientSession(timeout=timeout) as session:
        total_files = len(urls)
        for idx, raw_url in enumerate(urls):
            url = (raw_url or "").strip()
            if not url:
                continue

            PromptServer.instance.send_sync("kotari.download.progress", {
                "filename": f"[{idx + 1}/{total_files}]",
                "downloaded": 0,
                "downloaded_h": "0 B",
                "total": 0,
                "total_h": "unknown",
                "percent": 0,
                "file_index": idx,
                "file_total": total_files,
            })

            try:
                def on_progress(fn, dl, tot, _idx=idx, _total=total_files):
                    PromptServer.instance.send_sync("kotari.download.progress", {
                        "filename": fn,
                        "downloaded": dl,
                        "downloaded_h": _format_size(dl),
                        "total": tot,
                        "total_h": _format_size(tot) if tot else "unknown",
                        "percent": round(dl / tot * 100, 1) if tot else 0,
                        "file_index": _idx,
                        "file_total": _total,
                    })

                filepath, downloaded, fn = await _download_one(
                    session, url, dest_dir, "", on_progress
                )
                results.append({
                    "ok": True,
                    "filename": fn,
                    "path": filepath,
                    "size": downloaded,
                    "size_h": _format_size(downloaded),
                })
                PromptServer.instance.send_sync("kotari.download.complete", {
                    "filename": fn,
                    "path": filepath,
                    "size": downloaded,
                    "size_h": _format_size(downloaded),
                    "file_index": idx,
                    "file_total": total_files,
                })
            except Exception as e:
                results.append({"ok": False, "filename": url, "error": str(e)})

    succeeded = sum(1 for r in results if r.get("ok"))
    return web.json_response({
        "ok": True,
        "files": results,
        "count": len(results),
        "succeeded": succeeded,
        "failed": len(results) - succeeded,
    })


@routes.post("/kotari/download")
async def kotari_download(request):
    data = await request.json()

    # Batch mode: a list of URLs (one per line in the UI)
    urls = data.get("urls")
    if isinstance(urls, list) and urls:
        try:
            return await _kotari_download_batch(data, urls)
        except asyncio.CancelledError:
            return web.json_response({"error": "Download cancelled"}, status=499)
        except Exception as e:
            traceback.print_exc()
            return web.json_response({"error": str(e)}, status=500)

    url = data.get("url", "").strip()
    dest_dir = _safe_path(data.get("destination", "."))
    filename = data.get("filename", "").strip()

    if not url:
        return web.json_response({"error": "url required"}, status=400)

    os.makedirs(dest_dir, exist_ok=True)

    try:
        timeout = aiohttp.ClientTimeout(total=None, connect=30)
        async with aiohttp.ClientSession(timeout=timeout) as session:
            def on_progress(fn, dl, tot):
                PromptServer.instance.send_sync("kotari.download.progress", {
                    "filename": fn,
                    "downloaded": dl,
                    "downloaded_h": _format_size(dl),
                    "total": tot,
                    "total_h": _format_size(tot) if tot else "unknown",
                    "percent": round(dl / tot * 100, 1) if tot else 0,
                })

            filepath, downloaded, fn = await _download_one(
                session, url, dest_dir, filename, on_progress
            )

            PromptServer.instance.send_sync("kotari.download.complete", {
                "filename": fn,
                "path": filepath,
                "size": downloaded,
                "size_h": _format_size(downloaded),
            })

            return web.json_response({
                "ok": True,
                "path": filepath,
                "size": downloaded,
                "size_h": _format_size(downloaded),
            })
    except asyncio.CancelledError:
        return web.json_response({"error": "Download cancelled"}, status=499)
    except Exception as e:
        traceback.print_exc()
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# POST /kotari/download_selected  {paths: [...]}  — zip and serve to browser
# ---------------------------------------------------------------------------

@routes.post("/kotari/download_selected")
async def kotari_download_selected(request):
    data = await request.json()
    raw_paths = data.get("paths", [])
    if not isinstance(raw_paths, list) or not raw_paths:
        return web.json_response({"error": "paths required"}, status=400)

    files = []
    for raw in raw_paths:
        target = _safe_path(str(raw))
        if not os.path.isfile(target):
            return web.json_response({"error": f"Not a file: {target}"}, status=400)
        files.append(target)

    tmp_path = None
    prepared = False
    response = None
    try:
        fd, tmp_path = tempfile.mkstemp(prefix="kotari_", suffix=".zip")
        os.close(fd)
        with zipfile.ZipFile(tmp_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for fpath in files:
                zf.write(fpath, arcname=os.path.basename(fpath))

        size = os.path.getsize(tmp_path)
        response = web.StreamResponse(
            status=200,
            headers={
                "Content-Type": "application/zip",
                "Content-Length": str(size),
                "Content-Disposition": 'attachment; filename="kotari_download.zip"',
                "Cache-Control": "no-cache",
            },
        )
        await response.prepare(request)
        prepared = True

        with open(tmp_path, "rb") as f:
            while True:
                chunk = f.read(1024 * 256)  # 256 KB chunks
                if not chunk:
                    break
                await response.write(chunk)

        await response.write_eof()
        return response
    except asyncio.CancelledError:
        return web.json_response({"error": "Download cancelled"}, status=499)
    except Exception as e:
        traceback.print_exc()
        if prepared:
            # Headers already sent — can't return JSON, just let it close
            return response
        return web.json_response({"error": str(e)}, status=500)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


# ---------------------------------------------------------------------------
# POST /kotari/git_clone  {repo_url, destination, branch?}
# ---------------------------------------------------------------------------

@routes.post("/kotari/git_clone")
async def kotari_git_clone(request):
    data = await request.json()
    repo_url = data.get("repo_url", "").strip()
    dest = _safe_path(data.get("destination", ""))
    branch = data.get("branch", "").strip()

    if not repo_url:
        return web.json_response({"error": "repo_url required"}, status=400)
    if not dest:
        return web.json_response({"error": "destination required"}, status=400)

    cmd = ["git", "clone", "--progress"]
    if branch:
        cmd += ["-b", branch]
    cmd += [repo_url, dest]

    try:
        PromptServer.instance.send_sync("kotari.clone.progress", {
            "status": "started",
            "repo_url": repo_url,
            "destination": dest,
        })

        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )

        stdout, stderr = await process.communicate()

        if process.returncode == 0:
            PromptServer.instance.send_sync("kotari.clone.complete", {
                "repo_url": repo_url,
                "destination": dest,
            })
            return web.json_response({"ok": True, "destination": dest})
        else:
            err = stderr.decode(errors="replace")
            return web.json_response({"error": err}, status=500)
    except Exception as e:
        traceback.print_exc()
        return web.json_response({"error": str(e)}, status=500)


# ---------------------------------------------------------------------------
# GET /kotari/export_file?path=...  — serve a server file to the browser
# ---------------------------------------------------------------------------

@routes.get("/kotari/export_file")
async def kotari_export_file(request):
    raw = request.query.get("path", "")
    target = _safe_path(raw)

    if not target:
        return web.json_response({"error": "path required"}, status=400)
    if not os.path.isfile(target):
        return web.json_response({"error": "Not a file"}, status=404)

    filename = os.path.basename(target)
    file_size = os.path.getsize(target)

    # Encode filename for Content-Disposition (handle non-ASCII names)
    try:
        filename.encode("ascii")
        disposition = f'attachment; filename="{filename}"'
    except UnicodeEncodeError:
        disposition = f"attachment; filename*=UTF-8''{quote(filename)}"

    response = web.StreamResponse(
        status=200,
        headers={
            "Content-Disposition": disposition,
            "Content-Length": str(file_size),
            "Content-Type": "application/octet-stream",
            "Cache-Control": "no-cache",
        },
    )
    await response.prepare(request)

    try:
        with open(target, "rb") as f:
            while True:
                chunk = f.read(1024 * 256)  # 256 KB chunks
                if not chunk:
                    break
                await response.write(chunk)
    except Exception as e:
        traceback.print_exc()
        # Headers already sent — can't return a JSON error, just close
        pass

    await response.write_eof()
    return response


# ---------------------------------------------------------------------------
# POST /kotari/upload  (multipart: destination + one or more "file" parts)
# ---------------------------------------------------------------------------

@routes.post("/kotari/upload")
async def kotari_upload(request):
    try:
        reader = await request.multipart()
        dest_dir = None
        uploaded = []

        async for part in reader:
            if part.name == "destination":
                dest_dir = _safe_path((await part.text()).strip())
            elif part.name == "file":
                filename = part.filename
                if not dest_dir:
                    dest_dir = _safe_path(".")
                os.makedirs(dest_dir, exist_ok=True)
                filepath = os.path.join(dest_dir, filename)
                with open(filepath, "wb") as f:
                    while True:
                        chunk = await part.read_chunk(1024 * 256)
                        if not chunk:
                            break
                        f.write(chunk)
                size = os.path.getsize(filepath)
                uploaded.append({
                    "filename": filename,
                    "path": filepath,
                    "size": size,
                    "size_h": _format_size(size),
                })

        if not uploaded:
            return web.json_response({"error": "No file received"}, status=400)

        return web.json_response({
            "ok": True,
            "files": uploaded,
            "count": len(uploaded),
            # Backwards-compatible single-file fields
            "path": uploaded[0]["path"],
            "size": uploaded[0]["size"],
            "size_h": uploaded[0]["size_h"],
        })
    except Exception as e:
        traceback.print_exc()
        return web.json_response({"error": str(e)}, status=500)
