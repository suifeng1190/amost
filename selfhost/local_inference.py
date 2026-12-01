"""Native Windows/Linux Transformers server for YOUR downloaded weights; no external model API."""
import hmac,os,threading,time,uuid
from fastapi import FastAPI,Header,HTTPException
from fastapi.responses import StreamingResponse
import json
from pydantic import BaseModel,Field
app=FastAPI();lock=threading.Lock();model=None;tokenizer=None
class Input(BaseModel):
    messages:list[dict]=Field(min_length=1,max_length=24)
    max_tokens:int=Field(default=768,ge=16,le=4096)
    temperature:float=.6
    model:str='suifeng'
    stream:bool=False
    class Config: extra='ignore'
def authorize(value):
    secret=os.environ.get('SUIFENG_INFERENCE_TOKEN','')
    if len(secret)<24 or not hmac.compare_digest(value or '', 'Bearer '+secret): raise HTTPException(401,'Unauthorized')
@app.get('/v1/models')
def models(authorization:str|None=Header(default=None)):
    authorize(authorization);return {'object':'list','data':[{'id':'suifeng','object':'model','owned_by':'self-hosted'}] if model is not None else []}
@app.on_event('startup')
def load():
    global model,tokenizer
    import torch
    from transformers import AutoTokenizer,AutoModelForCausalLM
    path=os.environ.get('SUIFENG_MODEL_DIR','')
    if not path: raise RuntimeError('Set SUIFENG_MODEL_DIR to downloaded local weights')
    tokenizer=AutoTokenizer.from_pretrained(path,local_files_only=True,trust_remote_code=False)
    model=AutoModelForCausalLM.from_pretrained(path,local_files_only=True,trust_remote_code=False,torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32).to('cuda' if torch.cuda.is_available() else 'cpu')
    if os.environ.get('SUIFENG_ADAPTER_DIR'):
        from peft import PeftModel
        model=PeftModel.from_pretrained(model,os.environ['SUIFENG_ADAPTER_DIR'],local_files_only=True)
    model.eval()
@app.post('/v1/chat/completions')
def chat(b:Input,authorization:str|None=Header(default=None)):
    authorize(authorization)
    if b.model!='suifeng' or any(not isinstance(m.get('content'),str) or m.get('role') not in {'user','assistant','system'} for m in b.messages): raise HTTPException(400,'Invalid messages')
    import torch
    with lock,torch.inference_mode():
        inputs=tokenizer.apply_chat_template(b.messages,add_generation_prompt=True,return_tensors='pt',return_dict=True).to(model.device)
        limit=min(int(os.environ.get('SUIFENG_CONTEXT_WINDOW','32768')),getattr(model.config,'max_position_embeddings',32768))
        if inputs['input_ids'].shape[1]+b.max_tokens>limit: raise HTTPException(413,'Input and output exceed the configured self-hosted context window')
        output=model.generate(**inputs,max_new_tokens=b.max_tokens,do_sample=True,temperature=max(.1,min(1,b.temperature)),pad_token_id=tokenizer.eos_token_id)
        text=tokenizer.decode(output[0,inputs['input_ids'].shape[1]:],skip_special_tokens=True)
    identity='chatcmpl-'+uuid.uuid4().hex
    if b.stream:
        def events():
            for delta,finish in [({'role':'assistant','content':text},None),({},'stop')]:
                yield 'data: '+json.dumps({'id':identity,'created':int(time.time()),'object':'chat.completion.chunk','model':'suifeng','choices':[{'index':0,'delta':delta,'finish_reason':finish}]},ensure_ascii=False)+'\n\n'
            yield 'data: [DONE]\n\n'
        return StreamingResponse(events(),media_type='text/event-stream')
    return {'id':identity,'created':int(time.time()),'object':'chat.completion','model':'suifeng','choices':[{'index':0,'finish_reason':'stop','message':{'role':'assistant','content':text}}]}
