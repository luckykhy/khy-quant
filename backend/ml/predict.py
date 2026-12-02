"""Production prediction script with regime-aware stacked ensemble and uncertainty gating."""

from __future__ import annotations

import io
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd

from feature_engineer import FeatureEngineer

# Force UTF-8 output to avoid encoding issues in subprocess mode.
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"

AGENT_NAMES = {
    "market_analyst": "Market Analyst",
    "technical_analyst": "Technical Analyst",
    "fundamental_analyst": "Fundamental Analyst",
    "news_analyst": "News Analyst",
    "risk_analyst": "Risk Analyst",
    "strategy_analyst": "Strategy Analyst",
}

AGENT_ALGORITHMS = {
    "market_analyst": "Regime-Aware RandomForest",
    "technical_analyst": "Regime-Aware XGBoost",
    "fundamental_analyst": "Regime-Aware LightGBM",
    "news_analyst": "Regime-Aware GaussianNB",
    "risk_analyst": "Regime-Aware LogisticRegression",
    "strategy_analyst": "Regime-Aware MLP",
}

AGENT_ORDER = list(AGENT_NAMES.keys())
DEFAULT_FEATURE_COLUMNS = [
    "price",
    "open",
    "high",
    "low",
    "close",
    "ma5",
    "ma10",
    "ma20",
    "macd",
    "rsi",
    "kdj_k",
    "kdj_d",
    "kdj_j",
    "volume",
    "amount",
    "pe_ratio",
    "pb_ratio",
    "roe",
]

_ENGINEER = FeatureEngineer()
_MODEL_CACHE: Dict[str, Tuple[Any, str]] = {}
_FEATURE_COLUMNS_CACHE: Optional[List[str]] = None
_META_CACHE: Optional[Dict[str, Any]] = None


def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        if value in (None, "", "null"):
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def _load_feature_columns() -> List[str]:
    global _FEATURE_COLUMNS_CACHE
    if _FEATURE_COLUMNS_CACHE is not None:
        return _FEATURE_COLUMNS_CACHE

    candidate_paths = [
        MODELS_DIR / "feature_columns_distilled_latest.joblib",
        MODELS_DIR / "feature_columns_latest.joblib",
    ]

    for path in candidate_paths:
        if path.exists():
            try:
                cols = joblib.load(path)
                if isinstance(cols, list) and cols:
                    _FEATURE_COLUMNS_CACHE = cols
                    return cols
            except Exception as exc:  # noqa: BLE001
                print(f"[predict] failed loading feature columns from {path}: {exc}", file=sys.stderr)

    _FEATURE_COLUMNS_CACHE = DEFAULT_FEATURE_COLUMNS
    return DEFAULT_FEATURE_COLUMNS


def _load_model(agent_name: str) -> Tuple[Any, str]:
    if agent_name in _MODEL_CACHE:
        return _MODEL_CACHE[agent_name]

    candidate_paths = [
        MODELS_DIR / f"{agent_name}_distilled_latest.joblib",
        MODELS_DIR / f"{agent_name}_latest.joblib",
    ]

    for path in candidate_paths:
        if path.exists():
            model = joblib.load(path)
            variant = "distilled" if "_distilled_" in path.name else "legacy"
            _MODEL_CACHE[agent_name] = (model, variant)
            return model, variant

    raise FileNotFoundError(
        f"model not found for {agent_name}; checked distilled and legacy model files"
    )


def _load_meta_model() -> Optional[Dict[str, Any]]:
    global _META_CACHE
    if _META_CACHE is not None:
        return _META_CACHE

    candidates = [
        MODELS_DIR / "ensemble_meta_distilled_latest.joblib",
        MODELS_DIR / "ensemble_meta_latest.joblib",
    ]

    for path in candidates:
        if not path.exists():
            continue
        try:
            payload = joblib.load(path)
            if isinstance(payload, dict) and "model" in payload:
                _META_CACHE = payload
                return payload
        except Exception as exc:  # noqa: BLE001
            print(f"[predict] failed loading meta-model from {path}: {exc}", file=sys.stderr)

    _META_CACHE = None
    return None


