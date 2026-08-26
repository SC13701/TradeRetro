"""
Health Check Router — reports database, Redis, and pipeline status.
"""

import asyncio

from fastapi import APIRouter

from services.db import get_pool
from services.redis_client import LATEST_TICK_HASH, get_redis, stream_info

router = APIRouter()


async def _pool_fetch_version(pool):
    async with pool.acquire() as conn:
        return await conn.fetchval("SELECT version();")


@router.get("/api/health")
async def health():
    checks = {"engine": "python", "dataSource": "timescaledb_medallion"}

    # Database check (bounded 5s)
    try:
        pool = get_pool()
        if pool is None:
            raise RuntimeError("pool not initialized")
        version = await asyncio.wait_for(
            _pool_fetch_version(pool), timeout=5.0
        )
        checks["database"] = "connected"
        checks["pg_version"] = version
    except asyncio.TimeoutError:
        checks["database"] = "disconnected"
        checks["db_error"] = "timeout after 5s"
    except Exception as exc:
        checks["database"] = "disconnected"
        checks["db_error"] = str(exc)

    # Redis check (bounded 3s)
    try:
        r = get_redis()
        await asyncio.wait_for(r.ping(), timeout=3.0)
        checks["redis"] = "connected"
        checks["stream"] = await asyncio.wait_for(stream_info(), timeout=3.0)
    except asyncio.TimeoutError:
        checks["redis"] = "disconnected"
        checks["redis_error"] = "timeout after 3s"
    except Exception as exc:
        checks["redis"] = "disconnected"
        checks["redis_error"] = str(exc)

    # Overall status
    db_ok = checks.get("database") == "connected"
    redis_ok = checks.get("redis") == "connected"
    if db_ok and redis_ok:
        checks["status"] = "healthy"
    elif db_ok or redis_ok:
        checks["status"] = "degraded"
    else:
        checks["status"] = "unhealthy"

    return checks


@router.get("/api/health/pipeline")
async def pipeline_health():
    """
    Medallion + live-tick health snapshot.

    Surfaces the data engineering story: bronze ticks flowing in,
    silver 1-min bars aggregating out, gold rollups available, and
    the EOD raw layer's freshness.
    """
    snapshot: dict = {}

    # ── Live tick rate from Redis (bounded 3s) ─────────────────
    try:
        r = get_redis()
        snapshot["redis_stream_len"] = await asyncio.wait_for(r.xlen("market:ticks"), timeout=3.0)
        snapshot["redis_latest_symbols"] = await asyncio.wait_for(r.hlen(LATEST_TICK_HASH), timeout=3.0)
    except asyncio.TimeoutError:
        snapshot["redis_error"] = "timeout after 3s"
    except Exception as exc:
        snapshot["redis_error"] = str(exc)

    # ── Medallion layer counts + freshness (bounded 8s, concurrent) ─
    try:
        pool = get_pool()
        if pool is None:
            raise RuntimeError("pool not initialized")

        async def _fetch_one(query: str, timeout: float = 4.0):
            async with pool.acquire() as conn:
                return await asyncio.wait_for(conn.fetchrow(query), timeout=timeout)

        # Use catalog estimate for bronze count + fast max to avoid seq scan on 20M rows
        async def _fetch_bronze():
            async with pool.acquire() as conn:
                rel = await asyncio.wait_for(
                    conn.fetchrow("SELECT reltuples::bigint AS total_rows FROM pg_class WHERE relname='market_ticks'"),
                    timeout=2.0,
                )
                latest = await asyncio.wait_for(
                    conn.fetchrow("SELECT max(timestamp) AS latest_ts FROM bronze.market_ticks"),
                    timeout=2.0,
                )
                # instruments: fast distinct via separate query with timeout fallback to redis count
                try:
                    inst = await asyncio.wait_for(
                        conn.fetchrow("SELECT count(DISTINCT instrument_key) AS instruments FROM bronze.market_ticks"),
                        timeout=2.0,
                    )
                    instruments = inst["instruments"]
                except asyncio.TimeoutError:
                    instruments = None  # will fallback to redis count in snapshot builder
                total = rel["total_rows"]
                # reltuples -1 means not analyzed yet; fallback to 0 and let UI show redis length
                if total is None or total == -1:
                    total = 0
                return {"total_rows": int(total), "latest_ts": latest["latest_ts"], "instruments": instruments}

        # bronze query is handled via _fetch_bronze()
        silver_q = "SELECT count(*) AS bars, max(bucket) AS latest_bucket, count(DISTINCT instrument_key) AS instruments FROM silver.ohlcv_1min"
        gold5_q = "SELECT count(*) AS bars, max(bucket_5m) AS latest_bucket FROM gold.ohlcv_5min"
        goldD_q = "SELECT count(*) AS bars, max(trade_date) AS latest_bucket FROM gold.ohlcv_daily"
        raw_q = "SELECT count(*) AS rows, max(trade_date) AS latest_date, count(DISTINCT ticker) AS tickers FROM raw.historical_prices"

        bronze, silver, gold_5min, gold_daily, raw = await asyncio.wait_for(
            asyncio.gather(
                _fetch_bronze(),
                _fetch_one(silver_q),
                _fetch_one(gold5_q),
                _fetch_one(goldD_q),
                _fetch_one(raw_q),
            ),
            timeout=8.0,
        )

        # Fallback instruments to redis count if distinct query timed out
        instruments = bronze["instruments"] if bronze["instruments"] is not None else snapshot.get("redis_latest_symbols", 0)
        # Fallback rows to redis stream length if catalog estimate is 0/-1
        rows = bronze["total_rows"] if bronze["total_rows"] else snapshot.get("redis_stream_len", 0)
        snapshot["bronze"] = {
            "table": "bronze.market_ticks",
            "rows": rows,
            "instruments": instruments,
            "latest_ts": bronze["latest_ts"].isoformat() if bronze["latest_ts"] else None,
            "ticks_per_minute": bronze.get("ticks_last_min", 0) or 0,
            "ticks_last_5min": bronze.get("ticks_last_5min", 0) or 0,
        }
        snapshot["silver"] = {
            "table": "silver.ohlcv_1min",
            "bars": silver["bars"],
            "instruments": silver["instruments"],
            "latest_bucket": silver["latest_bucket"].isoformat() if silver["latest_bucket"] else None,
        }
        snapshot["gold_5min"] = {
            "view": "gold.ohlcv_5min",
            "bars": gold_5min["bars"],
            "latest_bucket": gold_5min["latest_bucket"].isoformat() if gold_5min["latest_bucket"] else None,
        }
        snapshot["gold_daily"] = {
            "view": "gold.ohlcv_daily",
            "bars": gold_daily["bars"],
            "latest_bucket": gold_daily["latest_bucket"].isoformat() if gold_daily["latest_bucket"] else None,
        }
        snapshot["raw"] = {
            "table": "raw.historical_prices",
            "rows": raw["rows"],
            "tickers": raw["tickers"],
            "latest_date": raw["latest_date"].isoformat() if raw["latest_date"] else None,
        }
    except asyncio.TimeoutError:
        snapshot["db_error"] = "timeout after 8s"
    except Exception as exc:
        snapshot["db_error"] = str(exc)

    return snapshot
