import argparse,json
from pathlib import Path

MODEL='deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B'
REVISION='73d63fa6f97d4285b49bdbedf6a161ceba1e55ad'
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--destination',required=True);p.add_argument('--download',action='store_true');args=p.parse_args()
    print(json.dumps({'model':MODEL,'revision':REVISION,'destination':args.destination,'download':args.download,'note':'Several GB; review the official model and base-model licenses first'},ensure_ascii=False))
    if args.download:
        from huggingface_hub import snapshot_download
        snapshot_download(MODEL,revision=REVISION,local_dir=args.destination,allow_patterns=['*.safetensors','*.json','*.txt','*.model','LICENSE*','README.md'])
        Path(args.destination,'suifeng-base.json').write_text(json.dumps({'repo':MODEL,'revision':REVISION}),encoding='utf-8')
