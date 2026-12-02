import {parser} from '@lezer/python';
self.onmessage=({data})=>{const errors=[];const tree=parser.parse(data.text);tree.iterate({enter(node){if(node.type.isError&&errors.length<50)errors.push({from:node.from,to:node.to});}});self.postMessage({version:data.version,uri:data.uri,errors});};
