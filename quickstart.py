import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "vgenv-python"))
from vgenv.cli import run

if __name__ == "__main__":
    if len(sys.argv) != 1 and (len(sys.argv) != 3 or sys.argv[1] != "--submit"):
        raise SystemExit("Usage: python quickstart.py [--submit KEY]")
    run(["generate", "--wait", *sys.argv[1:]])
