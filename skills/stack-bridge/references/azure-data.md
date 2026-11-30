# Azure data engineering, explained from what Mauricio knows

Coninsa's data area owns the pipelines; our apps **consume** their results. To grow
toward data engineering, Mauricio needs to understand the whole chain. Explain these
pieces when a task touches them, with the bridge format.

## The chain at Coninsa
```mermaid
graph LR
    S[Source systems: CBR, Sinco, ERP, files] --> ADF[Data Factory: copy and orchestrate]
    ADF --> DL[Storage / Data Lake: files, Parquet]
    DL --> DBX[Databricks: transform with Spark]
    DBX --> DL
    DL --> SQL[Azure SQL: serving tables]
    SQL --> APP[Our Next.js apps, dashboards]
```

## Each piece, bridged
| Azure | Bridge from what you know | Different |
|---|---|---|
| **Data Factory (ADF)** | Celery beat + ETL scripts: scheduled jobs that copy data from A to B | Built visually as *pipelines* with *activities* and *triggers*; mostly configuration, not code |
| **Storage account / Data Lake Gen2** | Django's `media/` folder (or S3), at company scale | Files organized in containers and folders; cheap; no SQL by itself |
| **Parquet** | A CSV designed for analytics | Columnar, compressed and typed (see below) |
| **Databricks** | pandas on a cluster of machines (Spark) | Charged per cluster time; great for heavy transforms, expensive for frequent small queries |
| **Medallion (bronze / silver / gold)** | raw → staging → marts from dbt | Same layering idea, as folders/tables in the lake |
| **Azure SQL** | A managed PostgreSQL, but Microsoft SQL Server | T-SQL dialect, `mssql` driver, Entra ID login |
| **Key Vault** | `.env` in a safe with access control and audit | Apps read it through Managed Identity |
| **Managed Identity** | A service account with no password | Azure issues tokens automatically |
| **Entra ID** | `django.contrib.auth` users, for the whole company | SSO + MFA, groups and app roles |

## Why Parquet, and why they convert it back
- **Columnar**: values of each column are stored together. A query that needs 3 of 80
  columns reads only those 3 → much less data read, much faster and cheaper.
- **Compressed and typed**: smaller files, and dates are dates, not strings.
- So the lake stores data as Parquet for **transformations** (Databricks reads it fast).
- Then the final, clean tables are **loaded into Azure SQL** because apps and dashboards
  make many small, frequent queries. Doing those on Databricks would mean keeping a cluster
  running (expensive); Azure SQL answers them cheaply. That's the "convert it back" step:
  not a format change for its own sake, but moving data to the place that serves it best.

## What this means for our apps
- Read from **Azure SQL serving tables** (or APIs like CBR), never from the lake directly.
- Ask the data area for the table/view you need (service desk); select only needed
  columns; aggregate in SQL.
- Personal data rules (Ley 1581) apply all the way.

## Learning roadmap (suggested order)
1. Azure fundamentals: subscriptions, resource groups, Entra ID, Key Vault, Managed
   Identity (Microsoft Learn "Azure Fundamentals" path, cert AZ-900).
2. Data fundamentals: relational vs analytical, data lake, Parquet, ETL vs ELT
   (Microsoft Learn "Azure Data Fundamentals", cert DP-900).
3. T-SQL and Azure SQL: querying the serving tables your apps use.
4. Data Factory: build a small copy pipeline in a sandbox subscription.
5. Databricks + PySpark: your pandas knowledge transfers directly.
6. Check Microsoft Learn for the current data-engineer certification before studying
   for it (they change).
Ask the data area for a walkthrough of one real pipeline: it is the fastest way to learn
how Coninsa does it.
