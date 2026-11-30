"""Suifeng upload checks. All input stays in memory and is treated as data."""
import ast
import ctypes
import io
import json
import re
import shutil
import stat
import subprocess
import zlib
import zipfile
from pathlib import PurePosixPath
from ctypes import wintypes

MAX_FILE = 8 * 1024 * 1024
MAX_EXPANDED = 24 * 1024 * 1024


class ReviewError(Exception):
    pass


class Detection(ReviewError):
    pass


class Offline(ReviewError):
    pass


class Scanner:
    def __enter__(self):
        self.lib = ctypes.WinDLL("amsi", winmode=0x800)
        self.context = ctypes.c_void_p()
        self.lib.AmsiInitialize.argtypes = [wintypes.LPCWSTR, ctypes.POINTER(ctypes.c_void_p)]
        self.lib.AmsiScanBuffer.argtypes = [ctypes.c_void_p, ctypes.c_void_p, wintypes.ULONG,
                                            wintypes.LPCWSTR, ctypes.c_void_p, ctypes.POINTER(ctypes.c_int)]
        self.lib.AmsiUninitialize.argtypes = [ctypes.c_void_p]
        if self.lib.AmsiInitialize("Amost.Suifeng", ctypes.byref(self.context)) != 0:
            raise Offline("本机病毒扫描器未就绪，请稍后重试。")
        return self

    def __exit__(self, *_):
        self.lib.AmsiUninitialize(self.context)

    def check(self, filename, data):
        if not data:
            return
        result = ctypes.c_int()
        status = self.lib.AmsiScanBuffer(self.context, data, len(data), filename, None,
                                         ctypes.byref(result))
        if status != 0:
            raise Offline("病毒扫描未完成，本次没有保存文件。")
        if result.value >= 32768:
            raise Detection("病毒扫描器命中恶意内容")
        if 16384 <= result.value <= 20479:
            raise ReviewError("本机安全策略阻止了该文件。")


def inspect_text(name, raw):
    suffix = PurePosixPath(name).suffix.lower()
    if suffix in {".js",".mjs",".cjs"}:
        node=shutil.which("node")
        if not node:
            return raw,[f"{name} 已完成病毒检查；未安装 Node，已跳过 JS 语法检查"]
        try:
            mode="commonjs" if suffix==".cjs" else "module"
            check=subprocess.run([node,"--check","--input-type="+mode,"-"],input=raw,capture_output=True,
                                 timeout=5,creationflags=subprocess.CREATE_NO_WINDOW)
        except subprocess.TimeoutExpired as err:
            raise ReviewError(f"{name} 语法检查超时，请分割文件后重试。") from err
        if check.returncode:
            diagnostic=check.stderr.decode("utf-8","replace")
            location=re.search(r"\[stdin\]:(\d+)",diagnostic)
            message=re.search(r"SyntaxError: (.+)",diagnostic)
            raise ReviewError(f"{name} 第 {location[1] if location else '?'} 行：{message[1][:160] if message else 'JavaScript 语法有误'}。")
        return raw,[]
    if suffix not in {".json", ".py"}:
        return raw, []
    if len(raw) > 512 * 1024:
        raise ReviewError(f"{name} 超过静态语法检查上限 512 KiB，请拆分文件。")
    try:
        if suffix == ".py":
            tree=ast.parse(raw, filename=name)
            tips=[]
            for node in ast.walk(tree):
                if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)) and any(isinstance(v,(ast.List,ast.Dict,ast.Set)) for v in node.args.defaults+node.args.kw_defaults):
                    tips.append(f"{name} 第 {node.lineno} 行建议用 None 作为默认参数，在函数内新建容器，避免跨调用共享。")
                if len(tips)>=3: break
            return raw,tips
        text = raw.decode("utf-8-sig")
        notes = []
        # Only remove a comma at the parser's reported closing bracket.
        # Validate the entire document again, including all string contents.
        for _ in range(32):
            try:
                json.loads(text)
                if raw.startswith(b"\xef\xbb\xbf"):
                    notes.append(f"{name} 已移除 UTF-8 BOM")
                return (text.encode() if notes else raw), list(dict.fromkeys(notes))
            except json.JSONDecodeError as err:
                pos = err.pos
                # Python 3.13+ may point directly at a trailing comma.
                closing = re.match(r",\s*([}\]])", text[pos:])
                if closing:
                    pos += closing.end() - 1
                prefix = text[:pos].rstrip()
                if text[pos:pos+1] not in ("]", "}") or not prefix.endswith(","):
                    raise ReviewError(f"{name} 第 {err.lineno} 行第 {err.colno} 列：{err.msg}。请检查引号与括号。") from err
                text = text[:len(prefix)-1] + text[len(prefix):]
                notes.append(f"{name} 已修复 JSON 末尾多余的逗号")
        raise ReviewError(f"{name} 含过多格式错误，请用 JSON 编辑器检查。")
    except SyntaxError as err:
        raise ReviewError(f"{name} 第 {err.lineno} 行：{err.msg}。请检查该行及上一行的缩进、冒号和括号。") from err
    except (UnicodeError, ValueError, RecursionError) as err:
        raise ReviewError(f"{name} 的编码或嵌套结构无法读取，请检查后重新上传。") from err


