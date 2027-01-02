"""Marg ERP / Tally / Busy / Vyapar stock report parser and diff analyzer."""

from __future__ import annotations

import csv
import io
import re
from datetime import datetime
from typing import Any

from openpyxl import load_workbook

COLUMN_ALIASES = {
    "name": [
        "item name", "product name", "particulars", "medicine name",
        "item description", "description", "brand name", "brand", "name", "item",
    ],
    "generic": [
        "salt", "composition", "generic", "generic salt", "generic name", "formula", "content",
    ],
    "manufacturer": [
        "company", "mfg", "manufacturer", "make", "mfr", "company name",
    ],
    "category": [
        "category", "group", "item group", "schedule", "type",
    ],
    "pack": [
        "pack", "packing", "pack size", "unit", "uom",
    ],
    "batch": [
        "batch", "batch no", "batch no.", "b.no", "b no", "batch number",
    ],
    "mfg_date": [
        "mfg date", "mfg. date", "mfd", "manufacturing date",
    ],
    "expiry": [
        "exp", "expiry", "exp date", "exp. date", "expiry date", "exp.",
    ],
    "qty": [
        "cl. qty", "cl qty", "closing qty", "closing stock", "bal qty", "balance",
        "stock qty", "stock", "qty", "quantity", "available qty", "total qty",
    ],
    "ptr": [
        "ptr", "p.rate", "purchase rate", "pur rate", "pts", "cost",
    ],
    "ptc": [
        "ptc", "s.rate", "sale rate", "selling rate", "rate",
    ],
    "mrp": [
        "mrp", "m.r.p.", "m.r.p", "max retail price",
    ],
    "rx": [
        "rx", "schedule", "rx/otc",
    ],
}

MONTH_MAP = {
    "jan": "01", "feb": "02", "mar": "03", "apr": "04", "may": "05", "jun": "06",
    "jul": "07", "aug": "08", "sep": "09", "oct": "10", "nov": "11", "dec": "12",
}


def _norm_header(cell: Any) -> str:
    if cell is None:
        return ""
    return re.sub(r"\s+", " ", str(cell).strip().lower())


def _find_header_row(rows: list[list[Any]]) -> tuple[int, dict[str, int]]:
    """Find the first row that looks like a Marg/Tally stock table header."""
    best_idx = 0
    best_map: dict[str, int] = {}

    for idx, row in enumerate(rows[:20]):
        col_map: dict[str, int] = {}
        for col_idx, raw in enumerate(row):
            h = _norm_header(raw)
            if not h:
                continue
            for field, aliases in COLUMN_ALIASES.items():
                if field in col_map:
                    continue
                if h in aliases or any(h == a for a in aliases):
                    col_map[field] = col_idx
        if len(col_map) > len(best_map) and "name" in col_map:
            best_idx = idx
            best_map = col_map

    return best_idx, best_map


def normalize_month_year(val: Any, default: str = "2028-06") -> str:
    """Convert Marg date formats (08/27, Aug-2027, 2027-08-31, datetime) to YYYY-MM."""
    if val is None or str(val).strip() == "":
        return default
    if isinstance(val, datetime):
        return val.strftime("%Y-%m")
    s = str(val).strip()

    # YYYY-MM or YYYY-MM-DD
    m = re.match(r"^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$", s)
    if m:
        return f"{m.group(1)}-{int(m.group(2)):02d}"

    # MM/YYYY or MM/YY
    m = re.match(r"^(\d{1,2})[-/](\d{2,4})$", s)
    if m:
        mm = int(m.group(1))
        yy = m.group(2)
        year = f"20{yy}" if len(yy) == 2 else yy
        if 1 <= mm <= 12:
            return f"{year}-{mm:02d}"

    # Mon-YY or Mon-YYYY (e.g. Aug-27, Aug 2027)
    m = re.match(r"^([A-Za-z]{3,9})[-/\s]+(\d{2,4})$", s)
    if m:
        mon = MONTH_MAP.get(m.group(1)[:3].lower())
        yy = m.group(2)
        year = f"20{yy}" if len(yy) == 2 else yy
        if mon:
            return f"{year}-{mon}"

    return default


