"""
utils/meta_token_helper.py
═══════════════════════════════════════════════════════════════
Casha AI CMO – Meta Page Token Helper
Mengotomasi seluruh alur mendapatkan Meta Page Access Token
yang "abadi" (tidak expired) untuk bot Instagram.

Flow:
  Langkah 1 – Siapkan: APP_ID, APP_SECRET, USER_ACCESS_TOKEN
  Langkah 2 – Tukar User Token → Long-Lived User Token (60 hari)
  Langkah 3 – Tukar Long-Lived User Token → Page Token (never expired)
  Langkah 4 – Verifikasi: cek expiry token
  Langkah 5 – Simpan otomatis ke .env

Usage:
  python utils/meta_token_helper.py              → mode interaktif (wizard)
  python utils/meta_token_helper.py exchange     → tukar token (dari .env)
  python utils/meta_token_helper.py pages        → list semua page
  python utils/meta_token_helper.py verify       → verifikasi META_ACCESS_TOKEN di .env
  python utils/meta_token_helper.py whoami       → info akun dari token aktif

Env yang dibutuhkan (isi di .env):
  META_APP_ID         – App ID dari Meta for Developers
  META_APP_SECRET     – App Secret dari Meta for Developers
  META_USER_TOKEN     – Short-lived User Access Token (dari Graph API Explorer)
                        Permission: pages_manage_posts, pages_read_engagement, pages_show_list
═══════════════════════════════════════════════════════════════
"""

from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional

import requests
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.rule import Rule
from rich import box

# ── Bootstrap dotenv ─────────────────────────────────────────
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # python-dotenv opsional

console = Console()

_GRAPH_BASE = "https://graph.facebook.com/v20.0"
_DEBUGGER_URL = "https://developers.facebook.com/tools/debug/accesstoken/?access_token="


# ═══════════════════════════════════════════════════════════════
# Helpers
# ═══════════════════════════════════════════════════════════════

def _env(key: str, required: bool = True, prompt_label: str = "") -> str:
    """Ambil dari env, atau tanya interaktif jika kosong."""
    val = os.getenv(key, "").strip()
    if not val and required:
        label = prompt_label or key
        val = console.input(f"  [cyan]→ Masukkan {label}:[/cyan] ").strip()
        if not val:
            console.print(f"  [red]✗[/red] {key} wajib diisi. Abort.")
            sys.exit(1)
    return val


def _get(url: str, params: dict) -> dict:
    """GET request ke Graph API dengan error handling yang baik."""
    try:
        resp = requests.get(url, params=params, timeout=30)
        data = resp.json()
        if "error" in data:
            err = data["error"]
            console.print(f"\n  [red]✗ Meta API Error:[/red] [{err.get('code')}] {err.get('message')}")
            console.print(f"  [dim]Type: {err.get('type')} | Subcode: {err.get('error_subcode', '-')}[/dim]")
            sys.exit(1)
        return data
    except requests.exceptions.RequestException as e:
        console.print(f"\n  [red]✗ Network Error:[/red] {e}")
        sys.exit(1)


def _update_env_file(key: str, value: str, env_path: Path = Path(".env")) -> bool:
    """Update atau tambahkan key=value di file .env secara aman."""
    if not env_path.exists():
        console.print(f"  [yellow]⚠[/yellow] File .env tidak ditemukan, tidak bisa auto-save.")
        return False

    content = env_path.read_text(encoding="utf-8")
    pattern = rf"^{re.escape(key)}=.*$"

    if re.search(pattern, content, flags=re.MULTILINE):
        # Update existing key
        new_content = re.sub(pattern, f"{key}={value}", content, flags=re.MULTILINE)
    else:
        # Append to end of file
        new_content = content.rstrip("\n") + f"\n{key}={value}\n"

    env_path.write_text(new_content, encoding="utf-8")
    return True


# ═══════════════════════════════════════════════════════════════
# Core Functions
# ═══════════════════════════════════════════════════════════════