def review(name, raw, scanner, skill=False):
    scanner.check(name, raw)
    if not raw:
        raise ReviewError("文件为空，请重新导出。")
    if not (name.lower().endswith(".zip") or zipfile.is_zipfile(io.BytesIO(raw))):
        if skill:
            raise ReviewError("技能请提供含 SKILL.md 的 ZIP。")
        updated, notes = inspect_text(name, raw)
        if notes:
            scanner.check(name, updated)
        return updated, notes, None
    output, notes, manifest, modified = [], [], None,False
    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entries = archive.infolist()
            if not entries or len(entries)>512 or sum(e.file_size for e in entries)>MAX_EXPANDED:
                raise ReviewError("ZIP 为空、条目过多或展开超过 24 MiB，请拆成较小的包。")
            seen = set()
            for item in entries:
                path = PurePosixPath(item.filename)
                mode = item.external_attr >> 16
                if (len(item.filename)>240 or path.is_absolute() or ".." in path.parts or
                    ":" in item.filename or "\\" in item.filename or stat.S_ISLNK(mode) or
                    item.filename.casefold() in seen or item.flag_bits & 1):
                    raise ReviewError("ZIP 包含重复、加密或不安全的路径，请从原目录重新打包。")
                seen.add(item.filename.casefold())
                if item.is_dir():
                    output.append((item,b""))
                    continue
                if item.file_size > MAX_FILE:
                    raise ReviewError("压缩包内的单文件超过 8 MiB，请拆分。")
                data = archive.read(item)  # Validates the CRC without extracting.
                scanner.check(item.filename, data)
                if zipfile.is_zipfile(io.BytesIO(data)) or path.suffix.lower() in {".zip",".7z",".rar",".tar",".gz"}:
                    raise ReviewError("请展开嵌套压缩包后重新上传，以便逐个检查。")
                original=data
                data, changes = inspect_text(item.filename, original)
                notes.extend(changes)
                if original!=data:
                    modified=True
                    scanner.check(item.filename, data)
                output.append((item, data))
                if skill and path.name.lower()=="skill.md":
                    if manifest is not None or len(data)>512*1024:
                        raise ReviewError("每个技能包需要一份不超过 512 KiB 的 SKILL.md。")
                    manifest=data.decode("utf-8-sig")
    except (zipfile.BadZipFile, NotImplementedError, RuntimeError, UnicodeError, OSError, EOFError,zlib.error) as err:
        raise ReviewError("ZIP 的目录、校验值、编码或压缩格式无法读取，请从原文件重新打包。") from err
    meta = None
    if skill:
        title = re.search(r"^name:\s*[\"']?([A-Za-z0-9_-]{1,80})[\"']?\s*$", manifest or "", re.M)
        if not title:
            raise ReviewError("SKILL.md 需要 name 字段，使用 1–80 个英文字母、数字、下划线或短横线。")
        desc = re.search(r"^description:[ \t]*(.+)$", manifest, re.M)
        meta = dict(name=title[1],callName=title[1],description=desc[1][:500] if desc else title[1],
                    body=manifest,files=sum(not item.is_dir() for item,_ in output),categoryId="local",category="我的新技能",tags=["导入"],local=True,parts=[])
    if modified:
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as target:
            for path, data in output:
                target.writestr(path,data)
        raw = buffer.getvalue()
        scanner.check(name,raw)
    return raw, notes, meta
