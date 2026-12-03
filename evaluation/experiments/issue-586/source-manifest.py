"""Verify both input directories against immutable git objects in the supplied repository."""
from pathlib import Path
import hashlib, json, subprocess, sys

repo, base, base_dir, candidate, candidate_dir, output=sys.argv[1:]
def git(*args):return subprocess.check_output(['git','-C',repo,*args])
def inspect(ref,folder):
    commit=git('rev-parse',ref+'^{commit}').decode().strip()
    tree=git('rev-parse',commit+'^{tree}').decode().strip()
    root=Path(folder); files=[]
    paths=['src','data','evaluation/quality/protocol.json','tsconfig.json','package.json','package-lock.json']
    for record in git('ls-tree','-r','-z',commit,'--',*paths).split(b'\0'):
        if not record:continue
        meta,name=record.split(b'\t',1);_,kind,oid=meta.decode().split()
        if kind!='blob':raise ValueError('Input contains unexpected object '+kind)
        contents=(root/name.decode()).read_bytes()
        digest=hashlib.sha1(b'blob '+str(len(contents)).encode()+b'\0'+contents).hexdigest()
        if digest!=oid:raise ValueError('Source bytes differ at '+name.decode())
        files.append({'path':name.decode(),'gitBlob':oid,'sha256':hashlib.sha256(contents).hexdigest()})
    return {'commit':commit,'tree':tree,'files':files}
data={'baseline':inspect(base,base_dir),'candidate':inspect(candidate,candidate_dir),'node':subprocess.check_output(['node','--version']).decode().strip()}
Path(output).write_text(json.dumps(data,indent=2)+'\n')