def exchange_to_long_lived(app_id: str, app_secret: str, short_token: str) -> str:
    """
    Langkah 2: Tukar Short-Lived User Token → Long-Lived User Token (60 hari).
    Ref: https://developers.facebook.com/docs/facebook-login/access-tokens/refreshing/
    """
    console.print("\n  [dim]⏳ Menukar ke Long-Lived User Token (60 hari)...[/dim]")
    data = _get(
        f"{_GRAPH_BASE}/oauth/access_token",
        {
            "grant_type": "fb_exchange_token",
            "client_id": app_id,
            "client_secret": app_secret,
            "fb_exchange_token": short_token,
        },
    )
    ll_token = data.get("access_token", "")
    expires_in = data.get("expires_in")
    if not ll_token:
        console.print("  [red]✗[/red] Gagal mendapatkan Long-Lived Token. Response:", data)
        sys.exit(1)

    try:
        days = int(expires_in) // 86400
        console.print(f"  [green]✓[/green] Long-Lived User Token didapat! Expires in: ~{days} hari")
    except (TypeError, ValueError):
        console.print(f"  [green]✓[/green] Long-Lived User Token didapat!")
    return ll_token


def get_pages(long_lived_token: str) -> list[dict]:
    """
    Langkah 3a: Ambil daftar Page yang dikelola beserta Page Access Token-nya.
    """
    console.print("\n  [dim]⏳ Mengambil daftar Facebook Page...[/dim]")
    data = _get(
        f"{_GRAPH_BASE}/me/accounts",
        {"access_token": long_lived_token},
    )
    pages = data.get("data", [])
    if not pages:
        console.print("  [yellow]⚠[/yellow] Tidak ada Page ditemukan. Pastikan akun memiliki Facebook Page.")
        sys.exit(1)
    return pages


def verify_token(token: str) -> dict:
    """
    Langkah 4: Verifikasi token via debug_token endpoint.
    Membutuhkan App Access Token (app_id|app_secret).
    """
    app_id = os.getenv("META_APP_ID", "").strip()
    app_secret = os.getenv("META_APP_SECRET", "").strip()

    if not app_id or not app_secret:
        # Fallback: gunakan token itu sendiri sebagai input_token (terbatas)
        input_token_param = token
        access_token_param = token
    else:
        input_token_param = token
        access_token_param = f"{app_id}|{app_secret}"

    data = _get(
        f"{_GRAPH_BASE}/debug_token",
        {
            "input_token": input_token_param,
            "access_token": access_token_param,
        },
    )
    return data.get("data", data)


def get_instagram_account_id(page_token: str, page_id: str) -> Optional[str]:
    """Ambil Instagram Business Account ID yang terhubung ke Facebook Page."""
    data = _get(
        f"{_GRAPH_BASE}/{page_id}",
        {
            "fields": "instagram_business_account",
            "access_token": page_token,
        },
    )
    ig = data.get("instagram_business_account", {})
    return ig.get("id")


# ═══════════════════════════════════════════════════════════════
# Display
# ═══════════════════════════════════════════════════════════════

def _display_pages(pages: list[dict]) -> None:
    """Tampilkan daftar page dalam tabel yang rapi."""
    table = Table(
        title="📄 Facebook Pages yang Kamu Kelola",
        box=box.ROUNDED,
        border_style="#1877F2",
        header_style="bold #1877F2",
        show_lines=True,
    )
    table.add_column("#", width=4, justify="right")
    table.add_column("Nama Page", min_width=20)
    table.add_column("Page ID", width=20)
    table.add_column("Kategori", width=18)
    table.add_column("Tasks", min_width=20)

    for i, page in enumerate(pages, 1):
        tasks = ", ".join(page.get("tasks", []))
        table.add_row(
            str(i),
            f"[bold]{page.get('name', '-')}[/bold]",
            page.get("id", "-"),
            page.get("category", "-"),
            f"[dim]{tasks}[/dim]",
        )
    console.print()
    console.print(table)