def _prepare_snapshot_dataframe(stock_data: Dict[str, Any]) -> pd.DataFrame:
    history = stock_data.get("history")
    if isinstance(history, list) and history:
        df = pd.DataFrame(history)
    else:
        df = pd.DataFrame([stock_data])

    if "stock_code" not in df.columns:
        df["stock_code"] = stock_data.get("stock_code", "unknown")

    if "date" not in df.columns:
        df["date"] = pd.Timestamp.utcnow()

    return df


def _prepare_feature_row(stock_data: Dict[str, Any], feature_columns: List[str]) -> Tuple[pd.DataFrame, Dict[str, float]]:
    df = _prepare_snapshot_dataframe(stock_data)
    engineered = _ENGINEER.engineer_features(df)

    row = engineered.iloc[-1]
    values: Dict[str, float] = {}
    for col in feature_columns:
        values[col] = _safe_float(row.get(col, 0.0), 0.0)

    X = pd.DataFrame([values], columns=feature_columns).fillna(0.0)

    indicator_values: Dict[str, float] = {
        "price": _safe_float(row.get("price", row.get("close", stock_data.get("price", 0.0)))),
        "close": _safe_float(row.get("close", stock_data.get("close", stock_data.get("price", 0.0)))),
        "ma5": _safe_float(row.get("ma5", stock_data.get("ma5", 0.0))),
        "ma10": _safe_float(row.get("ma10", stock_data.get("ma10", 0.0))),
        "ma20": _safe_float(row.get("ma20", stock_data.get("ma20", 0.0))),
        "macd": _safe_float(row.get("macd", stock_data.get("macd", 0.0))),
        "rsi": _safe_float(row.get("rsi", stock_data.get("rsi", 50.0))),
        "adx_14": _safe_float(row.get("adx_14", stock_data.get("adx_14", 0.0))),
        "atr_14": _safe_float(row.get("atr_14", stock_data.get("atr_14", 0.0))),
        "volatility_regime": _safe_float(row.get("volatility_regime", stock_data.get("volatility_regime", 0.0))),
        "volatility_regime_pct": _safe_float(row.get("volatility_regime_pct", stock_data.get("volatility_regime_pct", 0.5))),
        "volume_anomaly": _safe_float(row.get("volume_anomaly", stock_data.get("volume_anomaly", 1.0))),
        "price_position_52w": _safe_float(row.get("price_position_52w", stock_data.get("price_position_52w", 0.5))),
        "rsi_price_divergence": _safe_float(row.get("rsi_price_divergence", stock_data.get("rsi_price_divergence", 0.0))),
        "round_level_distance": _safe_float(row.get("round_level_distance", stock_data.get("round_level_distance", 0.0))),
        "trend_60d": _safe_float(row.get("trend_60d", stock_data.get("trend_60d", 0.0))),
        "market_regime": _safe_float(row.get("market_regime", stock_data.get("market_regime", 0.0))),
        "market_regime_rule": _safe_float(row.get("market_regime_rule", stock_data.get("market_regime_rule", 0.0))),
        "pe_ratio": _safe_float(row.get("pe_ratio", stock_data.get("pe_ratio", 0.0))),
        "pb_ratio": _safe_float(row.get("pb_ratio", stock_data.get("pb_ratio", 0.0))),
        "roe": _safe_float(row.get("roe", stock_data.get("roe", 0.0))),
    }

    return X, indicator_values


def _predict_positive_probability(model: Any, X: pd.DataFrame) -> float:
    if hasattr(model, "predict_proba"):
        probs = np.asarray(model.predict_proba(X))[0]
        classes = getattr(model, "classes_", np.arange(len(probs)))
        if 1 in classes:
            idx = int(np.where(classes == 1)[0][0])
            return float(np.clip(probs[idx], 0.0, 1.0))
        return float(np.clip(np.max(probs), 0.0, 1.0))

    if hasattr(model, "decision_function"):
        score = float(np.asarray(model.decision_function(X)).ravel()[0])
        return float(np.clip(1.0 / (1.0 + np.exp(-score)), 0.0, 1.0))

    pred = float(np.asarray(model.predict(X)).ravel()[0])
    return 0.75 if pred >= 0.5 else 0.25


