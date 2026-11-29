# ERP → PostgreSQL → dbt → dashboard

The shape of Mauricio's data-engineering projects (e.g. the Coninsa customer profiler).

```
ERP API ──(Celery task, ERPClient)──► raw schema in Postgres
                                         │  (append, keep what the ERP sent)
                                         ▼
                                   dbt: staging → intermediate → marts
                                         │
                                         ▼
                        DRF read-only endpoints ──► Vue dashboard (Coninsa brand)
```

## Layers and why they exist
- **raw** (`raw.erp_customers`): exactly what the ERP returned, plus `_loaded_at` and
  `_source`. Never edited. Why: if a transformation is wrong you can rebuild from raw
  without calling the ERP again.
- **staging** (dbt `stg_*`): rename columns to English snake_case, cast types, trim
  strings, normalize ID numbers (keep as text). One staging model per raw table.
- **intermediate** (`int_*`): joins and business rules.
- **marts** (`fct_*`, `dim_*`): what dashboards and the API read.

## Extract & load with Django + pandas
- Celery task calls `ERPClient`, paginates, builds a DataFrame, validates it, writes to
  raw with `df.to_sql(..., schema="raw", if_exists="append", method="multi",
  chunksize=1000)` or a bulk insert.
- Make loads idempotent: a `load_id`/date partition, delete-then-insert for that
  partition inside a transaction.
- Validate before loading: required columns present, no null keys, row count > 0
  (or explain why zero is fine).

## dbt (only when the project uses it)
- Use the dbt skills (`using-dbt-for-analytics-engineering`, `adding-dbt-unit-test`,
  `running-dbt-commands`, `maintaining-dbt-documentation`).
- Every model has a description and tests (`not_null`, `unique` on keys,
  `relationships`, `accepted_values`) in its `.yml`.
- Django models for marts are `managed = False` (dbt owns those tables; Django only
  reads them).

## Charts in Python
matplotlib with the Coninsa palette (`coninsa-brand` skill → `assets/coninsa.mplstyle`).