def _display_token_info(info: dict) -> None:
    """Tampilkan hasil verifikasi token secara visual."""
    console.print()

    # Expiry check
    expires_at = info.get("expires_at", 0)
    is_valid = info.get("is_valid", False)
    token_type = info.get("type", "?")
    app_id = info.get("app_id", "?")
    scopes = info.get("scopes", [])

    if expires_at == 0:
        expiry_str = "[bold green]♾  NEVER (Abadi!)[/bold green]"
        expiry_note = "✅ Token Page ini tidak akan expired."
    else:
        expiry_dt = datetime.fromtimestamp(expires_at)
        days_left = (expiry_dt - datetime.now()).days
        expiry_str = f"[yellow]{expiry_dt.strftime('%d %b %Y %H:%M')}[/yellow] (~{days_left} hari lagi)"
        expiry_note = "⚠️  Token ini masih sementara."

    valid_str = "[green]✓ VALID[/green]" if is_valid else "[red]✗ TIDAK VALID[/red]"

    panel_content = (
        f"[bold]Status:[/bold]     {valid_str}\n"
        f"[bold]Tipe Token:[/bold] {token_type}\n"
        f"[bold]App ID:[/bold]     {app_id}\n"
        f"[bold]Expires:[/bold]    {expiry_str}\n"
        f"[bold]Scopes:[/bold]     [dim]{', '.join(scopes) if scopes else 'N/A'}[/dim]\n\n"
        f"[italic dim]{expiry_note}[/italic dim]"
    )

    console.print(Panel(
        panel_content,
        title="🔍 Token Verification",
        border_style="#1877F2" if is_valid else "red",
        padding=(1, 2),
    ))


# ═══════════════════════════════════════════════════════════════
# Wizard (Mode Interaktif)
# ═══════════════════════════════════════════════════════════════