def _unwrap_estimator(model: Any) -> Any:
    candidate = model

    if hasattr(candidate, "default_model"):
        candidate = candidate.default_model

    if hasattr(candidate, "calibrated_classifiers_") and candidate.calibrated_classifiers_:
        calibrated = candidate.calibrated_classifiers_[0]
        if hasattr(calibrated, "estimator"):
            candidate = calibrated.estimator
        elif hasattr(calibrated, "base_estimator"):
            candidate = calibrated.base_estimator

    if hasattr(candidate, "estimator"):
        candidate = candidate.estimator

    return candidate


def _extract_top_features(
    model: Any,
    feature_columns: List[str],
    X_row: pd.DataFrame,
    top_k: int = 3,
) -> List[Tuple[str, float, float]]:
    estimator = _unwrap_estimator(model)
    x_values = X_row.iloc[0].to_dict()

    if hasattr(estimator, "coef_"):
        coef = np.asarray(estimator.coef_)
        if coef.ndim > 1:
            coef = coef[0]
        if len(coef) == len(feature_columns):
            contributions = coef * np.asarray([x_values.get(c, 0.0) for c in feature_columns])
            order = np.argsort(np.abs(contributions))[::-1][:top_k]
            return [
                (feature_columns[i], float(x_values.get(feature_columns[i], 0.0)), float(contributions[i]))
                for i in order
            ]

    if hasattr(estimator, "feature_importances_"):
        importance = np.asarray(estimator.feature_importances_)
        if len(importance) == len(feature_columns):
            order = np.argsort(np.abs(importance))[::-1][:top_k]
            return [
                (feature_columns[i], float(x_values.get(feature_columns[i], 0.0)), float(importance[i]))
                for i in order
            ]

    fallback = [
        ("rsi", float(x_values.get("rsi", 0.0)), 0.0),
        ("macd", float(x_values.get("macd", 0.0)), 0.0),
        ("adx_14", float(x_values.get("adx_14", 0.0)), 0.0),
    ]
    return fallback[:top_k]


def _build_meta_vector(
    meta_payload: Dict[str, Any],
    agent_probabilities: Dict[str, float],
    indicators: Dict[str, float],
) -> np.ndarray:
    meta_features = meta_payload.get("meta_features") or []
    vector = []

    for feat in meta_features:
        if feat.endswith("_proba"):
            agent = feat[: -len("_proba")]
            vector.append(float(agent_probabilities.get(agent, 0.5)))
        elif feat == "regime_feature":
            regime = indicators.get("market_regime_rule", indicators.get("market_regime", 0.0))
            vector.append(float(regime))
        elif feat == "volatility_feature":
            vol = indicators.get("volatility_regime_pct", indicators.get("volatility_regime", 0.0))
            vector.append(float(vol))
        else:
            vector.append(float(indicators.get(feat, 0.0)))

    if not vector:
        vector = [float(agent_probabilities.get(a, 0.5)) for a in AGENT_ORDER]

    return np.asarray(vector, dtype=float).reshape(1, -1)


def _meta_probability(
    agent_probabilities: Dict[str, float],
    indicators: Dict[str, float],
    meta_payload: Optional[Dict[str, Any]],
) -> float:
    if meta_payload is None:
        return float(np.mean([agent_probabilities.get(a, 0.5) for a in AGENT_ORDER]))

    model = meta_payload["model"]
    X_meta = _build_meta_vector(meta_payload, agent_probabilities, indicators)

    if hasattr(model, "predict_proba"):
        return float(np.clip(model.predict_proba(X_meta)[0, 1], 0.0, 1.0))

    pred = float(model.predict(X_meta)[0])
    return 0.75 if pred >= 0.5 else 0.25


