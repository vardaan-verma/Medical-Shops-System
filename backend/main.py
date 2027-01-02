"""FastAPI backend for UP FSDA Pharmacy Portal & Marg ERP Stock Report Analyzer (Render-ready)."""

from __future__ import annotations

import json
import os
import time
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from marg_parser import analyze_marg_diff, parse_stock_file
import neon_store

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

ADMIN_USER = os.getenv("ADMIN_USER", "admin_1")
ADMIN_PASS = os.getenv("ADMIN_PASS", "7017")
IST = timezone(timedelta(hours=5, minutes=30))

app = FastAPI(title="UP FSDA Pharmacy Compliance API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def ist_timestamp() -> str:
    return datetime.now(IST).strftime("%d %b %Y, %I:%M %p IST")


def _data_path(filename: str) -> str:
    return os.path.join(DATA_DIR, filename)


def _read_json(filename: str, fallback: dict[str, Any]) -> dict[str, Any]:
    path = _data_path(filename)
    if not os.path.exists(path):
        _write_json(filename, fallback)
        return fallback
    with open(path, "r", encoding="utf-8-sig") as f:
        return json.load(f)


def _write_json(filename: str, data: dict[str, Any]) -> None:
    path = _data_path(filename)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def _public_base_url(request: Request) -> str:
    base = str(request.base_url).rstrip("/")
    proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip().lower()
    if proto == "https" and base.startswith("http://"):
        base = "https://" + base[len("http://"):]
    return base


def _read_state(key: str, filename: str, fallback: dict[str, Any]) -> dict[str, Any]:
    return neon_store.read_state(key, filename, fallback, _read_json)


def _write_state(key: str, filename: str, data: dict[str, Any]) -> None:
    neon_store.write_state(key, filename, data, _write_json)


@app.get("/")
def root() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "UP FSDA Pharmacy Compliance Backend",
        "health": "/api/health",
        "portal": "/api/portal",
        "timeIST": ist_timestamp(),
    }


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "up-fsda-pharmacy-backend",
        "postgres": neon_store.has_postgres(),
        "objectStorage": neon_store.has_object_storage(),
        "bucket": neon_store.NEON_STORAGE_BUCKET if neon_store.has_object_storage() else None,
        "timeIST": ist_timestamp(),
    }


@app.post("/api/login")
async def login(request: Request) -> dict[str, Any]:
    body = await request.json()
    uid = str(body.get("userId", "")).strip()
    pwd = str(body.get("password", ""))
    if uid == ADMIN_USER and pwd == ADMIN_PASS:
        return {"ok": True, "user": uid}
    raise HTTPException(status_code=401, detail="Invalid User ID or Password")


@app.get("/api/portal")
def get_portal_bundle(request: Request) -> dict[str, Any]:
    base_url = _public_base_url(request)
    config = _read_state("config", "config.json", {})
    stock = _read_state("stock", "stock.json", {"lastUpdatedIST": ist_timestamp(), "medicines": []})
    docs = neon_store.read_documents(_read_json, base_url=base_url)
    sales = _read_state("sales", "sales.json", {"savedAt": 0, "sales": []})
    return {
        "config": config,
        "stock": stock,
        "documents": docs,
        "sales": sales,
    }


@app.get("/api/stock")
def get_stock() -> dict[str, Any]:
    return _read_state("stock", "stock.json", {"lastUpdatedIST": ist_timestamp(), "medicines": []})