def infer_category(name: str, raw_cat: str = "") -> str:
    c = (raw_cat or "").lower()
    n = (name or "").lower()
    combined = f"{c} {n}"

    if any(k in combined for k in ["cardiac", "diabet", "telma", "glycomet", "atorva", "ecosprin", "insulin", "metformin", "glimepiride"]):
        return "Cardiac / Diabetic"
    if any(k in combined for k in ["inj", "vial", "ampoule", "penfill", " iv"]):
        return "Injections & Vials"
    if any(k in combined for k in ["syrup", "susp", "liquid", "solution", "gel mint", "elixir"]):
        return "Syrups & Liquids"
    if any(k in combined for k in ["oint", "cream", "gel", "lotion"]):
        return "Ointments & Creams"
    if any(k in combined for k in ["paed", "pediatric", "kid", "drop", "ors"]):
        return "Pediatric"
    return "Tablets & Capsules"


def compute_status(qty: int) -> str:
    if qty <= 0:
        return "Out of Stock"
    if qty <= 5:
        return "Low Stock"
    return "In Stock"


def _parse_float(val: Any, default: float = 0.0) -> float:
    if val is None:
        return default
    cleaned = re.sub(r"[^\d.\-]", "", str(val))
    try:
        return max(0.0, float(cleaned))
    except ValueError:
        return default


def _parse_int(val: Any, default: int = 0) -> int:
    if val is None:
        return default
    # Handle Marg strings like "15+2" or "15.00"
    s = str(val).strip()
    if "+" in s:
        parts = [_parse_float(p, 0) for p in s.split("+")]
        return max(0, int(round(sum(parts))))
    return max(0, int(round(_parse_float(s, float(default)))))


def _is_near_expiry(expiry_ym: str) -> bool:
    try:
        y, m = [int(x) for x in expiry_ym.split("-")[:2]]
        exp = datetime(y, m, 28)
        return (exp - datetime.now()).days <= 90
    except Exception:
        return False


def parse_stock_file(filename: str, content: bytes) -> list[dict[str, Any]]:
    """Parse a Marg ERP / Tally / Vyapar .csv or .xlsx stock report into normalized items."""
    lower = filename.lower()
    rows: list[list[Any]] = []

    if lower.endswith((".xlsx", ".xlsm")):
        wb = load_workbook(io.BytesIO(content), data_only=True, read_only=True)
        ws = wb.active
        for r in ws.iter_rows(values_only=True):
            rows.append(list(r))
    else:
        text = content.decode("utf-8-sig", errors="replace")
        reader = csv.reader(io.StringIO(text))
        rows = [r for r in reader]

    if not rows:
        raise ValueError("Uploaded file is empty.")

    header_idx, col_map = _find_header_row(rows)
    if "name" not in col_map:
        raise ValueError(
            "Could not detect an Item/Product Name column. Ensure the report has headers like 'Item Name', 'Cl. Qty', 'Batch', 'Exp', 'MRP'."
        )

    parsed: list[dict[str, Any]] = []
    for row in rows[header_idx + 1 :]:
        if not row or col_map["name"] >= len(row):
            continue
        raw_name = str(row[col_map["name"]] or "").strip()
        if not raw_name or raw_name.lower() in {"total", "grand total", "sub total"}:
            continue

        def get_col(key: str, default: Any = "") -> Any:
            cidx = col_map.get(key)
            if cidx is None or cidx >= len(row):
                return default
            return row[cidx]

        qty = _parse_int(get_col("qty", 0), 0)
        mrp = _parse_float(get_col("mrp", 0.0), 0.0)
        ptr = _parse_float(get_col("ptr", 0.0), 0.0)
        ptc = _parse_float(get_col("ptc", 0.0), 0.0)
        if mrp > 0 and ptr == 0:
            ptr = round(mrp * 0.78, 2)
        if mrp > 0 and ptc == 0:
            ptc = round(mrp * 0.90, 2)

        raw_cat = str(get_col("category", "") or "").strip()
        raw_rx = str(get_col("rx", "") or "").strip().lower()
        is_rx = raw_rx not in {"otc", "false", "no", "general"}

        parsed.append({
            "brandName": raw_name,
            "name": raw_name,
            "genericName": str(get_col("generic", "") or "").strip(),
            "manufacturer": str(get_col("manufacturer", "") or "").strip(),
            "category": infer_category(raw_name, raw_cat),
            "packSize": str(get_col("pack", "") or "").strip() or "Strip of 10",
            "batchNo": str(get_col("batch", "") or "").strip() or "MARG-2026",
            "mfgDate": normalize_month_year(get_col("mfg_date"), "2026-06"),
            "expiryDate": normalize_month_year(get_col("expiry"), "2028-06"),
            "qty": qty,
            "status": compute_status(qty),
            "ptr": ptr,
            "ptc": ptc,
            "mrp": mrp,
            "rx": is_rx,
        })

    if not parsed:
        raise ValueError("No valid medicine rows found below the header row.")

    return parsed


