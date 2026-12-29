
import json
import re
import sys

BLOCKED_PATTERNS = [
    r"\brm\s+-rf\s+/(?:\s|$)",
    r"\bgit\s+push\b[^\n]*(?:--force\b|--force-with-lease\b|-f\b)",
    r"\bgit\s+reset\s+--hard\b",
    r"\bgit\s+clean\s+-[a-zA-Z]*f[a-zA-Z]*\b",
    r"\bDROP\s+DATABASE\b",
    r"\bDROP\s+TABLE\b",
    r"\bTRUNCATE\s+TABLE\b",
    r"\bdocker\s+system\s+prune\b",
]

def main():
    try:
        data = json.load(sys.stdin)
        command = data.get("tool_input", {}).get("command", "")

        for pattern in BLOCKED_PATTERNS:
            if re.search(pattern, command, re.IGNORECASE):
                print(
                    "Blocked: potentially destructive command. "
                    "Ask the user to perform or approve a safer alternative.",
                    file=sys.stderr
                )
                sys.exit(2)

        sys.exit(0)

    except Exception as error:
        print(f"Security hook error: {error}", file=sys.stderr)
        sys.exit(2)

if __name__ == "__main__":
    main()
