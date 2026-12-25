"""
注意：此代码版权由本人（贾奕嘉）持有！本人一个字母一个字母敲的！任何人不得抄袭！

视频语音转文字（供 Java VideoService.videosGetWords 调用）。

流程：ffmpeg 抽 16kHz 单声道 WAV -> faster-whisper 中文转写 -> 逐段打印到 stdout。
所有缓存、模型、临时音频均落在项目 E:\\2026IDEAJava\\Youtube\\.cache 下，不写 C 盘。

用法：
  python -X utf8 backend/scripts/transcribe.py --video <视频绝对路径> \
      --ffmpeg E:/Ffmpeg/ffmpeg-9.0.2-essentials_build/bin/ffmpeg.exe \
      --model small --model-dir E:/2026IDEAJava/Youtube/.cache/whisper
"""
import argparse
import os
import sys
import tempfile

PROJECT_ROOT = r"E:\2026IDEAJava\Youtube"
PYLIBS = os.path.join(PROJECT_ROOT, ".cache", "pylibs")
TMP_DIR = os.path.join(PROJECT_ROOT, ".cache", "tmp")
#依赖装在项目的 .cache/pylibs，不污染系统 Python 与 C 盘
if os.path.isdir(PYLIBS) and PYLIBS not in sys.path:
    sys.path.insert(0, PYLIBS)

#HuggingFace 镜像（国内可下载模型），须在导入 faster_whisper 前设置
os.environ.setdefault("HF_ENDPOINT", "https://hf-mirror.com")
os.environ.setdefault("HF_HOME", os.path.join(PROJECT_ROOT, ".cache", "huggingface"))
os.environ["TMP"] = TMP_DIR
os.environ["TEMP"] = TMP_DIR


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True, help="视频文件绝对路径")
    ap.add_argument("--ffmpeg", default=r"E:\Ffmpeg\ffmpeg-9.0.2-essentials_build\bin\ffmpeg.exe")
    ap.add_argument("--model", default="small", help="whisper 模型名：tiny/base/small/medium/large-v3")
    ap.add_argument("--model-dir", default=os.path.join(PROJECT_ROOT, ".cache", "whisper"),
                    help="模型下载根目录（项目内）")
    ap.add_argument("--language", default="zh")
    ap.add_argument("--threads", type=int, default=4)
    args = ap.parse_args()

    if not os.path.isfile(args.video):
        print("视频文件不存在: " + args.video, file=sys.stderr)
        return 2
    if not os.path.isfile(args.ffmpeg):
        print("ffmpeg 不存在: " + args.ffmpeg, file=sys.stderr)
        return 3

    os.makedirs(TMP_DIR, exist_ok=True)
    os.makedirs(args.model_dir, exist_ok=True)
    wav_path = os.path.join(TMP_DIR, "yt-asr-%d.wav" % os.getpid())

    #ffmpeg 抽16kHz单声道WAV（Whisper要求）
    import subprocess
    cmd = [args.ffmpeg, "-y", "-v", "error", "-i", args.video,
           "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", "-f", "wav", wav_path]
    try:
        r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           text=True, encoding="utf-8", errors="replace")
        if r.returncode != 0 or not os.path.isfile(wav_path):
            print("ffmpeg 抽音频失败: " + r.stderr.strip(), file=sys.stderr)
            return 4
    except Exception as e:
        print("ffmpeg 调用异常: " + str(e), file=sys.stderr)
        return 5

    try:
        import wave
        import numpy as np
        from faster_whisper import WhisperModel

        #直接读 ffmpeg 输出的 16kHz/16bit PCM WAV，避开 PyAV 版本差异导致的解码报错
        with wave.open(wav_path, "rb") as wf:
            if wf.getsampwidth() != 2 or wf.getnchannels() != 1:
                print("WAV 格式异常，期望 16bit 单声道", file=sys.stderr)
                return 7
            pcm = wf.readframes(wf.getnframes())
        audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0

        #优先用项目内已下载好的本地模型（离线、避免 HuggingFace API 限流）
        model_ref = args.model
        if not os.path.isabs(model_ref):
            local_model = os.path.join(args.model_dir, model_ref)
            if os.path.isfile(os.path.join(local_model, "model.bin")):
                model_ref = local_model
        model = WhisperModel(model_ref, device="cpu", compute_type="int8",
                             download_root=args.model_dir, cpu_threads=args.threads)
        segments, _info = model.transcribe(
            audio,
            language=args.language,
            vad_filter=True,
            beam_size=5,
            condition_on_previous_text=False,
        )
        for seg in segments:
            text = (seg.text or "").strip()
            if text:
                print(text, flush=True)
        return 0
    except Exception as e:
        print("Whisper 转写失败: " + repr(e), file=sys.stderr)
        return 6
    finally:
        try:
            os.remove(wav_path)
        except OSError:
            pass
if __name__ == "__main__":
    sys.exit(main())