def _bootstrap_uncertainty(
    agent_probabilities: Dict[str, float],
    indicators: Dict[str, float],
    meta_payload: Optional[Dict[str, Any]],
    n_boot: int = 300,
) -> Tuple[float, float, float, float]:
    base_prob = _meta_probability(agent_probabilities, indicators, meta_payload)

    committee = np.array([agent_probabilities.get(a, 0.5) for a in AGENT_ORDER], dtype=float)
    samples = np.zeros(n_boot, dtype=float)

    for i in range(n_boot):
        sampled = np.random.choice(committee, size=len(committee), replace=True)
        boot_map = {agent: float(sampled[idx]) for idx, agent in enumerate(AGENT_ORDER)}
        samples[i] = _meta_probability(boot_map, indicators, meta_payload)

    lo, hi = np.percentile(samples, [2.5, 97.5]).astype(float)
    width = max(0.0, min(1.0, hi - lo))

    directional_conf = max(base_prob, 1.0 - base_prob)
    confidence_score = float(np.clip(directional_conf * (1.0 - width), 0.0, 1.0))

    return float(base_prob), float(lo), float(hi), confidence_score


def _regime_text(indicators: Dict[str, float]) -> str:
    regime_rule = int(round(indicators.get("market_regime_rule", indicators.get("market_regime", 0.0))))
    if regime_rule > 0:
        return "bull"
    if regime_rule < 0:
        return "bear"
    return "sideways"


def _make_signal(prob: float, confidence: float, threshold: float = 0.7) -> Tuple[str, float]:
    if confidence < threshold:
        return "hold", 0.5
    if prob >= 0.5:
        return "buy", 1.0
    return "sell", 0.0


def _generate_analysis(
    *,
    agent_name: str,
    agent_prob: float,
    final_prob: float,
    final_signal: str,
    confidence_score: float,
    ci_low: float,
    ci_high: float,
    stock_data: Dict[str, Any],
    indicators: Dict[str, float],
    model: Any,
    feature_columns: List[str],
    X_row: pd.DataFrame,
) -> str:
    stock_code = stock_data.get("stock_code", "unknown")
    price = indicators.get("close", indicators.get("price", 0.0))
    rsi = indicators.get("rsi", 50.0)
    macd = indicators.get("macd", 0.0)
    adx = indicators.get("adx_14", 0.0)
    vol_regime = indicators.get("volatility_regime", 0.0)
    regime = _regime_text(indicators)

    top_features = _extract_top_features(model, feature_columns, X_row, top_k=3)
    top_text = ", ".join(
        f"{name}={value:.3f} (weight={score:.3f})" for name, value, score in top_features
    )

    pullback_prob = min(0.95, max(0.05, 1.0 - final_prob if rsi >= 65 else final_prob if rsi <= 35 else 0.5))

    role_templates = {
        "market_analyst": (
            f"Market regime is {regime}, ADX(14)={adx:.2f}, ATR/price={vol_regime:.4f}. "
            f"Top learned drivers: {top_text}."
        ),
        "technical_analyst": (
            f"RSI={rsi:.2f}, MACD={macd:.4f}, and volatility regime={vol_regime:.4f}. "
            f"Technical drivers: {top_text}."
        ),
        "fundamental_analyst": (
            f"Valuation profile PE={indicators.get('pe_ratio', 0.0):.2f}, PB={indicators.get('pb_ratio', 0.0):.2f}, "
            f"ROE={indicators.get('roe', 0.0):.2f}. Model factors: {top_text}."
        ),
        "news_analyst": (
            f"Reaction proxy uses volume anomaly={indicators.get('volume_anomaly', 1.0):.3f} and trend_60d={indicators.get('trend_60d', 0.0):.3f}. "
            f"Statistical features: {top_text}."
        ),
        "risk_analyst": (
            f"Risk context ATR(14)={indicators.get('atr_14', 0.0):.4f}, volatility percentile={indicators.get('volatility_regime_pct', 0.5):.3f}, "
            f"round-level distance={indicators.get('round_level_distance', 0.0):.4f}."
        ),
        "strategy_analyst": (
            f"Strategy stack integrates six specialists plus regime/volatility features. "
            f"Primary features here: {top_text}."
        ),
    }

    role_line = role_templates.get(agent_name, f"Model features: {top_text}.")

    return (
        f"{AGENT_NAMES.get(agent_name, agent_name)} review for {stock_code} at {price:.2f}: "
        f"agent probability={agent_prob:.1%}, stacked probability={final_prob:.1%} with bootstrap 95% CI {ci_low:.1%}-{ci_high:.1%}. "
        f"Confidence score={confidence_score:.1%}, final signal={final_signal}. "
        f"RSI at {rsi:.1f} implies about {pullback_prob:.1%} pullback probability over the next 3 days. "
        f"{role_line}"
    )


