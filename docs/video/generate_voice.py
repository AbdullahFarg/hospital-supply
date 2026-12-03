import base64, json, os, re, sys, wave, urllib.request, urllib.error
key = open(os.path.join(os.environ["USERPROFILE"], "gemini-key.txt"), encoding="utf-8-sig").read().strip()
# Arabic text only: any instruction in the text gets read aloud.
TEXT = ("بص... طلب المستلزمات اتبعت على الواتساب، صح؟ وبعدين القسم يفضل يسأل: ها، وصل فين؟\n"
        "طب خليني أوريك حاجة. المُمَرِّض بيطلب في تلات ضغطات، ومدير القسِم يوافق، والمخزن يصرف... "
        "وإنت بقى، شايف كل خطوة قدامك.")
JOBS = [("gemini-3.8-flash-tts", v) for v in ("Puck", "Orus", "Algieba", "Achird", "Charon")] + \
       [("gemini-2.5-pro-preview-tts", v) for v in ("Iapetus", "Algieba")] + \
       [("gemini-2.5-flash-preview-tts", v) for v in ("Puck", "Achird")]
out = sys.argv[1]; os.makedirs(out, exist_ok=True); n = 0
for model, voice in JOBS:
    body = {"contents": [{"parts": [{"text": TEXT}]}], "generationConfig": {"responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
          data=json.dumps(body).encode(), headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    try:
        part = json.load(urllib.request.urlopen(req, timeout=180))["candidates"][0]["content"]["parts"][0]["inlineData"]
    except urllib.error.HTTPError as e:
        print("fail", model, voice, e.code, e.read().decode()[:160].replace("\n", " ")); continue
    except Exception as e:
        print("fail", model, voice, type(e).__name__); continue
    rate = re.search(r"rate=(\d+)", part["mimeType"]); rate = int(rate[1]) if rate else 24000
    pcm = base64.b64decode(part["data"]); n += 1
    path = os.path.join(out, f"{n}-{voice}-{model.split('-')[1]}.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)
    print("ok", os.path.basename(path), round(len(pcm) / 2 / rate, 1), "s")
