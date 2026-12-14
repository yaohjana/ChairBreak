# SPDX-License-Identifier: AGPL-3.0-only
# Adapted from DailyWell for ChairBreak on 2026-12-13.
"""Offline, optional production tool. See README.md for weights and inputs."""
import argparse
import hashlib
from pathlib import Path
import re
import wave

import numpy as np
import onnxruntime as ort

MODEL_SHA256 = "0cf64ad010a9b92201222533900ece31562a0181e7a8e435e5de83b3d72b4bdf"
RATE = 16000
PROMPTS = Path(__file__).with_name("voice-tw.tsv")


def read_score():
    seen = set()
    for row in PROMPTS.read_text(encoding="utf-8").splitlines():
        key, text, score = row.split("\t")
        syllables = score.split()
        if (not re.fullmatch("[a-z-]+", key) or key in seen
                or len(text) != len(syllables)):
            raise ValueError(f"Check ID or alignment in {row}")
        seen.add(key)
        yield key, text, syllables


def encode(text, syllables):
    # PrimeTTS v2.1's Mandarin input alphabet. 0 separates individual phones.
    phones = [0]
    tones = [0]
    for char, syllable in zip(text, syllables, strict=True):
        if char in "，。":
            if char != syllable:
                raise ValueError(text)
            units, tone = [80 if char == "，" else 81], 0
        else:
            if not re.fullmatch("[ㄅ-ㄩ]{1,3}[1-5]", syllable):
                raise ValueError(syllable)
            units = [ord(u) - ord("ㄅ") + 4 for u in syllable[:-1]]
            if len(units) == 1 and syllable[0] in "ㄓㄔㄕㄖㄗㄘㄙ":
                units.append(87)  # implicit vowel
            tone = int(syllable[-1])
        for unit in units:
            phones.extend((unit, 0))
            tones.extend((tone, 0))
    return {"x": np.array([phones], np.int64), "tone": np.array([tones], np.int64),
            "lang": np.zeros((1, len(phones)), np.int64),
            "x_lengths": np.array([len(phones)], np.int64)}


def master(samples):
    x = samples.astype(np.float64).flatten()
    if not np.isfinite(x).all() or np.max(np.abs(x)) < 0.005:
        raise ValueError("invalid audio")
    x -= np.mean(x)
    active = np.flatnonzero(np.abs(x) > 0.004)
    x = x[max(0, active[0] - 960):active[-1] + 2240]
    # Keep quiet consonants; smooth the edges to avoid clicks between cues.
    x[:80] *= np.linspace(0, 1, 80)
    x[-160:] *= np.linspace(1, 0, 160)
    gain = min(0.092 / np.sqrt(np.mean(x*x)), 0.91 / np.max(np.abs(x)))
    return np.round(np.pad(x * gain, (320, 640)) * 32767).astype("<i2")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path, help="fresh directory for listening checks")
    parser.add_argument("--speaker", type=int, choices=[0, 1, 2], default=0)
    parser.add_argument("--only", nargs="+")
    args = parser.parse_args()
    if hashlib.sha256(args.model.read_bytes()).hexdigest() != MODEL_SHA256:
        parser.error("Expected the published PrimeTTS v2.1 three-speaker ONNX file")
    score = list(read_score())
    if args.only and set(args.only).difference(row[0] for row in score):
        parser.error("Unknown prompt ID")
    args.output.mkdir(parents=True, exist_ok=False)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    ort.set_seed(20261213)
    session = ort.InferenceSession(str(args.model), options, providers=["CPUExecutionProvider"])
    for key, text, syllables in score:
        if args.only and key not in args.only:
            continue
        inputs = encode(text, syllables)
        inputs["sid"] = np.array([args.speaker], np.int64)
        inputs["noise_scale"] = np.array([0.50], np.float32)
        inputs["length_scale"] = np.array([1.25], np.float32)
        pcm = master(session.run(None, inputs)[0])
        seconds = len(pcm) / RATE
        if not 1 < seconds < (8 if key == "settle" else 20):
            raise ValueError(f"Check cue duration: {key} ({seconds:.2f}s)")
        with wave.open(str(args.output / (key + ".wav")), "wb") as f:
            f.setparams((1, 2, RATE, 0, "NONE", ""))
            f.writeframes(pcm.tobytes())
        print(f"{key:14} {seconds:5.2f}s  {text}")


if __name__ == "__main__":
    main()