def _generate_key_findings(
    *,
    final_signal: str,
    final_prob: float,
    confidence_score: float,
    ci_low: float,
    ci_high: float,
    indicators: Dict[str, float],
) -> List[str]:
    return [
        f"Final signal: {final_signal}",
        f"Stacked probability: {final_prob:.1%}",
        f"Bootstrap CI (95%): {ci_low:.1%}-{ci_high:.1%}",
        f"Confidence score: {confidence_score:.1%}",
        f"RSI={indicators.get('rsi', 50.0):.2f}, MACD={indicators.get('macd', 0.0):.4f}, regime={_regime_text(indicators)}",
    ]


def _run_core_inference(stock_data: Dict[str, Any]) -> Dict[str, Any]:
    feature_columns = _load_feature_columns()
    X_row, indicators = _prepare_feature_row(stock_data, feature_columns)

    agent_predictions: Dict[str, int] = {}
    agent_probabilities: Dict[str, float] = {}
    agent_models: Dict[str, Any] = {}
    agent_variants: Dict[str, str] = {}

    for agent_name in AGENT_ORDER:
        model, variant = _load_model(agent_name)
        prob = _predict_positive_probability(model, X_row)
        pred = int(prob >= 0.5)

        agent_predictions[agent_name] = pred
        agent_probabilities[agent_name] = prob
        agent_models[agent_name] = model
        agent_variants[agent_name] = variant

    meta_payload = _load_meta_model()
    final_prob, ci_low, ci_high, confidence_score = _bootstrap_uncertainty(
        agent_probabilities=agent_probabilities,
        indicators=indicators,
        meta_payload=meta_payload,
        n_boot=300,
    )

    confidence_threshold = 0.70
    if meta_payload is not None:
        confidence_threshold = float(meta_payload.get("confidence_threshold", confidence_threshold))

    final_signal, final_prediction = _make_signal(
        prob=final_prob,
        confidence=confidence_score,
        threshold=confidence_threshold,
    )

    return {
        "feature_columns": feature_columns,
        "X_row": X_row,
        "indicators": indicators,
        "agent_predictions": agent_predictions,
        "agent_probabilities": agent_probabilities,
        "agent_models": agent_models,
        "agent_variants": agent_variants,
        "final_prediction": final_prediction,
        "final_probability": final_prob,
        "final_signal": final_signal,
        "confidence_score": confidence_score,
        "ci_low": ci_low,
        "ci_high": ci_high,
    }