@app.get("/api/stock/search")
def search_stock(q: str = "", category: str = "") -> dict[str, Any]:
    """Public read-only endpoint for customers and AI agents to verify live medicine availability."""
    cfg = _read_state("config", "config.json", {})
    stock = _read_state("stock", "stock.json", {"lastUpdatedIST": ist_timestamp(), "medicines": []})
    store = cfg.get("store") or {}
    query = q.strip().lower()
    cat_filter = category.strip().lower()

    matches = []
    for m in stock.get("medicines", []):
        brand = str(m.get("brandName") or m.get("name") or "")
        salt = str(m.get("genericName") or "")
        cat = str(m.get("category") or "")
        med_type = str(m.get("medType") or ("Rx" if m.get("rx", True) else "OTC"))
        if cat_filter and cat_filter not in cat.lower():
            continue
        if query and not (
            query in brand.lower()
            or query in salt.lower()
            or query in cat.lower()
            or query in med_type.lower()
        ):
            continue
        matches.append({
            "brandName": brand,
            "genericName": salt,
            "medType": med_type,
            "rx": bool(m.get("rx", True)),
            "category": cat,
            "packSize": m.get("packSize") or "",
            "mrp": m.get("mrp") or 0,
            "qty": m.get("qty") or 0,
            "status": m.get("status") or "Unknown",
            "batchNo": m.get("batchNo") or "",
            "expiryDate": m.get("expiryDate") or "",
        })

    return {
        "ok": True,
        "store": {
            "tradeName": store.get("tradeName", "SHREE GANESH MEDICAL STORE"),
            "address": store.get("premisesAddress", ""),
            "phone": store.get("phone", ""),
            "timings": store.get("timings", ""),
            "googleMapsUrl": store.get("googleMapsUrl", ""),
        },
        "lastUpdatedIST": stock.get("lastUpdatedIST", ""),
        "query": q,
        "count": len(matches),
        "matches": matches,
    }


@app.post("/api/save-stock")
async def save_stock(request: Request) -> dict[str, Any]:
    data = await request.json()
    if "medicines" not in data or not isinstance(data["medicines"], list):
        raise HTTPException(status_code=400, detail="Invalid stock payload")
    data["lastUpdatedIST"] = data.get("lastUpdatedIST") or ist_timestamp()
    data["savedAt"] = int(time.time() * 1000)
    _write_state("stock", "stock.json", data)
    return {"ok": True, "stock": data}


@app.get("/api/config")
def get_config() -> dict[str, Any]:
    return _read_state("config", "config.json", {})


@app.post("/api/save-config")
async def save_config(request: Request) -> dict[str, Any]:
    data = await request.json()
    data["savedAt"] = int(time.time() * 1000)
    _write_state("config", "config.json", data)
    return {"ok": True, "config": data}


@app.get("/api/documents")
def get_documents(request: Request) -> dict[str, Any]:
    return neon_store.read_documents(_read_json, base_url=_public_base_url(request))


@app.post("/api/save-documents")
async def save_documents(request: Request) -> dict[str, Any]:
    data = await request.json()
    docs_list = data.get("documents", [])
    saved_payload = neon_store.save_documents(
        docs_list,
        _read_json,
        _write_json,
        base_url=_public_base_url(request),
    )
    return {"ok": True, "documents": saved_payload}


@app.get("/api/documents/{doc_id}/file")
def download_document_file(doc_id: str) -> Response:
    result = neon_store.get_document_binary(doc_id, _read_json)
    if not result:
        raise HTTPException(status_code=404, detail="Document file not found")
    raw_bytes, mime_type, file_name = result
    return Response(
        content=raw_bytes,
        media_type=mime_type or "application/octet-stream",
        headers={
            "Content-Disposition": f'inline; filename="{file_name}"',
            "Cache-Control": "public, max-age=3600",
        },
    )


@app.get("/api/sales")
def get_sales() -> dict[str, Any]:
    return _read_state("sales", "sales.json", {"savedAt": 0, "sales": []})


@app.post("/api/sales")
async def save_sales(request: Request) -> dict[str, Any]:
    data = await request.json()
    payload = {
        "savedAt": int(time.time() * 1000),
        "sales": data.get("sales", []),
    }
    _write_state("sales", "sales.json", payload)
    return {"ok": True, **payload}


