import paramiko
import sys
import time
import io

# Force UTF-8 output on Windows consoles
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

HOST = "192.168.0.107"
USERNAME = "root"
PASSWORD = "tkdwns@1"
APP_PATH = "/var/www/bicycle-repair/app.py"

def run_command(ssh, command, timeout=30):
    print(f"\n[CMD] {command}")
    stdin, stdout, stderr = ssh.exec_command(command, timeout=timeout)
    out = stdout.read().decode("utf-8", errors="replace")
    err = stderr.read().decode("utf-8", errors="replace")
    exit_code = stdout.channel.recv_exit_status()
    if out:
        print(f"[OUT] {out.strip()}")
    if err:
        print(f"[ERR] {err.strip()}")
    print(f"[EXIT CODE] {exit_code}")
    return out, err, exit_code

def main():
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    print(f"Connecting to {HOST} as {USERNAME}...")
    try:
        ssh.connect(
            HOST,
            username=USERNAME,
            password=PASSWORD,
            allow_agent=False,
            look_for_keys=False,
            timeout=15
        )
        print("[OK] Connected successfully.")
    except Exception as e:
        print(f"[FAIL] Connection error: {e}")
        sys.exit(1)

    # ── Step 1: Check if flask-cors is installed ──────────────────────────────
    print("\n=== Step 1: Checking flask-cors ===")
    out, err, code = run_command(ssh, "pip3 show flask-cors")

    # ── Step 2: Install flask-cors if missing ─────────────────────────────────
    if code != 0:
        print("\n=== Step 2: Installing flask-cors ===")

        # First, try to find the virtualenv the app actually uses
        out_venv, _, _ = run_command(
            ssh,
            "find /var/www/bicycle-repair /opt /home -maxdepth 4 -name 'pip' -o -name 'pip3' 2>/dev/null | grep -v __pycache__ | head -5"
        )
        venv_pip = None
        for candidate in out_venv.strip().splitlines():
            candidate = candidate.strip()
            if "venv" in candidate or "env" in candidate or "/opt/" in candidate:
                venv_pip = candidate
                break

        if venv_pip:
            print(f"[INFO] Found venv pip: {venv_pip}")
            install_cmd = f"{venv_pip} install flask-cors"
        else:
            # Fall back to system pip with --break-system-packages
            install_cmd = "pip3 install flask-cors --break-system-packages"

        out, err, code = run_command(ssh, install_cmd, timeout=120)
        if code != 0:
            # Last resort: try pip3 install in user scope
            print("[INFO] Trying --user install as fallback...")
            out, err, code = run_command(
                ssh, "pip3 install flask-cors --user", timeout=120
            )
        if code != 0:
            print("[FAIL] Could not install flask-cors.")
            ssh.close()
            sys.exit(1)
        print("[OK] flask-cors installed.")
    else:
        print("[OK] flask-cors is already installed.")

    # ── Step 3: Read current app.py ───────────────────────────────────────────
    print(f"\n=== Step 3: Reading {APP_PATH} ===")
    out, err, code = run_command(ssh, f"cat {APP_PATH}")
    if code != 0:
        print(f"[FAIL] Could not read {APP_PATH}.")
        ssh.close()
        sys.exit(1)
    original_content = out
    print(f"[OK] Read {len(original_content.splitlines())} lines.")

    # ── Step 4: Add CORS support ──────────────────────────────────────────────
    print("\n=== Step 4: Adding CORS support ===")

    cors_import = "from flask_cors import CORS"
    cors_init   = 'CORS(app, resources={r"/*": {"origins": "*"}})'
    trigger     = "app = Flask(__name__)"

    if cors_import in original_content and cors_init in original_content:
        print("[OK] CORS lines already present — no modification needed.")
        modified_content = original_content
    elif trigger not in original_content:
        print(f"[FAIL] Could not find '{trigger}' in app.py. Cannot inject CORS lines.")
        ssh.close()
        sys.exit(1)
    else:
        lines = original_content.splitlines(keepends=True)
        new_lines = []
        inserted = False
        for line in lines:
            new_lines.append(line)
            if not inserted and trigger in line:
                new_lines.append(cors_import + "\n")
                new_lines.append(cors_init + "\n")
                inserted = True
        modified_content = "".join(new_lines)
        print("[OK] CORS lines injected after 'app = Flask(__name__)'.")

    # ── Step 5: Save modified app.py ──────────────────────────────────────────
    print(f"\n=== Step 5: Saving {APP_PATH} ===")
    sftp = ssh.open_sftp()
    try:
        with sftp.open(APP_PATH, "w") as remote_file:
            remote_file.write(modified_content)
        print("[OK] File saved successfully.")
    except Exception as e:
        print(f"[FAIL] Could not write file: {e}")
        sftp.close()
        ssh.close()
        sys.exit(1)
    finally:
        sftp.close()

    # Verify what was written
    out, err, code = run_command(ssh, f"head -20 {APP_PATH}")

    # ── Step 6: Restart gunicorn ──────────────────────────────────────────────
    print("\n=== Step 6: Restarting gunicorn ===")

    # Try systemctl first
    out, err, code = run_command(ssh, "systemctl restart gunicorn", timeout=30)
    if code == 0:
        print("[OK] gunicorn restarted via systemctl.")
    else:
        print("[INFO] systemctl restart failed or not available. Trying HUP signal...")
        out_pid, err_pid, code_pid = run_command(
            ssh, 'pgrep -f "gunicorn.*5001" | head -1'
        )
        pid = out_pid.strip()
        if pid:
            out2, err2, code2 = run_command(ssh, f"kill -HUP {pid}", timeout=10)
            if code2 == 0:
                print(f"[OK] Sent HUP to gunicorn PID {pid}.")
            else:
                print(f"[WARN] Could not send HUP to PID {pid}: {err2.strip()}")
        else:
            print("[WARN] No gunicorn process found on port 5001.")
            # Try any gunicorn process
            out3, err3, code3 = run_command(ssh, "pgrep -f gunicorn | head -1")
            pid2 = out3.strip()
            if pid2:
                run_command(ssh, f"kill -HUP {pid2}", timeout=10)
                print(f"[OK] Sent HUP to gunicorn PID {pid2}.")
            else:
                print("[WARN] No gunicorn process found at all.")

    # ── Step 7: Verify gunicorn is running ────────────────────────────────────
    print("\n=== Step 7: Verifying gunicorn is running ===")
    time.sleep(2)

    out, err, code = run_command(ssh, "systemctl status gunicorn --no-pager 2>/dev/null || ps aux | grep gunicorn | grep -v grep")
    if "gunicorn" in out or "active" in out.lower():
        print("[OK] gunicorn appears to be running.")
    else:
        print("[WARN] Could not confirm gunicorn is running — check manually.")

    # Also check if port 5001 is listening
    out_port, err_port, code_port = run_command(
        ssh, "ss -tlnp 2>/dev/null | grep 5001 || netstat -tlnp 2>/dev/null | grep 5001"
    )
    if "5001" in out_port:
        print("[OK] Port 5001 is listening.")
    else:
        print("[INFO] Port 5001 not detected in socket list (may use a different port).")

    ssh.close()
    print("\n=== All tasks completed ===")

if __name__ == "__main__":
    main()