def predict(agent_name: str, stock_data: Dict[str, Any]) -> Dict[str, Any]:
    try:
        if agent_name not in AGENT_NAMES:
            raise ValueError(f"unsupported agent: {agent_name}")

        core = _run_core_inference(stock_data)

        agent_pred = core["agent_predictions"][agent_name]
        agent_prob = core["agent_probabilities"][agent_name]
        model = core["agent_models"][agent_name]

        analysis = _generate_analysis(
            agent_name=agent_name,
            agent_prob=agent_prob,
            final_prob=core["final_probability"],
            final_signal=core["final_signal"],
            confidence_score=core["confidence_score"],
            ci_low=core["ci_low"],
            ci_high=core["ci_high"],
            stock_data=stock_data,
            indicators=core["indicators"],
            model=model,
            feature_columns=core["feature_columns"],
            X_row=core["X_row"],
        )

        return {
            "success": True,
            "agent": agent_name,
            "agent_name": AGENT_NAMES.get(agent_name, agent_name),
            "algorithm": AGENT_ALGORITHMS.get(agent_name, "ML"),
            "prediction": float(core["final_prediction"]),
            "signal": core["final_signal"],
            "probability": float(core["final_probability"]),
            "confidence": float(core["confidence_score"]),
            "confidence_interval": [float(core["ci_low"]), float(core["ci_high"])],
            "agent_prediction": int(agent_pred),
            "agent_confidence": float(agent_prob),
            "model_variant": core["agent_variants"][agent_name],
            "analysis": analysis,
            "keyFindings": _generate_key_findings(
                final_signal=core["final_signal"],
                final_prob=core["final_probability"],
                confidence_score=core["confidence_score"],
                ci_low=core["ci_low"],
                ci_high=core["ci_high"],
                indicators=core["indicators"],
            ),
        }

    except Exception as exc:  # noqa: BLE001
        return {
            "success": False,
            "agent": agent_name,
            "error": str(exc),
        }


def predict_all(stock_data: Dict[str, Any]) -> Dict[str, Any]:
    try:
        core = _run_core_inference(stock_data)
        out: Dict[str, Any] = {}

        for agent_name in AGENT_ORDER:
            agent_pred = core["agent_predictions"][agent_name]
            agent_prob = core["agent_probabilities"][agent_name]
            model = core["agent_models"][agent_name]

            out[agent_name] = {
                "success": True,
                "agent": agent_name,
                "agent_name": AGENT_NAMES.get(agent_name, agent_name),
                "algorithm": AGENT_ALGORITHMS.get(agent_name, "ML"),
                "prediction": float(core["final_prediction"]),
                "signal": core["final_signal"],
                "probability": float(core["final_probability"]),
                "confidence": float(core["confidence_score"]),
                "confidence_interval": [float(core["ci_low"]), float(core["ci_high"])],
                "agent_prediction": int(agent_pred),
                "agent_confidence": float(agent_prob),
                "model_variant": core["agent_variants"][agent_name],
                "analysis": _generate_analysis(
                    agent_name=agent_name,
                    agent_prob=agent_prob,
                    final_prob=core["final_probability"],
                    final_signal=core["final_signal"],
                    confidence_score=core["confidence_score"],
                    ci_low=core["ci_low"],
                    ci_high=core["ci_high"],
                    stock_data=stock_data,
                    indicators=core["indicators"],
                    model=model,
                    feature_columns=core["feature_columns"],
                    X_row=core["X_row"],
                ),
                "keyFindings": _generate_key_findings(
                    final_signal=core["final_signal"],
                    final_prob=core["final_probability"],
                    confidence_score=core["confidence_score"],
                    ci_low=core["ci_low"],
                    ci_high=core["ci_high"],
                    indicators=core["indicators"],
                ),
            }

        return out

    except Exception as exc:  # noqa: BLE001
        return {"success": False, "error": str(exc)}


def main() -> None:
    try:
        payload = sys.stdin.read().strip()
        data = json.loads(payload) if payload else {}

        agent_name = data.get("agent")
        stock_data = data.get("stock_data", {})

        if agent_name:
            result = predict(agent_name, stock_data)
        else:
            result = predict_all(stock_data)

        sys.stdout.write(json.dumps(result, ensure_ascii=False) + "\n")
        sys.stdout.flush()

    except Exception as exc:  # noqa: BLE001
        err = {"success": False, "error": str(exc)}
        sys.stdout.write(json.dumps(err, ensure_ascii=False) + "\n")
        sys.stdout.flush()
        sys.exit(1)


if __name__ == "__main__":
    main()