def run_wizard() -> None:
    """Mode interaktif: jalankan semua langkah secara berurutan."""
    console.print()
    console.print(Panel(
        "[bold #1877F2]🔑 Meta Page Token Helper[/bold #1877F2]\n\n"
        "[dim]Wizard ini akan memandu kamu mendapatkan\n"
        "[bold]Page Access Token yang tidak pernah expired[/bold] (abadi)\n"
        "untuk keperluan bot Instagram Casha AI CMO.[/dim]",
        border_style="#1877F2",
        padding=(1, 2),
    ))

    # ── Langkah 1: Kumpulkan credential ──────────────────────
    console.print()
    console.print(Rule("[bold]📋 Langkah 1 – Credential Meta for Developers[/bold]", style="#1877F2"))
    console.print(
        "\n  Dapatkan dari: [link=https://developers.facebook.com/apps]https://developers.facebook.com/apps[/link]\n"
        "  User Token dari: [link=https://developers.facebook.com/tools/explorer]Graph API Explorer[/link]\n"
        "  [dim]Permission yang harus dicentang: pages_manage_posts, pages_read_engagement, pages_show_list[/dim]\n"
    )

    app_id     = _env("META_APP_ID",     prompt_label="App ID")
    app_secret = _env("META_APP_SECRET", prompt_label="App Secret")
    user_token = _env("META_USER_TOKEN", required=False, prompt_label="Short-Lived User Access Token")

    if not user_token:
        # Coba ambil dari META_ACCESS_TOKEN yang sudah ada
        user_token = os.getenv("META_ACCESS_TOKEN", "").strip()
        if user_token:
            console.print(f"  [dim]→ Menggunakan META_ACCESS_TOKEN yang ada di .env[/dim]")
        else:
            console.print("  [red]✗[/red] Tidak ada User Token. Set META_USER_TOKEN di .env atau masukkan secara manual.")
            sys.exit(1)

    # ── Langkah 2: Long-Lived User Token ─────────────────────
    console.print()
    console.print(Rule("[bold]⏳ Langkah 2 – Long-Lived User Token (60 hari)[/bold]", style="#1877F2"))
    ll_token = exchange_to_long_lived(app_id, app_secret, user_token)
    console.print(f"\n  [bold]Long-Lived Token:[/bold]")
    console.print(f"  [dim]{ll_token[:60]}...{ll_token[-10:]}[/dim]")

    # ── Langkah 3: Dapatkan Page Token ───────────────────────
    console.print()
    console.print(Rule("[bold]📄 Langkah 3 – Page Access Token (Abadi)[/bold]", style="#1877F2"))
    pages = get_pages(ll_token)
    _display_pages(pages)

    # Pilih page
    if len(pages) == 1:
        selected = pages[0]
        console.print(f"\n  [dim]→ Otomatis memilih satu-satunya page: [bold]{selected['name']}[/bold][/dim]")
    else:
        while True:
            choice = console.input(f"\n  [cyan]→ Pilih nomor Page (1-{len(pages)}):[/cyan] ").strip()
            if choice.isdigit() and 1 <= int(choice) <= len(pages):
                selected = pages[int(choice) - 1]
                break
            console.print("  [yellow]Input tidak valid, coba lagi.[/yellow]")

    page_token = selected.get("access_token", "")
    page_id    = selected.get("id", "")
    page_name  = selected.get("name", "")

    console.print(f"\n  [green]✓[/green] Page dipilih: [bold]{page_name}[/bold] (ID: {page_id})")

    # ── Langkah 4: Verifikasi ─────────────────────────────────
    console.print()
    console.print(Rule("[bold]🔍 Langkah 4 – Verifikasi Token[/bold]", style="#1877F2"))
    token_info = verify_token(page_token)
    _display_token_info(token_info)

    # Ambil Instagram Business Account ID
    console.print("  [dim]⏳ Mencari Instagram Business Account terhubung...[/dim]")
    ig_id = get_instagram_account_id(page_token, page_id)
    if ig_id:
        console.print(f"  [green]✓[/green] Instagram Business Account ID: [bold]{ig_id}[/bold]")
    else:
        console.print("  [yellow]⚠[/yellow] Tidak ditemukan IG Business Account yang terhubung ke page ini.")
        console.print("  [dim]→ Pastikan akun IG sudah dikonversi ke Business dan dihubungkan ke Facebook Page.[/dim]")

    # ── Langkah 5: Auto-save ke .env ─────────────────────────
    console.print()
    console.print(Rule("[bold]💾 Langkah 5 – Simpan ke .env[/bold]", style="#1877F2"))

    save = console.input("\n  [cyan]→ Simpan token ke .env secara otomatis? (y/N):[/cyan] ").strip().lower()
    if save == "y":
        env_path = Path(".env")
        keys_saved = []

        if _update_env_file("META_ACCESS_TOKEN", page_token, env_path):
            keys_saved.append("META_ACCESS_TOKEN")
        if _update_env_file("META_PAGE_ID", page_id, env_path):
            keys_saved.append("META_PAGE_ID")
        if ig_id and _update_env_file("INSTAGRAM_BUSINESS_ACCOUNT_ID", ig_id, env_path):
            keys_saved.append("INSTAGRAM_BUSINESS_ACCOUNT_ID")
        if _update_env_file("META_APP_ID", app_id, env_path):
            keys_saved.append("META_APP_ID")
        if _update_env_file("META_APP_SECRET", app_secret, env_path):
            keys_saved.append("META_APP_SECRET")

        console.print(f"  [green]✓[/green] Disimpan: {', '.join(keys_saved)}")
    else:
        # Tampilkan manual
        console.print()
        console.print(Panel(
            "[bold]Salin baris berikut ke file .env kamu:[/bold]\n\n"
            f"META_ACCESS_TOKEN={page_token}\n"
            f"META_PAGE_ID={page_id}\n"
            + (f"INSTAGRAM_BUSINESS_ACCOUNT_ID={ig_id}\n" if ig_id else "")
            + f"META_APP_ID={app_id}\n"
            f"META_APP_SECRET={app_secret}",
            border_style="green",
            padding=(1, 2),
        ))

    # ── Summary ───────────────────────────────────────────────
    console.print()
    console.print(Panel(
        "[bold green]🎉 Selesai! Token Page kamu sudah siap.[/bold green]\n\n"
        f"[bold]Page:[/bold] {page_name}\n"
        f"[bold]Page ID:[/bold] {page_id}\n"
        + (f"[bold]IG Account ID:[/bold] {ig_id}\n" if ig_id else "")
        + f"\n[dim]Verifikasi manual: {_DEBUGGER_URL}{page_token[:30]}...[/dim]\n\n"
        "Bot Instagram Casha AI CMO siap digunakan! 🚀",
        border_style="green",
        padding=(1, 2),
    ))


