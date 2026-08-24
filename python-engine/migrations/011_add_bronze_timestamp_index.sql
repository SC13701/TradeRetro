-- 011 — Bronze timestamp index for pipeline health
-- Health endpoint /api/health/pipeline runs:
--   SELECT count(*), max(timestamp),
--          count(*) FILTER (WHERE timestamp > now() - interval '1 minute'),
--          count(*) FILTER (WHERE timestamp > now() - interval '5 minutes')
--   FROM bronze.market_ticks
-- Without a timestamp-ordered index Timescale must scan every chunk.
-- A descending btree on timestamp lets max(timestamp) use an index-only scan
-- and the filtered counts narrow to recent chunks. The composite (instrument_key,
-- timestamp) index does not serve pure timestamp predicates.
CREATE INDEX IF NOT EXISTS idx_bronze_timestamp
    ON bronze.market_ticks (timestamp DESC);
