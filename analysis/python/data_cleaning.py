"""
Blinkit Business Analytics — Data Cleaning & Preprocessing
==========================================================
Production-style Pandas pipeline that ingests raw quick-commerce exports,
cleans them, and writes analysis-ready tables for the SQL warehouse / BI layer.

Handles:
    * missing values (imputation / flagging)
    * duplicate rows
    * incorrect data types (dates, numerics, categoricals)
    * outliers (IQR capping)
    * standardisation of text / categorical values

Usage:
    python data_cleaning.py --input ./raw --output ./clean

Author: Data Analytics Team
"""
from __future__ import annotations

import argparse
import logging
from pathlib import Path

import numpy as np
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
log = logging.getLogger("blinkit.clean")


# ---------------------------------------------------------------------------
# Generic cleaning helpers
# ---------------------------------------------------------------------------
def drop_duplicates(df: pd.DataFrame, name: str) -> pd.DataFrame:
    before = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    log.info("[%s] removed %d duplicate rows", name, before - len(df))
    return df


def cap_outliers_iqr(df: pd.DataFrame, cols: list[str], k: float = 1.5) -> pd.DataFrame:
    """Winsorise numeric columns using the inter-quartile range rule."""
    for col in cols:
        if col not in df.columns:
            continue
        q1, q3 = df[col].quantile([0.25, 0.75])
        iqr = q3 - q1
        low, high = q1 - k * iqr, q3 + k * iqr
        n_out = ((df[col] < low) | (df[col] > high)).sum()
        df[col] = df[col].clip(lower=low, upper=high)
        log.info("[outliers] %s: capped %d values to [%.2f, %.2f]", col, n_out, low, high)
    return df


def standardise_text(series: pd.Series) -> pd.Series:
    return series.astype("string").str.strip().str.title()


# ---------------------------------------------------------------------------
# Table-specific cleaners
# ---------------------------------------------------------------------------
def clean_customers(df: pd.DataFrame) -> pd.DataFrame:
    df = drop_duplicates(df, "customers")
    df["city"] = standardise_text(df["city"])
    df["segment"] = df["segment"].fillna("Regular").pipe(standardise_text)
    # Impute missing age group with the mode
    df["age_group"] = df["age_group"].fillna(df["age_group"].mode(dropna=True).iloc[0])
    df["join_date"] = pd.to_datetime(df["join_date"], errors="coerce")
    df = df.dropna(subset=["join_date"])
    return df


def clean_orders(df: pd.DataFrame) -> pd.DataFrame:
    df = drop_duplicates(df, "orders")
    df["order_date"] = pd.to_datetime(df["order_date"], errors="coerce")
    df["order_total"] = pd.to_numeric(df["order_total"], errors="coerce")
    # Drop rows with no valid date / negative totals
    df = df[df["order_date"].notna() & (df["order_total"] >= 0)]
    # Standardise status labels
    valid_status = {"Delivered", "Cancelled", "Returned"}
    df["status"] = df["status"].pipe(standardise_text)
    df = df[df["status"].isin(valid_status)]
    df = cap_outliers_iqr(df, ["order_total"])
    return df


def clean_deliveries(df: pd.DataFrame) -> pd.DataFrame:
    df = drop_duplicates(df, "deliveries")
    for col in ["promised_minutes", "actual_minutes", "distance_km", "rating"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    # Rating is legitimately missing when the customer did not rate -> keep NaN
    df["on_time"] = (df["actual_minutes"] <= df["promised_minutes"]).astype(bool)
    df = cap_outliers_iqr(df, ["actual_minutes", "distance_km"])
    return df


def clean_inventory(df: pd.DataFrame) -> pd.DataFrame:
    df = drop_duplicates(df, "inventory")
    for col in ["stock_qty", "reorder_level", "units_sold_30d", "avg_stock"]:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).astype(int)
    df["needs_reorder"] = df["stock_qty"] <= df["reorder_level"]
    df["turnover_ratio"] = (df["units_sold_30d"] / df["avg_stock"].replace(0, np.nan)).round(2)
    return df


CLEANERS = {
    "customers": clean_customers,
    "orders": clean_orders,
    "deliveries": clean_deliveries,
    "inventory": clean_inventory,
}


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
def main() -> None:
    parser = argparse.ArgumentParser(description="Clean Blinkit raw datasets")
    parser.add_argument("--input", default="./raw", help="folder with raw CSVs")
    parser.add_argument("--output", default="./clean", help="folder for cleaned CSVs")
    args = parser.parse_args()

    in_dir, out_dir = Path(args.input), Path(args.output)
    out_dir.mkdir(parents=True, exist_ok=True)

    for table, cleaner in CLEANERS.items():
        src = in_dir / f"{table}.csv"
        if not src.exists():
            log.warning("Skipping %s (file not found)", src)
            continue
        raw = pd.read_csv(src)
        log.info("[%s] loaded %d rows, %d cols", table, *raw.shape)
        clean = cleaner(raw)
        missing_pct = clean.isna().mean().mul(100).round(1).to_dict()
        log.info("[%s] missing%% after clean: %s", table, missing_pct)
        clean.to_csv(out_dir / f"{table}_clean.csv", index=False)
        log.info("[%s] wrote %d clean rows -> %s", table, len(clean), out_dir)

    log.info("Cleaning pipeline complete ✔")


if __name__ == "__main__":
    main()