# ═══════════════════════════════════════════════════════════════
# CLI Commands
# ═══════════════════════════════════════════════════════════════

def cmd_exchange() -> None:
    """Tukar token dari credential yang ada di .env."""
    app_id     = _env("META_APP_ID",     prompt_label="App ID")
    app_secret = _env("META_APP_SECRET", prompt_label="App Secret")
    user_token = os.getenv("META_USER_TOKEN") or os.getenv("META_ACCESS_TOKEN", "")
    if not user_token:
        user_token = console.input("  [cyan]→ Masukkan User Access Token:[/cyan] ").strip()

    ll_token = exchange_to_long_lived(app_id, app_secret, user_token)
    pages = get_pages(ll_token)
    _display_pages(pages)

    console.print("\n[bold]Page Access Tokens:[/bold]")
    for page in pages:
        console.print(f"  [bold]{page['name']}[/bold] ({page['id']}):")
        console.print(f"  [green]{page['access_token']}[/green]\n")


def cmd_pages() -> None:
    """List semua page dari token yang aktif di .env."""
    token = os.getenv("META_ACCESS_TOKEN", "").strip()
    if not token:
        token = console.input("  [cyan]→ Masukkan Long-Lived User / Page Token:[/cyan] ").strip()

    pages = get_pages(token)
    _display_pages(pages)


def cmd_verify() -> None:
    """Verifikasi META_ACCESS_TOKEN yang ada di .env."""
    token = _env("META_ACCESS_TOKEN", prompt_label="Access Token yang ingin diverifikasi")
    console.print(f"\n  [dim]Memverifikasi token: {token[:30]}...[/dim]")
    info = verify_token(token)
    _display_token_info(info)
    console.print(f"\n  [dim]🔗 Cek manual di: {_DEBUGGER_URL}[/dim]")


def cmd_whoami() -> None:
    """Ambil info akun dari token aktif."""
    token = _env("META_ACCESS_TOKEN", prompt_label="Access Token")
    data = _get(
        f"{_GRAPH_BASE}/me",
        {"fields": "id,name,email", "access_token": token},
    )
    console.print()
    console.print(Panel(
        f"[bold]Nama:[/bold]  {data.get('name', '-')}\n"
        f"[bold]ID:[/bold]    {data.get('id', '-')}\n"
        f"[bold]Email:[/bold] {data.get('email', '-')}",
        title="👤 Akun Meta",
        border_style="#1877F2",
        padding=(1, 2),
    ))


# ═══════════════════════════════════════════════════════════════
# Entry Point
# ═══════════════════════════════════════════════════════════════

_HELP = """
[bold]Meta Page Token Helper[/bold] – Casha AI CMO

[bold cyan]Commands:[/bold cyan]
  [green](kosong)[/green]     → Jalankan wizard interaktif (semua langkah otomatis)
  [green]exchange[/green]     → Tukar token dari credential .env
  [green]pages[/green]        → Tampilkan daftar Facebook Page
  [green]verify[/green]       → Verifikasi token yang ada di .env
  [green]whoami[/green]       → Info akun dari token aktif

[bold cyan]Env Variables:[/bold cyan]
  META_APP_ID          – App ID dari Meta for Developers
  META_APP_SECRET      – App Secret
  META_USER_TOKEN      – Short-lived User Access Token (dari Graph API Explorer)
  META_ACCESS_TOKEN    – Token aktif (akan diupdate oleh wizard)

[bold cyan]Contoh:[/bold cyan]
  python utils/meta_token_helper.py
  python utils/meta_token_helper.py verify
  python utils/meta_token_helper.py exchange
"""

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "wizard"

    if cmd in ("wizard", ""):
        run_wizard()
    elif cmd == "exchange":
        cmd_exchange()
    elif cmd == "pages":
        cmd_pages()
    elif cmd == "verify":
        cmd_verify()
    elif cmd == "whoami":
        cmd_whoami()
    elif cmd in ("help", "--help", "-h"):
        console.print(_HELP)
    else:
        console.print(f"[red]✗[/red] Command tidak dikenal: [bold]{cmd}[/bold]")
        console.print(_HELP)
        sys.exit(1)
