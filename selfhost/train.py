"""Offline LoRA fine-tuning. --dry-run validates data without importing torch or downloading weights."""
import argparse
import hashlib
import json
from pathlib import Path
from core import validate_dataset

def main():
    p=argparse.ArgumentParser();p.add_argument('--dataset',required=True);p.add_argument('--model-dir',required=True);p.add_argument('--output',required=True);p.add_argument('--dry-run',action='store_true');p.add_argument('--min-samples',type=int,default=20);p.add_argument('--epochs',type=float,default=1);p.add_argument('--max-length',type=int,default=512);args=p.parse_args()
    if not 1<=args.epochs<=3 or not 128<=args.max_length<=2048 or args.min_samples<2: p.error('Use epochs 1–3, context 128–2048, at least 2 samples')
    records=validate_dataset(args.dataset,args.min_samples);Path(args.output).mkdir(parents=True,exist_ok=True)
    fingerprint=hashlib.sha256(Path(args.dataset).read_bytes()).hexdigest();report={'samples':len(records),'dataset_sha256':fingerprint,'model':str(Path(args.model_dir).resolve()),'trained':False,'epochs':args.epochs,'max_length':args.max_length}
    if args.dry_run: print(json.dumps(report,ensure_ascii=False));return
    if not (Path(args.model_dir)/'config.json').is_file(): raise SystemExit('Download approved base weights first; training does not download automatically')
    import torch
    from transformers import AutoTokenizer,AutoModelForCausalLM
    from peft import LoraConfig
    from datasets import Dataset
    from trl import SFTConfig,SFTTrainer
    if not torch.cuda.is_available(): raise SystemExit('CUDA GPU required; use --dry-run for data validation')
    tokenizer=AutoTokenizer.from_pretrained(args.model_dir,local_files_only=True,trust_remote_code=False)
    if tokenizer.pad_token is None: tokenizer.pad_token=tokenizer.eos_token
    model=AutoModelForCausalLM.from_pretrained(args.model_dir,local_files_only=True,trust_remote_code=False,torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16)
    model.config.use_cache=False
    # 1.5B default, batch 1 and short context are intended as a 16GB-GPU starting configuration, not a capacity guarantee.
    split=max(1,len(records)//10);data=Dataset.from_list(records)
    config=SFTConfig(output_dir=args.output,num_train_epochs=args.epochs,per_device_train_batch_size=1,per_device_eval_batch_size=1,gradient_accumulation_steps=8,learning_rate=1e-4,max_length=args.max_length,gradient_checkpointing=True,bf16=torch.cuda.is_bf16_supported(),fp16=not torch.cuda.is_bf16_supported(),report_to='none',logging_steps=1,save_strategy='epoch',seed=42)
    trainer=SFTTrainer(model=model,args=config,train_dataset=data.select(range(split,len(records))),eval_dataset=data.select(range(split)),processing_class=tokenizer,peft_config=LoraConfig(r=16,lora_alpha=32,lora_dropout=.05,target_modules=['q_proj','k_proj','v_proj','o_proj'],task_type='CAUSAL_LM'))
    trainer.train();metrics=trainer.evaluate();trainer.save_model(args.output);tokenizer.save_pretrained(args.output);report.update(trained=True,evaluation=metrics)
    (Path(args.output)/'training-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(report,ensure_ascii=False))

if __name__=='__main__': main()
