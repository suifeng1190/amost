"""Package an adapter and report for later upload. Never includes datasets, databases, .env or API keys."""
import argparse,hashlib,json,zipfile
from pathlib import Path
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--adapter',required=True);p.add_argument('--output',required=True);args=p.parse_args();root=Path(args.adapter).resolve();files=[]
    for name in ['adapter_config.json','adapter_model.safetensors','training-report.json','tokenizer.json','tokenizer_config.json','special_tokens_map.json']:
        file=root/name
        if file.is_file(): files.append(file)
    if not any(f.name=='adapter_model.safetensors' for f in files): raise SystemExit('No trained adapter found; refusing to label an empty project as a trained model')
    report=root/'training-report.json'
    if not report.is_file() or json.loads(report.read_text(encoding='utf-8')).get('trained') is not True:
        raise SystemExit('Training did not finish successfully; refusing to package an incomplete checkpoint')
    manifest={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in files}
    with zipfile.ZipFile(args.output,'w',zipfile.ZIP_DEFLATED) as archive:
        for file in files: archive.write(file,file.name)
        archive.writestr('release-manifest.json',json.dumps(manifest,indent=2))
    print(args.output)