@app.post("/api/marg/analyze")
async def analyze_marg_report(file: UploadFile = File(...)) -> dict[str, Any]:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    try:
        imported_rows = parse_stock_file(file.filename or "report.csv", content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    current_stock = _read_state("stock", "stock.json", {"lastUpdatedIST": ist_timestamp(), "medicines": []})
    analysis = analyze_marg_diff(current_stock.get("medicines", []), imported_rows)
    return {"ok": True, "filename": file.filename, **analysis}


@app.post("/api/marg/apply")
async def apply_marg_report(file: UploadFile = File(...)) -> dict[str, Any]:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    try:
        imported_rows = parse_stock_file(file.filename or "report.csv", content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    current_stock = _read_state("stock", "stock.json", {"lastUpdatedIST": ist_timestamp(), "medicines": []})
    analysis = analyze_marg_diff(current_stock.get("medicines", []), imported_rows)

    updated_stock = {
        **current_stock,
        "lastUpdatedIST": ist_timestamp(),
        "savedAt": int(time.time() * 1000),
        "lastMargImport": {
            "filename": file.filename,
            "importedAtIST": ist_timestamp(),
            "summary": analysis["summary"],
        },
        "medicines": analysis["mergedMedicines"],
    }
    _write_state("stock", "stock.json", updated_stock)
    return {"ok": True, "summary": analysis["summary"], "stock": updated_stock}


@app.get("/api/marg/export-xlsx")
def export_marg_xlsx() -> Response:
    import io
    from openpyxl import Workbook

    cfg = _read_state("config", "config.json", {})
    stock = _read_state("stock", "stock.json", {"medicines": []})
    store_name = (cfg.get("store") or {}).get("tradeName", "SHREE GANESH MEDICAL STORE").upper()
    today_label = datetime.now(IST).strftime("%d-%m-%Y")

    wb = Workbook()
    ws = wb.active
    ws.title = "Marg Stock"
    ws.append([f"{store_name} - MARG ERP 9+ STOCK STATEMENT"])
    ws.append([f"Stock Valuation Report As On {today_label}"])
    ws.append([])
    ws.append(["Item Name", "Company", "Salt", "Pack", "Batch No", "Exp Date", "Cl. Qty", "PTR", "MRP"])

    for m in stock.get("medicines", []):
        raw_exp = str(m.get("expiryDate") or "")
        exp_fmt = f"{raw_exp[5:7]}/{raw_exp[2:4]}" if len(raw_exp) == 7 and raw_exp[4] == "-" else raw_exp
        ws.append([
            m.get("brandName") or m.get("name") or "",
            m.get("manufacturer") or "",
            m.get("genericName") or "",
            m.get("packSize") or "",
            m.get("batchNo") or "",
            exp_fmt,
            int(m.get("qty") or 0),
            float(m.get("ptr") or 0),
            float(m.get("mrp") or 0),
        ])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="marg-erp-stock-{today_label}.xlsx"'},
    )


@app.get("/api/marg/sample-csv")
def download_sample_marg_csv() -> Response:
    sample = "\n".join([
        "SHREE GANESH MEDICAL STORE - MARG ERP 9+ STOCK STATEMENT",
        "Stock Valuation Report As On 02-01-2027",
        "",
        "Item Name,Company,Salt,Pack,Batch No,Exp Date,Cl. Qty,PTR,MRP",
        "Dolo 650,Micro Labs Ltd,Paracetamol IP 650mg,Strip of 15,DL2609B,08/28,85,24.50,34.00",
        "Augmentin 625 Duo,GlaxoSmithKline,Amoxycillin 500mg + Clavulanic Acid 125mg,Strip of 10,AG2608C,09/27,42,162.00,223.00",
        "Glycomet-GP 2,USV Pvt Ltd,Glimepiride 2mg + Metformin 500mg SR,Strip of 15,GL2610A,02/27,18,148.00,208.00",
        "Mixtard 30 HM Penfill,Novo Nordisk,Human Insulin 30/70 100 IU/ml,3ml Cartridge,MX2611D,06/27,12,290.00,385.00",
        "Pantocid DSR Capsule,Sun Pharma,Pantoprazole 40mg + Domperidone 30mg,Strip of 15,PN2612E,11/28,36,152.00,218.00",
    ])
    return Response(
        content=sample,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="marg-erp-weekly-stock-sample.csv"'},
    )


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