def analyze_marg_diff(
    existing_medicines: list[dict[str, Any]],
    imported_rows: list[dict[str, Any]],
) -> dict[str, Any]:
    """Compare imported Marg report rows against current store inventory."""
    existing_by_key: dict[str, dict[str, Any]] = {}
    for m in existing_medicines:
        key = (m.get("brandName") or m.get("name") or "").strip().lower()
        if key:
            existing_by_key[key] = m

    updated_items = []
    new_items = []
    unchanged_count = 0
    near_expiry_alerts = []
    out_of_stock_items = []

    merged_map: dict[str, dict[str, Any]] = {
        k: dict(v) for k, v in existing_by_key.items()
    }

    for row in imported_rows:
        key = row["brandName"].strip().lower()
        if _is_near_expiry(row["expiryDate"]):
            near_expiry_alerts.append({
                "name": row["brandName"],
                "batchNo": row["batchNo"],
                "expiryDate": row["expiryDate"],
                "qty": row["qty"],
            })
        if row["qty"] <= 0:
            out_of_stock_items.append(row["brandName"])

        if key in existing_by_key:
            old = existing_by_key[key]
            old_qty = int(old.get("qty") or 0)
            new_qty = int(row["qty"])
            delta = new_qty - old_qty

            merged = dict(old)
            merged["qty"] = new_qty
            merged["status"] = compute_status(new_qty)
            merged["batchNo"] = row["batchNo"] or old.get("batchNo", "")
            merged["mfgDate"] = row["mfgDate"] or old.get("mfgDate", "")
            merged["expiryDate"] = row["expiryDate"] or old.get("expiryDate", "")
            if row["mrp"] > 0:
                merged["mrp"] = row["mrp"]
                merged["ptr"] = row["ptr"]
                merged["ptc"] = row["ptc"]
            if row["genericName"]:
                merged["genericName"] = row["genericName"]
            if row["manufacturer"]:
                merged["manufacturer"] = row["manufacturer"]
            if row["packSize"]:
                merged["packSize"] = row["packSize"]

            merged_map[key] = merged
            if delta != 0 or row["batchNo"] != old.get("batchNo") or row["expiryDate"] != old.get("expiryDate"):
                updated_items.append({
                    "name": row["brandName"],
                    "oldQty": old_qty,
                    "newQty": new_qty,
                    "delta": delta,
                    "batchNo": merged["batchNo"],
                    "expiryDate": merged["expiryDate"],
                    "mrp": merged["mrp"],
                    "status": merged["status"],
                })
            else:
                unchanged_count += 1
        else:
            new_entry = {
                "id": f"marg_{len(merged_map) + 1}_{abs(hash(key)) % 10000}",
                "rx": row["rx"],
                "name": row["brandName"],
                "brandName": row["brandName"],
                "genericName": row["genericName"] or "Generic Formulation",
                "manufacturer": row["manufacturer"] or "Standard Pharma",
                "category": row["category"],
                "packSize": row["packSize"],
                "batchNo": row["batchNo"],
                "mfgDate": row["mfgDate"],
                "expiryDate": row["expiryDate"],
                "qty": row["qty"],
                "status": compute_status(row["qty"]),
                "ptr": row["ptr"],
                "ptc": row["ptc"],
                "mrp": row["mrp"],
            }
            merged_map[key] = new_entry
            new_items.append({
                "name": new_entry["brandName"],
                "qty": new_entry["qty"],
                "batchNo": new_entry["batchNo"],
                "expiryDate": new_entry["expiryDate"],
                "mrp": new_entry["mrp"],
                "category": new_entry["category"],
            })

    return {
        "summary": {
            "totalInReport": len(imported_rows),
            "updatedCount": len(updated_items),
            "newCount": len(new_items),
            "unchangedCount": unchanged_count,
            "nearExpiryCount": len(near_expiry_alerts),
            "outOfStockCount": len(out_of_stock_items),
        },
        "updatedItems": updated_items,
        "newItems": new_items,
        "nearExpiryAlerts": near_expiry_alerts,
        "mergedMedicines": list(merged_map.values()),
    }
