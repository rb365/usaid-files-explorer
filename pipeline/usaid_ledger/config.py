from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
FILES = DATA / "files"
CACHE = DATA / "cache"
INDEX_DIR = DATA / "index"
DB_PATH = DATA / "ledger.duckdb"
PARQUET = DATA / "parquet"

USAID_HOME = "https://www.usaid.gov/"
USAID_ORIGIN = "https://www.usaid.gov"

# USAspending search cannot see obligations dated before this day.
AWARD_WINDOW_START = "2007-10-01"
AWARD_WINDOW_END = "2026-09-30"
AWARDING_AGENCY = "Agency for International Development"

# Alias and exact-name matches at or above this score are included in money totals.
# Identifier matches (award id, UEI) are always included. Lower scores are stored
# and shown, and they are left out of summed obligations.
TOTALS_CONFIDENCE = 0.85
